/**
 * Small wrappers around the Jira REST API.
 *
 * Every function takes a `client` argument, which is either `api.asApp()` (the app acts on its own,
 * used by background jobs) or `api.asUser()` (the request runs with the signed-in user's
 * permissions, used whenever a person is looking at the UI).
 */
import { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { PROPERTY_KEY } from './logic';

const TEAM_FIELD_TYPE = 'com.atlassian.jira.plugin.system.customfieldtypes:atlassian-team';

/** Throws a readable error when Jira answers with a non-2xx status. */
async function ok(response, what) {
  if (response.ok) return response;
  let detail = '';
  try {
    detail = (await response.text()).slice(0, 300);
  } catch (e) {
    detail = '';
  }
  throw new Error(`${what} failed (${response.status}) ${detail}`);
}

/**
 * Jira's own "Team" field has a different custom field id on every site (for example
 * customfield_10001). We look it up once by its type and remember it in Forge storage.
 */
export async function getTeamFieldId(client) {
  const cached = await kvs.get('cfg:teamFieldId');
  if (cached) return cached;
  const res = await ok(await client.requestJira(route`/rest/api/3/field`), 'Reading Jira fields');
  const fields = await res.json();
  const teamField = fields.find((f) => f.schema && f.schema.custom === TEAM_FIELD_TYPE);
  const id = teamField ? teamField.id : null;
  if (id) await kvs.set('cfg:teamFieldId', id);
  return id;
}

/** "customfield_10001" -> "cf[10001]" so we can use it in JQL on any site. */
export function jqlFieldRef(fieldId) {
  const match = /customfield_(\d+)/.exec(fieldId || '');
  return match ? `cf[${match[1]}]` : 'Team';
}

/** Reads one issue with the Team field and our index property. */
export async function getIssue(client, issueIdOrKey, teamFieldId) {
  const fields = ['summary', 'project', 'assignee', 'status'];
  if (teamFieldId) fields.push(teamFieldId);
  const res = await ok(
    await client.requestJira(
      route`/rest/api/3/issue/${issueIdOrKey}?fields=${fields.join(',')}&properties=${PROPERTY_KEY}`
    ),
    `Reading issue ${issueIdOrKey}`
  );
  return res.json();
}

/** Writes our index document to the issue property (Jira indexes it for JQL). */
export async function setIndexProperty(client, issueIdOrKey, doc) {
  await ok(
    await client.requestJira(route`/rest/api/3/issue/${issueIdOrKey}/properties/${PROPERTY_KEY}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    }),
    `Saving team index on ${issueIdOrKey}`
  );
}

/** Runs a JQL search and returns up to `max` issues (follows nextPageToken pages). */
export async function searchIssues(client, jql, fields, max = 100) {
  const issues = [];
  let nextPageToken;
  while (issues.length < max) {
    const body = { jql, fields, maxResults: Math.min(100, max - issues.length) };
    if (nextPageToken) body.nextPageToken = nextPageToken;
    const res = await ok(
      await client.requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      'Searching Jira'
    );
    const page = await res.json();
    issues.push(...(page.issues || []));
    if (!page.nextPageToken || !(page.issues || []).length) break;
    nextPageToken = page.nextPageToken;
  }
  return issues;
}

/** Fast count of issues matching a JQL query. */
export async function countIssues(client, jql) {
  const res = await ok(
    await client.requestJira(route`/rest/api/3/search/approximate-count`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jql }),
    }),
    'Counting issues'
  );
  const data = await res.json();
  return data.count || 0;
}

/**
 * Emails a list of users about an issue using Jira's own notification service
 * (POST /issue/{key}/notify). Jira only delivers to users who can see the issue.
 */
export async function notifyUsers(client, issueIdOrKey, accountIds, subject, textBody, htmlBody) {
  if (!accountIds.length) return;
  await ok(
    await client.requestJira(route`/rest/api/3/issue/${issueIdOrKey}/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject,
        textBody,
        htmlBody,
        to: {
          reporter: false,
          assignee: false,
          watchers: false,
          voters: false,
          users: accountIds.slice(0, 50).map((accountId) => ({ accountId })),
        },
      }),
    }),
    `Notifying team about ${issueIdOrKey}`
  );
}

/** Checks one permission for the signed-in user (global or for a given issue). */
export async function userHasPermission(userClient, permission, issueKey) {
  const path = issueKey
    ? route`/rest/api/3/mypermissions?permissions=${permission}&issueKey=${issueKey}`
    : route`/rest/api/3/mypermissions?permissions=${permission}`;
  const res = await ok(await userClient.requestJira(path), 'Checking permissions');
  const data = await res.json();
  return Boolean(data.permissions && data.permissions[permission] && data.permissions[permission].havePermission);
}

/**
 * Fallback when Jira's outgoing email is switched off on a site: post an internal comment that
 * @mentions every member, so they get Jira's in-app (bell) notification instead.
 * `members` is [{ accountId, name }]. In service projects the comment is marked internal.
 */
export async function postMentionComment(client, issueIdOrKey, members, teamNames) {
  if (!members.length) return;
  const content = [
    { type: 'text', text: `New work for ${teamNames}: ` },
  ];
  members.slice(0, 50).forEach((m, i) => {
    if (i > 0) content.push({ type: 'text', text: ' ' });
    content.push({ type: 'mention', attrs: { id: m.accountId, text: `@${m.name || 'member'}` } });
  });
  content.push({ type: 'text', text: ' (sent by Teams, Finally because this team was added to the work item)' });
  await ok(
    await client.requestJira(route`/rest/api/3/issue/${issueIdOrKey}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content }] },
        // Keeps the comment internal in Jira Service Management projects (ignored elsewhere).
        properties: [{ key: 'sd.public.comment', value: { internal: true } }],
      }),
    }),
    `Posting team mention on ${issueIdOrKey}`
  );
}
