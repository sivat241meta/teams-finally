# Teams, Finally

A Forge app that makes Atlassian Teams work everywhere in Jira: search, more than one team per work item, team emails, team workload and AI answers.
Atlassian added Teams to Jira; Teams, Finally lets Jira answer "what is my team working on?"

Forge app · Jira · Teamwork Graph · Rovo agent · Atlassian MCP · Codegeist 2026 entry (Apps for Business Teams)

- Install: «INSTALL LINK»
- Demo video (3 min): «YOUTUBE LINK»
- Judge walkthrough (8 min): [JUDGES.md](JUDGES.md)

---

## The problem

Jira has a Team field, but you cannot do much with it. Five open requests on Atlassian's own tracker ask for the missing pieces:

| Open request (jira.atlassian.com) | Votes | What Teams, Finally adds |
|---|---|---|
| [JRACLOUD-87808](https://jira.atlassian.com/browse/JRACLOUD-87808): Team field not supported for sorting on gadgets, JQL or boards | 657 | `ORDER BY teamSort` and searchable team names |
| [JRACLOUD-89087](https://jira.atlassian.com/browse/JRACLOUD-89087): more than one team on an issue | 470 | "Also involves" teams on every work item |
| [JRACLOUD-82542](https://jira.atlassian.com/browse/JRACLOUD-82542): Team field in notification schemes and automation | 381 | Email the whole team when a team is added; JQL that automation can use |
| [JRACLOUD-97542](https://jira.atlassian.com/browse/JRACLOUD-97542): JQL for work of all teams a user is a member of | 95 | `teamMember = currentUser()` |
| [JRACLOUD-97552](https://jira.atlassian.com/browse/JRACLOUD-97552): `membersOf()` with team names | 29 | `teamName = "Legal"` |
| **Total** | **~1,630** | |

Vote counts were checked in December 2026.

The need is real enough that Atlassian's own demo site carries three separate "Teams" multi-checkbox custom fields, added by hand as a workaround for the one-team limit.

## Features

- **Search by team in plain JQL.** Five new JQL fields: `teamMember`, `teamName`, `teamId`, `teamCount`, `teamSort`. They work anywhere Jira takes JQL: filters, filter-based dashboard gadgets, board quick filters, automation conditions.
- **More than one team per work item.** The **Teams** panel on a work item shows Jira's own Team field and adds an **"Also involves"** picker for extra teams.
- **Team emails.** When you add a team in the Teams panel, every member of that team gets one email from Jira (not you, since you made the change). Admins can turn this off.
- **Workload.** One page with, for each team: open, overdue and unassigned work, work assigned to people outside the team, load per person, and a rebalance hint when one person carries too much.
- **My teams' work.** Every open work item for every team you belong to, in one list.
- **Rovo agent and MCP tools.** Ask "Which of my teams is overloaded?" in Rovo chat, or from any MCP client. The answers use the same code as the Workload tab, so the numbers match.
- **Sample data in one click.** Admins can load 15 sample work items across three real teams (and remove them again) to see everything working in two minutes.

## How it works

```
  Someone opens Teams, Finally (any view)
        |  runs as that user: Teamwork Graph allows asUser calls only
        v
  Teamwork Graph curated queries: atlassianUserInTeams, atlassianTeamMembers
        |
        v
  Membership cache in Forge storage ---- members changed? ----> re-index queue
        |                                                            |
        v                                                            v
  Work item created / updated (trigger)  +  sweep every 5 minutes (scheduledTrigger)
        |  runs as the app; reads Jira's Team field + "Also involves" teams
        v
  Issue property "teamsFinally"  { teamIds, teamNames, members, teamCount, sortName }
        |  indexed by Jira (jira:entityProperty)
        v
  JQL:  teamMember = currentUser()   teamName = "Legal"   teamCount > 1   ORDER BY teamSort
        |
        +--> filters, boards, dashboards, automation (anything that takes JQL)
        +--> Workload and My teams' work tabs (global page, runs as the viewer)
        +--> Rovo agent and MCP tools (same functions, same numbers)
        +--> team added in the Teams panel --> Jira's notify API emails that team's members
```

Why the cache? Forge apps can read team membership from Teamwork Graph only as the signed-in user (`asUser`). Background jobs cannot. So every time someone opens the app, it refreshes the membership cache as that person (at most once every 10 minutes, or right away with **Sync teams now**). The background jobs then index work items as the app, using the cache. If a team's members changed, the next sweep re-indexes that team's work items.

What a work item's `teamsFinally` property looks like:

```json
{
  "v": 1,
  "primaryTeam": { "id": "<team uuid>", "name": "Legal" },
  "alsoInvolves": [{ "id": "<team uuid>", "name": "Front End Wizards" }],
  "teamIds": ["<team uuid>", "<team uuid>"],
  "teamNames": ["Legal", "Front End Wizards"],
  "teamNamesLower": ["legal", "front end wizards"],
  "members": ["<account id>", "<account id>"],
  "teamCount": 2,
  "sortName": "Legal",
  "membersKnown": true,
  "unknownTeams": [],
  "indexedAt": "2026-12-18T10:00:00.000Z"
}
```

`membersKnown` is false while a team on the work item has not been synced yet. The next sync fills it in.

## JQL cheatsheet

| JQL field | Type | Reads from the property | Example |
|---|---|---|---|
| `teamMember` | user | `members` | `teamMember = currentUser()` |
| `teamName` | text (exact) | `teamNames` | `teamName = "Legal"` |
| `teamId` | text (exact) | `teamIds` | `teamId = "<team uuid>"` |
| `teamCount` | number | `teamCount` | `teamCount > 1` |
| `teamSort` | text | `sortName` (first team's name) | `ORDER BY teamSort` |

Useful queries:

| Question | JQL |
|---|---|
| What are all my teams working on? | `teamMember = currentUser() AND statusCategory != Done ORDER BY teamSort` |
| What is Legal working on? | `teamName = "Legal" AND statusCategory != Done` |
| What involves Legal or Front End Wizards? | `teamName in ("Legal", "Front End Wizards")` |
| Which work needs more than one team? | `teamCount > 1 AND statusCategory != Done` |
| What is overdue across my teams? | `teamMember = currentUser() AND duedate < startOfDay() AND statusCategory != Done` |
| What does Legal have that nobody owns? | `teamName = "Legal" AND assignee is EMPTY AND statusCategory != Done` |
| Same team, even after it is renamed | `teamId = "<team uuid>"` |

Use the team name exactly as it appears in Atlassian Teams.

## Forge modules

| Module | Name in Jira | What it does |
|---|---|---|
| `jira:globalPage` | Apps → Teams, Finally | Tabs: **Workload**, **My teams' work**, **Setup** |
| `jira:issuePanel` | Teams | Primary team (Jira's Team field), "Also involves" picker, team members |
| `jira:entityProperty` | `teamsFinally` | Tells Jira to index the property and adds the five JQL fields |
| `trigger` | work item created / updated | Re-indexes that work item |
| `scheduledTrigger` | every 5 minutes | Sweep: re-index teams whose members changed, back-fill work items with a Team but no index, catch up on the last 10 minutes of updates |
| `rovo:agent` | Teams, Finally | Rovo chat agent for team questions |
| `action` (4) | get-team-workload, list-my-teams-work, find-overloaded-teams, get-team-members | The agent's tools |
| `rovo:mcp` | Teams, Finally tools | The same four tools for MCP clients |
| `app.rovo` | | Rovo metadata for the agent and tools |
| `function` | | Backend handlers for the above |

Storage is Forge Key-Value Store. The app makes no calls outside Atlassian (no external egress). The Forge CLI reports the app as eligible for the Runs on Atlassian program.

## Permissions

| Scope | Why the app needs it |
|---|---|
| `read:jira-work` | To read work items, Jira's Team field and JQL search results for indexing, the Workload tab and Rovo answers. |
| `write:jira-work` | To save the `teamsFinally` property on work items, create and remove sample work items, and send team emails through Jira. |
| `read:jira-user` | To show people's names on the Workload tab and in the Teams panel. |
| `storage:app` | To keep the team membership cache and settings in Forge storage. |
| `read:graph:user:atlassian` | To ask Teamwork Graph which teams a person belongs to. |
| `read:graph:team:atlassian` | To read each team's name and member list from Teamwork Graph. |

The two Teamwork Graph scopes must be approved by an **org admin** at install. If they are not, Teamwork Graph returns no teams.

## Data handling

Runs on Atlassian. Stores only team ids, names and member account ids in Forge storage and an issue property. No data leaves Atlassian.

In detail:

| Where | What | Who can see it |
|---|---|---|
| Forge storage | Per team: id, name, avatar link, members (account id and display name), last refresh time. Per user: ids of their teams. Settings (notifications on/off), last sync and sweep times, keys of sample work items. | Only the app |
| Issue property `teamsFinally` | Team ids and names, member account ids, team count, index time | Anyone who can see the work item (through the REST API), like any other field |

- No emails, no work item text and no comments are stored by the app.
- The Workload and My teams' work tabs, the Rovo agent and the MCP tools search as the signed-in user, so people see only work items they are already allowed to see.
- Team emails go through Jira's own notification service, which delivers only to people who can see the work item.
- Uninstalling the app removes its Forge storage. Issue properties stay on work items until deleted.

## Install and first run

1. Open the install link and install on your Jira site **as an org admin** (needed for the Teamwork Graph scopes).
2. In Jira, open **Apps → Teams, Finally**. Opening the app reads your teams. This is the first sync.
3. Go to **Setup** and click **Sync teams now** if the team list looks short.
4. Optional: click **Load sample work items**, pick a project, and follow the expected counts shown on the tab.
5. Try `teamMember = currentUser()` in Jira search.

Existing work items with a Team are indexed by the 5-minute sweep (up to 120 per run), so a large site fills in over a few runs.

No teams on your site yet? Create two at home.atlassian.com (Teams → Create team) with two or more people each. It takes about two minutes.

### Build from source

```sh
npm install
forge deploy -e production
forge install -e production --site <your-site>.atlassian.net --product jira
```

### Tests

The pure logic (index document, workload numbers, JQL escaping, team lookup) lives in `src/lib/logic.js` and has unit tests:

```sh
node --test 'tests/*.test.mjs'    # Node 22 or later
```

## Limitations

- **Membership refresh needs a person.** Teamwork Graph allows `asUser` calls only, so team membership is refreshed when someone opens the app (at most once per 10 minutes) or clicks **Sync teams now**. If nobody opens the app, a membership change is picked up the next time someone does.
- **Up to 25 teams per sync.** Each sync refreshes the members of at most 25 known teams. It finds teams from your own team memberships and from the Team field on the 200 most recently updated work items you can see. Teamwork Graph returns at most 25 results per page and the app reads a limited number of pages, so very large teams may be cut short.
- **Teamwork Graph and `rovo:mcp` are in Preview.** Their APIs may change.
- **Short delays.** A change shows up in JQL after the trigger runs and Jira re-indexes, usually a few seconds. The 5-minute sweep catches anything missed.
- **Emails.** Sent when a team is added in the Teams panel, to up to 50 members per email, and only to people who can see the work item.
- **The Workload tab** shows up to 8 teams and up to 200 open work items per team.
- **Built-in Jira features still use the Team field.** Gadget column sorting and board swimlanes "by Team" are Atlassian's to fix. Teams, Finally covers them with JQL (`ORDER BY teamSort`, quick filters, query swimlanes).
- **Remove sample work items** deletes up to 100 labelled items per click.

## License

MIT
