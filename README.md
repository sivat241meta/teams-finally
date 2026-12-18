# Teams, Finally

A Forge app that makes Atlassian Teams work everywhere in Jira: search, more than one team per work item, team notifications, team workload with one-click rebalancing, and AI answers.
Atlassian added Teams to Jira; Teams, Finally lets Jira answer "what is my team working on?"

Forge app · Jira · Teamwork Graph · Rovo agent · Atlassian MCP · Codegeist 2026 entry (Apps for Business Teams)

- Install: [install link](https://developer.atlassian.com/console/install/7866ea12-0d63-4e1a-aaac-49a658532632?signature=AYABeDnHitc5RXOLjClj8amj4YwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBmQZeqYOkuO%2FtKc8DFc8%2BVAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIKZOxZh8OVHsF0x7QIBEIA7lDGnWkwN6fjkpcQWKR3fkLaScEkacUXFUCGYVD3vKdSv3yyAzMUZmDdyVHSH%2FTTGbfKWYxY5QGLvZScAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN4mTsr2XE65xSf5l0CNCVAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMh2ShN1rT2piTInA2AgEQgDuDE4C4j%2FA8XtLrNiIeAtXQLgr33r36LylYozsq1lY%2BwzsPZKJGNgf5fxJeERirDquAozivaCqXwDhEJQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAStEQ%2F815onCW%2BKmiMBChCAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwUFg9b5fgrqtvuLUACARCAO1fDoI8LIwSMr4SnkTDOQjM%2FQj0a4i%2BTUXSAMvqqAlXAig7PWJw%2B5cRjyknc8lBbJ0KCCQ3%2BgjXNl88VAgAAAAAMAAAQAAAAAAAAAAAAAAAAAL3aI4QDSVc6T%2FxmyYCiOYn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLZEFtwkBuJRfYEBxP19iMt6PX9FPMi75so1A9cW5n7jjTdwgJSX%2Bf1Qum7xHswJmTs4j6%2F1RnjIP%2BcXebPB0eMAog%3D&product=jira)
- Demo video (2½ min): https://youtu.be/lNzx-h2mSdk
- Judge walkthrough (10 min): [JUDGES.md](JUDGES.md)
- Code: https://github.com/sivat241meta/teams-finally
- [Privacy policy](PRIVACY.md) · [Terms of use](TERMS.md)

---

## The problem

Jira has a Team field, but you cannot do much with it. Five open requests on Atlassian's own tracker ask for the missing pieces:

| Open request (jira.atlassian.com) | Votes | What Teams, Finally adds |
|---|---|---|
| [JRACLOUD-87808](https://jira.atlassian.com/browse/JRACLOUD-87808): Team field not supported for sorting on gadgets, JQL or boards | 657 | `ORDER BY teamSort` and searchable team names |
| [JRACLOUD-89087](https://jira.atlassian.com/browse/JRACLOUD-89087): more than one team on an issue | 470 | "Also involves" teams on every work item |
| [JRACLOUD-82542](https://jira.atlassian.com/browse/JRACLOUD-82542): Team field in notification schemes and automation | 381 | The whole team is notified when its team is added; JQL that automation can use |
| [JRACLOUD-97542](https://jira.atlassian.com/browse/JRACLOUD-97542): JQL for work of all teams a user is a member of | 95 | `teamMember = currentUser()` |
| [JRACLOUD-97552](https://jira.atlassian.com/browse/JRACLOUD-97552): `membersOf()` with team names | 29 | `teamName = "Legal"` |
| **Total** | **~1,630** | |

Vote counts were checked in December 2026.

The need is real enough that Atlassian's own demo site carries three separate "Teams" multi-checkbox custom fields, added by hand as a workaround for the one-team limit.

## Features

- **Search by team in plain JQL.** Five new JQL fields: `teamMember`, `teamName`, `teamId`, `teamCount`, `teamSort`. They work anywhere Jira takes JQL: filters, filter-based dashboard gadgets, board quick filters, automation conditions.
- **More than one team per work item.** The **Teams** panel on a work item shows Jira's own Team field and adds an **"Also involves"** picker for extra teams.
- **Who should take this?** The same panel ranks the members of the work item's teams by how much open work they already have in Jira. The first is marked **Best fit**, and each row has an **Assign** button. Bots are left out.
- **Team notifications.** When a team is added to a work item, in the Teams panel or in Jira's own Team field, every member of that team is notified once. Jira emails them through its notify API. If the site's outgoing email is off, the app posts a comment that @mentions them instead, so they get Jira's in-app (bell) notification. The person who made the change and bot accounts are never notified. Admins can turn this off.
- **Workload tab.** For each team: open, overdue and unassigned work, work assigned to people outside the team, load per person, and a rebalance hint when one person carries too much. Bot accounts are left out of the per-person numbers.
- **One-click rebalance.** On a team with a rebalance hint, **Rebalance…** opens a dialog with the suggested moves, each with a checkbox, and a "Person / Open now / After moving" table. **Move N items** reassigns the ticked items as you, so Jira checks your Assign permission.
- **Dashboard gadget.** "Team workload (Teams, Finally)" puts a team table (open, overdue, unassigned, pressure) and an open-items-per-team chart on any Jira dashboard.
- **My teams' work tab.** Every open work item for every team you belong to, in one list.
- **Rovo agent and MCP tools.** Ask "Which of my teams is overloaded this week?", "How do we rebalance the Legal team?" or "Who should take PROC-123?" in Rovo chat. The agent shows a rebalance plan and moves the items only after you say yes. Six read-only tools are also available to custom agents in Rovo Studio and over MCP. The answers use the same code as the Workload tab, so the numbers match.
- **Sample data in one click.** Jira admins can load 15 sample work items across three real teams, then check every feature against exact expected counts, and remove them again.

A real answer from the Rovo agent on our test site, to "Which of my teams is overloaded this week?":

> The Legal team is the most overloaded with a pressure score of 80. They have 10 open items and 2 overdue items. Cassi Owens is the busiest person with 4 items. There is a suggestion to move about 2 items from Cassi Owens to you.

## How it works

```
  Someone opens Teams, Finally (any view)
        |  runs as that user: Teamwork Graph allows asUser calls only
        v
  Teamwork Graph curated queries: atlassianUserInTeams, atlassianTeamMembers
        |  25 results per page; retries with back-off when rate limited
        v
  Membership cache in Forge storage ---- members changed? ----> re-index queue
        |                                                            |
        v                                                            v
  Work item created / Team changed (trigger)  +  sweep every 5 minutes (scheduledTrigger)
        |  runs as the app; reads Jira's Team field + "Also involves" teams
        v
  Issue property "teamsFinally"  { teamIds, teamNames, members, teamCount, sortName }
        |  indexed by Jira (jira:entityProperty)
        v
  JQL:  teamMember = currentUser()   teamName = "Legal"   teamCount > 1   ORDER BY teamSort
        |
        +--> filters, boards, dashboards, automation (anything that takes JQL)
        +--> Workload and My teams' work tabs, dashboard gadget (run as the viewer)
        +--> Rebalance... and "Who should take this?" --> reassign as the viewer
        +--> Rovo agent, Rovo Studio tools and MCP (same functions, same numbers)
        +--> team added --> Jira notify API emails the members
                            (email off on the site? --> comment that @mentions them)
```

Why the cache? Forge apps can read team membership from Teamwork Graph only as the signed-in user (`asUser`). Background jobs cannot. So every time someone opens the app, it refreshes the membership cache as that person (at most once every 10 minutes). **Sync teams now** on the Setup tab refreshes up to 25 teams right away and re-indexes up to 60 work items on the spot. The background jobs then index work items as the app, using the cache. If a team's members changed, the next sweep re-indexes that team's work items.

What a work item's `teamsFinally` property looks like:

```json
{
  "v": 1,
  "primaryTeam": { "id": "<team uuid>", "name": "Legal" },
  "alsoInvolves": [{ "id": "<team uuid>", "name": "Sales" }],
  "teamIds": ["<team uuid>", "<team uuid>"],
  "teamNames": ["Legal", "Sales"],
  "teamNamesLower": ["legal", "sales"],
  "members": ["<account id>", "<account id>"],
  "teamCount": 2,
  "sortName": "Legal",
  "membersKnown": true,
  "unknownTeams": [],
  "indexedAt": "2026-12-18T10:00:00.000Z"
}
```

`membersKnown` is false while a team on the work item has not been synced yet. The next sync fills it in.

Teams are always kept by id, not by name. Two different teams can share a name, so `teamId` is the exact match and the sample loader only uses teams whose names are unique.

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
| What involves Legal or Sales? | `teamName in ("Legal", "Sales")` |
| Which work needs more than one team? | `teamCount > 1 AND statusCategory != Done` |
| What is overdue across my teams? | `teamMember = currentUser() AND duedate < startOfDay() AND statusCategory != Done` |
| What does Legal have that nobody owns? | `teamName = "Legal" AND assignee is EMPTY AND statusCategory != Done` |
| One exact team, even after a rename | `teamId = "<team uuid>"` |

Use the team name exactly as it appears in Atlassian Teams. The Setup tab has the same cheatsheet with "Run" links.

## Forge modules

| Module | Name in Jira | What it does |
|---|---|---|
| `jira:globalPage` | Apps → **Teams, Finally** | Tabs: **Workload** (with **Rebalance…**), **My teams' work**, **Setup** |
| `jira:issuePanel` | **Teams** | Primary team (Jira's Team field), "Also involves" picker, members of every team on the work item, "Who should take this?" with Assign buttons |
| `jira:dashboardGadget` | **Team workload (Teams, Finally)** | Team table (open, overdue, unassigned, pressure) and an open-items-per-team chart, with a Refresh button |
| `jira:entityProperty` | `teamsFinally` | Tells Jira to index the property and adds the five JQL fields |
| `trigger` | work item created / updated | Indexes new work items and re-indexes when the Team field changes; notifies the added team. `ignoreSelf` skips events caused by the app itself |
| `scheduledTrigger` | every 5 minutes | Sweep: re-index teams whose members changed, back-fill work items with a Team but no index, catch up on the last 10 minutes of updates |
| `rovo:agent` | **Teams, Finally** | Rovo chat agent for team questions; it always calls an action for numbers and never estimates |
| `action` (7) | get-team-workload, list-my-teams-work, find-overloaded-teams, get-team-members, suggest-rebalance, suggest-assignee (all GET), apply-rebalance (UPDATE) | The agent's tools. The agent calls apply-rebalance only after it has shown the moves and you have said yes |
| `rovo:mcp` | **Teams Finally** | Six tools: the four read tools plus suggest-rebalance and suggest-assignee, listed in Rovo Studio → Tools → Connected apps, and for MCP clients. The write action is not exposed over MCP |
| `app.rovo` | tag `teams` | Rovo metadata for the agent and tools |
| `function` | | Backend handlers for the above |

Storage is Forge Key-Value Store. The app makes no calls outside Atlassian (no external egress). The Forge CLI reports the production environment as eligible for the Runs on Atlassian program.

## Permissions

| Scope | Why the app needs it |
|---|---|
| `read:jira-work` | To read work items, Jira's Team field and JQL search results for indexing, the Workload tab and Rovo answers. |
| `write:jira-work` | To save the `teamsFinally` property on work items, create and remove sample work items, send team notifications through Jira, and reassign work items when you rebalance or click Assign. |
| `read:jira-user` | To show people's names on the Workload tab and in the Teams panel. |
| `storage:app` | To keep the team membership cache and settings in Forge storage. |
| `read:graph:user:atlassian` | To ask Teamwork Graph which teams a person belongs to. |
| `read:graph:team:atlassian` | To read each team's name and member list from Teamwork Graph. |

The two Teamwork Graph scopes must be approved by an **org admin** at install. If they are not, Teamwork Graph returns no teams.

Rebalancing, Assign and the dashboard gadget added no new scopes, so updating the app needs no new approval.

## Data handling

Runs on Atlassian. Stores only team ids, names and member account ids in Forge storage and an issue property. No data leaves Atlassian.

In detail (the full policy is in [PRIVACY.md](PRIVACY.md)):

| Where | What | Who can see it |
|---|---|---|
| Forge storage | Per team: id, name, avatar link, members (account id and display name), last refresh time. Per user: ids of their teams. Settings (notifications on/off), last sync and sweep times, keys of sample work items. | Only the app |
| Issue property `teamsFinally` | Team ids and names, member account ids, team count, index time | Anyone who can see the work item (through the REST API), like any other field |
| Comments (only when the site's outgoing email is off) | One comment per notification that @mentions the team's members | Internal in service-management projects; in other projects, anyone who can see the work item |

- No emails, no work item text and no comments are stored by the app.
- The Workload and My teams' work tabs, the Rovo agent and the MCP tools search as the signed-in user, so people see only work items they are already allowed to see.
- Team notifications go through Jira, which delivers only to people who can see the work item.
- Rebalance and Assign change only the Assignee field, and they run as the signed-in user, so Jira's own Assign permission applies.
- Uninstalling the app removes its Forge storage. Issue properties stay on work items until deleted.

## Install and first run

1. Open the install link and install on your Jira site **as an org admin** (needed for the Teamwork Graph scopes).
2. In Jira, open **Apps → Teams, Finally**. Opening the app reads your teams. This is the first sync.
3. On the **Setup** tab, click **Sync teams now**. It refreshes up to 25 teams and re-indexes up to 60 work items straight away. The 5-minute sweep does the rest.
4. Optional (Jira admins): under **Sample data**, pick a Jira software or business project and click **Load sample work items**. The tab then lists each check with the exact number it should return.
5. Try `teamMember = currentUser()` in Jira search.

No teams on your site yet? Create two at home.atlassian.com (Teams → Create team) with two or more people each. It takes about two minutes.

### Build from source

```sh
npm install
forge deploy -e production
forge install -e production --site <your-site>.atlassian.net --product jira
```

### Tests

The pure logic (index document, workload numbers, rebalance hint and planner, assignee ranking, JQL escaping, team lookup) lives in `src/lib/logic.js` and has 65 unit tests, all passing:

```sh
node --test 'tests/*.test.mjs'    # Node 22 or later
```

## Limitations

- **Membership refresh needs a person.** Teamwork Graph allows `asUser` calls only, so team membership is refreshed when someone opens the app (at most once per 10 minutes) or clicks **Sync teams now**. If nobody opens the app, a membership change is picked up the next time someone does.
- **Up to 25 teams per sync.** Each sync refreshes the members of at most 25 known teams. It finds teams from your own team memberships and from the Team field on the 200 most recently updated work items you can see. Teamwork Graph returns at most 25 results per page and the app reads a limited number of pages, so very large teams may be cut short.
- **Teamwork Graph and `rovo:mcp` are in Preview.** Their APIs may change. Third-party MCP clients also need the site admin's Rovo MCP setting.
- **Short delays.** A change shows up in JQL after the trigger runs and Jira re-indexes, usually a few seconds. The 5-minute sweep catches anything missed.
- **Notifications.** Up to 50 members per notification, and only people who can see the work item. When email is off, the fallback is a comment, which is internal only in service-management projects.
- **The Workload tab** shows up to 8 teams and up to 200 open work items per team.
- **Rebalance** plans up to 6 moves at a time, and only between members of the same team. It moves one item at a time from the busiest person to the least busy until everyone is within one item. Items not yet in progress with the latest due date go first.
- **"Who should take this?"** counts open work you can see in Jira. Work in projects you cannot see is not counted.
- **Built-in Jira features still use the Team field.** Gadget column sorting and board swimlanes "by Team" are Atlassian's to fix. Teams, Finally covers them with JQL (`ORDER BY teamSort`, quick filters, query swimlanes).
- **Sample data** works best in a Jira software or business project. Service-management projects can auto-assign new requests, so some "unassigned" sample items may get an assignee. The Workload tab always shows the real numbers.

## License

MIT. See [LICENSE](LICENSE).
