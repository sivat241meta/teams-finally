/**
 * Teams, Finally: "Teams" panel on every work item.
 *
 * Shows the primary team (Jira's own Team field), lets people add more teams under
 * "Also involves", and lists the members of every team on the work item.
 *
 * UI Kit note: only components exported by @forge/react can be rendered (no <div>, <span>, etc.).
 * The resolver reads the work item key from the panel's context, so no payload is needed to load.
 * Any resolver may answer `{ error: "message" }`, which we show with a Retry button.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  HelperMessage,
  Inline,
  Label,
  Link,
  LoadingButton,
  Lozenge,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  User,
  ValidMessage,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// ---------------------------------------------------------------- helpers

const MAX_MEMBERS_SHOWN = 8;

const teamBlockStyle = xcss({
  borderColor: 'color.border',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  borderRadius: 'radius.medium',
  padding: 'space.150',
});

/** Always returns an array, so `.map` never crashes on missing data. */
const arr = (value) => (Array.isArray(value) ? value : []);

/** "1 member" / "3 members". */
const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`;

/** Relative Jira search URL for a JQL query. */
const jqlUrl = (jql) => `/issues/?jql=${encodeURIComponent(jql || '')}`;

/** A team { id, name } as a Select option. */
const toOption = (team) => ({ label: team.name || 'Unnamed team', value: team.id });

/** Sorted, comma-joined ids, used to tell whether the picker has unsaved changes. */
const idKey = (list) =>
  arr(list)
    .map((t) => (t && (t.value || t.id)) || '')
    .filter(Boolean)
    .sort()
    .join(',');

/** Calls a resolver and normalises the answer to { data } or { error }. */
async function callResolver(name, payload) {
  try {
    const result = await invoke(name, payload || {});
    if (result && typeof result === 'object' && !Array.isArray(result) && result.error) {
      return { error: String(result.error) };
    }
    return { data: result };
  } catch (e) {
    return { error: (e && e.message) || 'Something went wrong. Please try again.' };
  }
}

// ---------------------------------------------------------------- building blocks

const ErrorPanel = ({ title = 'Something went wrong', message, onRetry }) => (
  <SectionMessage appearance="error" title={title}>
    <Stack space="space.150">
      <Text>{message || 'Please try again in a moment.'}</Text>
      {onRetry ? (
        <Inline>
          <Button onClick={onRetry}>Retry</Button>
        </Inline>
      ) : null}
    </Stack>
  </SectionMessage>
);

/** Small grey caption above each part of the panel. */
const Caption = ({ children }) => (
  <Text size="small" weight="semibold" color="color.text.subtle">
    {children}
  </Text>
);

/** One team on the work item with up to eight members, then "+N more". */
const TeamMembers = ({ team, isPrimary }) => {
  const members = arr(team.members).filter((m) => m && m.accountId);
  const shown = members.slice(0, MAX_MEMBERS_SHOWN);
  const more = members.length - shown.length;
  return (
    <Box xcss={teamBlockStyle}>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Text weight="semibold">{team.name || 'Unnamed team'}</Text>
          <Lozenge appearance={isPrimary ? 'inprogress' : 'default'}>{isPrimary ? 'Team' : 'Also involves'}</Lozenge>
          {team.membersKnown ? <Badge>{members.length}</Badge> : null}
        </Inline>
        {!team.membersKnown ? (
          <Text size="small" color="color.text.subtlest">
            Members not synced yet.
          </Text>
        ) : members.length ? (
          <Inline space="space.150" rowSpace="space.100" alignBlock="center" shouldWrap>
            {shown.map((m) => (
              <User key={m.accountId} accountId={m.accountId} />
            ))}
            {more > 0 ? <Text color="color.text.subtle">{`+${more} more`}</Text> : null}
          </Inline>
        ) : (
          <Text size="small" color="color.text.subtlest">
            This team has no members.
          </Text>
        )}
      </Stack>
    </Box>
  );
};

// ---------------------------------------------------------------- panel

const App = () => {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [selected, setSelected] = useState([]); // Select options for "Also involves"
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [notified, setNotified] = useState(null); // set after a successful save
  const [notifyChannel, setNotifyChannel] = useState(null); // 'email' | 'mention' | null
  const started = useRef(false);

  /** Puts fresh data on screen and resets the picker to what is saved. */
  const applyData = (data) => {
    setState({ loading: false, data, error: null });
    setSelected(arr(data && data.alsoInvolves).filter((t) => t && t.id).map(toOption));
  };

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    const res = await callResolver('getIssueTeams');
    if (res.error) {
      setState({ loading: false, data: null, error: res.error });
      return;
    }
    applyData(res.data || {});
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    setNotified(null);
    const res = await callResolver('saveAlsoInvolves', { teamIds: selected.map((o) => o.value) });
    setSaving(false);
    if (res.error) {
      setSaveError(res.error);
      return;
    }
    const data = res.data || {};
    applyData(data);
    setNotified(Number(data.notified) || 0);
    setNotifyChannel(data.notifyChannel || null);
  };

  // ---- loading / error states
  if (state.loading && !state.data) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="small" label="Loading teams" />
        <Text color="color.text.subtle">Loading teams…</Text>
      </Inline>
    );
  }
  if (state.error) {
    return <ErrorPanel title="Couldn't load teams for this work item" message={state.error} onRetry={load} />;
  }

  const data = state.data || {};
  const primary = data.primaryTeam && data.primaryTeam.id ? data.primaryTeam : null;
  const teams = arr(data.teams).filter((t) => t && t.id);
  const canEdit = Boolean(data.canEdit);
  const jql = data.jql || {};

  // Options: every known team except the primary one, plus any saved team the cache doesn't know.
  const optionMap = new Map();
  arr(data.options)
    .filter((t) => t && t.id && (!primary || t.id !== primary.id))
    .forEach((t) => optionMap.set(t.id, toOption(t)));
  arr(data.alsoInvolves)
    .filter((t) => t && t.id && !optionMap.has(t.id))
    .forEach((t) => optionMap.set(t.id, toOption(t)));
  const options = [...optionMap.values()];

  const dirty = idKey(selected) !== idKey(data.alsoInvolves);

  return (
    <Stack space="space.200">
      {data.needsSync ? (
        <SectionMessage appearance="information">
          <Text>Team members unknown — open Apps → Teams, Finally once to sync.</Text>
        </SectionMessage>
      ) : null}

      {/* Primary team, straight from Jira's Team field */}
      <Stack space="space.075">
        <Caption>Team</Caption>
        {primary ? (
          <Inline>
            <Lozenge appearance="inprogress" maxWidth={320}>
              {primary.name || 'Unnamed team'}
            </Lozenge>
          </Inline>
        ) : (
          <Text color="color.text.subtlest">No team set in the Team field</Text>
        )}
      </Stack>

      {/* Extra teams, stored by this app */}
      <Stack space="space.075">
        <Label labelFor="also-involves">Also involves</Label>
        <Select
          inputId="also-involves"
          isMulti
          isSearchable
          options={options}
          value={selected}
          onChange={(value) => {
            setSelected(Array.isArray(value) ? value : []);
            setNotified(null);
          }}
          placeholder={options.length ? 'Add teams that share this work' : 'No other teams found'}
          isDisabled={!canEdit || saving}
        />
        {!canEdit ? (
          <HelperMessage>You need edit permission on this work item to change its teams.</HelperMessage>
        ) : !options.length ? (
          <HelperMessage>No other teams found yet. Open Apps → Teams, Finally once to sync your teams.</HelperMessage>
        ) : (
          <HelperMessage>Members of newly added teams get an email, if team notifications are on.</HelperMessage>
        )}
      </Stack>

      <Inline space="space.150" alignBlock="center" shouldWrap>
        <LoadingButton appearance="primary" isLoading={saving} isDisabled={!canEdit || !dirty} onClick={save}>
          Save
        </LoadingButton>
        {dirty && !saving ? (
          <Button appearance="subtle" onClick={() => setSelected(arr(data.alsoInvolves).filter((t) => t && t.id).map(toOption))}>
            Cancel
          </Button>
        ) : null}
        {notified !== null && !dirty ? (
          <ValidMessage>
            {notified > 0
              ? notifyChannel === 'mention'
                ? `Saved. ${plural(notified, 'team member')} notified with an @mention (this site's outgoing email is off).`
                : `Saved. ${plural(notified, 'team member')} emailed.`
              : 'Saved. No new team members to notify.'}
          </ValidMessage>
        ) : null}
      </Inline>
      {saveError ? <ErrorPanel title="Couldn't save teams" message={saveError} onRetry={save} /> : null}

      {/* Who is on the teams for this work item */}
      <Stack space="space.100">
        <Caption>People on these teams</Caption>
        {teams.length ? (
          teams.map((team) => <TeamMembers key={team.id} team={team} isPrimary={Boolean(primary && team.id === primary.id)} />)
        ) : (
          <Text color="color.text.subtlest">No teams on this work item yet. Set the Team field or add teams under Also involves.</Text>
        )}
      </Stack>

      {/* Searches that plain Jira can't run */}
      <Inline space="space.200" shouldWrap>
        <Text>
          <Link href={jqlUrl(jql.myTeams || 'teamMember = currentUser() AND statusCategory != Done')}>My teams' work</Link>
        </Text>
        {jql.thisTicketTeams ? (
          <Text>
            <Link href={jqlUrl(`(${jql.thisTicketTeams}) AND statusCategory != Done`)}>All work for these teams</Link>
          </Text>
        ) : null}
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
