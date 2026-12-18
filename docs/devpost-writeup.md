# Teams, Finally

**Forge app · Jira · Teamwork Graph · Rovo agent · Atlassian MCP**

Atlassian added Teams to Jira, but Jira still cannot answer "what is my team working on?". Teams, Finally makes Teams work everywhere in Jira: JQL search, more than one team per work item, team notifications, team workload with one-click rebalancing, assignee suggestions, a dashboard gadget, and Rovo and MCP answers with exact numbers.

- Category: **Apps for Business Teams**
- Bonus prize: **Best apps with Teamwork Graph integration**
- Install: [install link](https://developer.atlassian.com/console/install/7866ea12-0d63-4e1a-aaac-49a658532632?signature=AYABeDnHitc5RXOLjClj8amj4YwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBmQZeqYOkuO%2FtKc8DFc8%2BVAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIKZOxZh8OVHsF0x7QIBEIA7lDGnWkwN6fjkpcQWKR3fkLaScEkacUXFUCGYVD3vKdSv3yyAzMUZmDdyVHSH%2FTTGbfKWYxY5QGLvZScAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN4mTsr2XE65xSf5l0CNCVAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMh2ShN1rT2piTInA2AgEQgDuDE4C4j%2FA8XtLrNiIeAtXQLgr33r36LylYozsq1lY%2BwzsPZKJGNgf5fxJeERirDquAozivaCqXwDhEJQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAStEQ%2F815onCW%2BKmiMBChCAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwUFg9b5fgrqtvuLUACARCAO1fDoI8LIwSMr4SnkTDOQjM%2FQj0a4i%2BTUXSAMvqqAlXAig7PWJw%2B5cRjyknc8lBbJ0KCCQ3%2BgjXNl88VAgAAAAAMAAAQAAAAAAAAAAAAAAAAAL3aI4QDSVc6T%2FxmyYCiOYn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLZEFtwkBuJRfYEBxP19iMt6PX9FPMi75so1A9cW5n7jjTdwgJSX%2Bf1Qum7xHswJmTs4j6%2F1RnjIP%2BcXebPB0eMAog%3D&product=jira) · Video: «YOUTUBE LINK» · Code: https://github.com/sivat241meta/teams-finally · Judge guide: [JUDGES.md](https://github.com/sivat241meta/teams-finally/blob/main/JUDGES.md)
- Demo video (2½ min): https://youtu.be/lNzx-h2mSdk
- Judge walkthrough (10 min): https://github.com/sivat241meta/teams-finally/blob/main/JUDGES.md

---

## Inspiration

Every department has teams: legal, sales, people services, IT support. Atlassian Teams gives them a shared identity across Atlassian apps. But inside Jira, the Team field is a single value that search, sorting and notifications barely understand.

Atlassian's public tracker shows how many people hit this. Five open requests, about 1,630 votes in total (checked December 2026):

| Request | Votes |
|---|---|
| [JRACLOUD-87808](https://jira.atlassian.com/browse/JRACLOUD-87808): Team field not supported for sorting on gadgets, JQL or boards | 657 |
| [JRACLOUD-89087](https://jira.atlassian.com/browse/JRACLOUD-89087): multiple teams on issues | 470 |
| [JRACLOUD-82542](https://jira.atlassian.com/browse/JRACLOUD-82542): Team field in notification schemes and automation | 381 |
| [JRACLOUD-97542](https://jira.atlassian.com/browse/JRACLOUD-97542): JQL for tickets of all teams a user is a member of | 95 |
| [JRACLOUD-97552](https://jira.atlassian.com/browse/JRACLOUD-97552): `membersOf()` with team names | 29 |

Even Atlassian's own demo site has three separate "Teams" multi-checkbox custom fields, added by hand as a workaround for the one-team limit.

On 16 December 2026, a Marketplace search for "teams" returned only connectors for chat tools. We found no app that makes Atlassian Teams searchable in JQL.

## What it does

- **Team search in plain JQL.** Five new JQL fields:
  - `teamMember = currentUser()`: work for every team I am in.
  - `teamName = "Legal"`: work for a team, by name.
  - `teamId = "<uuid>"`: one exact team, even if two teams share a name.
  - `teamCount > 1`: work that involves more than one team.
  - `ORDER BY teamSort`: sort by team name.

  They work anywhere Jira takes JQL: filters, dashboard gadgets, board quick filters, automation conditions.
- **More than one team per work item.** A **Teams** panel on each work item shows Jira's own Team field plus an **"Also involves"** picker for extra teams.
- **Who should take this?** The same panel ranks the members of the work item's teams (bots excluded) by their open work in Jira, marks the **Best fit**, and has an **Assign** button per person.
- **Team notifications.** When a team is added to a work item, in the panel or in Jira's own Team field, each member is notified once by Jira email. If the site's outgoing email is off, the app posts a comment that @mentions them, so they get Jira's in-app notification. Bots and the person who made the change are skipped.
- **Workload tab.** For each team: open, overdue and unassigned work, work assigned outside the team, load per person, and a rebalance hint when one person has 4 or more items and at least twice the lightest load.
- **One-click rebalance.** **Rebalance…** opens a dialog with the suggested moves (each with a checkbox) and a "Person / Open now / After moving" table. **Move N items** reassigns the ticked items as the signed-in user, so Jira checks the Assign permission. The planner moves one item at a time from the busiest person to the least busy until everyone is within one item, preferring items not yet in progress with the latest due date.
- **Dashboard gadget.** "Team workload (Teams, Finally)" shows each team's open, overdue and unassigned work and pressure, plus an open-items-per-team chart, on any Jira dashboard.
- **My teams' work tab.** One list of open work across all your teams.
- **Rovo agent and MCP tools.** Ask *"Which of my teams is overloaded this week?"*, *"What is my team working on?"*, *"How do we rebalance the Legal team?"* or *"Who should take PROC-123?"* in Rovo chat. For a rebalance, the agent shows the moves and changes nothing until you say yes. Six read-only tools are available to custom agents in Rovo Studio and over MCP; the write action is not exposed over MCP. The answers come from the same code as the Workload tab, with exact counts and links.
- **One-click sample data.** Jira admins load 15 sample work items across three real teams. The Setup tab then shows the exact count each JQL check should return.

Real answers from the agent on our test site:

> **"Which of my teams is overloaded this week?"**
> The Legal team is the most overloaded with a pressure score of 80. They have 10 open items and 2 overdue items. Cassi Owens is the busiest person with 4 items. There is a suggestion to move about 2 items from Cassi Owens to you.

> **"How do we rebalance the Sales team?"**
> The Sales team is already balanced… Mitch Davis has 2 open items, while Emma Paris and you have 1 each.

## How we built it

Teams, Finally is a Forge app that runs entirely on Atlassian, with no external servers. The Forge CLI reports its production environment as eligible for the Runs on Atlassian program.

**Modules**

| Module | Use |
|---|---|
| `jira:globalPage` (UI Kit) | "Teams, Finally" page: Workload (with Rebalance…), My teams' work and Setup tabs |
| `jira:issuePanel` (UI Kit) | "Teams" panel: primary team, "Also involves" picker, members, "Who should take this?" with Assign |
| `jira:dashboardGadget` (UI Kit) | "Team workload (Teams, Finally)": team table and open-items chart |
| `jira:entityProperty` | Indexes the `teamsFinally` issue property and adds the five JQL aliases |
| `trigger` (`ignoreSelf`) | Indexes new work items, and re-indexes and notifies when the Team field changes |
| `scheduledTrigger` (every 5 minutes) | Sweep: re-index teams whose members changed, back-fill, catch up |
| `rovo:agent` + 7 `action` modules | `get-team-workload`, `list-my-teams-work`, `find-overloaded-teams`, `get-team-members`, `suggest-rebalance`, `suggest-assignee` (GET) and `apply-rebalance` (UPDATE, only after the user confirms) |
| `rovo:mcp` ("Teams Finally") + `app.rovo` metadata (tag `teams`) | Six read-only tools for Rovo Studio and MCP clients; `apply-rebalance` is not exposed |

**APIs**

- **Teamwork Graph** curated queries `atlassianUserInTeams` (a person's teams) and `atlassianTeamMembers` (a team's members), through `requestTeamworkGraph` as the signed-in user.
- **Jira REST v3:**
  - `GET /field` finds the Team field.
  - `PUT /issue/{key}/properties/teamsFinally` writes the index.
  - `POST /search/jql` runs searches, and `/search/approximate-count` counts each person's open work.
  - `PUT /issue/{key}/assignee` reassigns work for Rebalance and Assign, as the signed-in user.
  - `POST /issue/{key}/notify` sends team emails, and `POST /issue/{key}/comment` posts the @mention fallback.
  - `POST /issue/bulk` creates the sample work items.
- **Forge Key-Value Store** holds the membership cache and settings.

**Data model.** Each work item gets a `teamsFinally` property: team ids, team names, member account ids, team count and a sort name. Jira indexes it, so the new JQL fields are native Jira search, not a search the app runs on the side.

**Tests.** The pure logic lives in one file (`src/lib/logic.js`) with 65 `node:test` unit tests, all passing. They cover the index document, workload numbers and the rebalance hint, the rebalance planner, assignee ranking, JQL escaping, and team lookup.

**No new permissions for new features.** Rebalance, Assign and the dashboard gadget use the same six scopes, so existing installs get no re-approval prompt.

## Challenges we ran into

1. **Teamwork Graph allows `asUser` calls only.** Background jobs cannot read team membership. We split the work:
   - When a signed-in person opens any view, the app refreshes a membership cache as that person (at most every 10 minutes).
   - **Sync teams now** refreshes up to 25 teams and re-indexes up to 60 work items on the spot.
   - The trigger and the 5-minute sweep index the rest as the app, from the cache.
   - When a refresh finds that a team's members changed, that team goes into a re-index queue for the next sweep.

   Teamwork Graph returns at most 25 results per page, so member lists are read page by page.
2. **"Success" responses that are errors.** Teamwork Graph sometimes answers HTTP 200 with a retryable `PERMISSION_RATE_LIMITED` error. Taken at face value, that looks like an empty team. The app retries with back-off and never caches an empty member list after an error, so a busy moment cannot wipe a team's members.
3. **A race on the re-index queue.** A manual sync and the background sweep could both touch the queue at once, and one could clear teams the other had just added. The sweep now removes only the teams it actually processed.
4. **Same name, different team.** On our demo site, the "Marketing" team set in Jira's Team field had 0 members in Teamwork Graph, while a different team also named "Marketing" had 4. The app keeps teams by id everywhere, so counts stay correct. The sample loader only uses teams with unique names.
5. **Demo sites often turn email off.** Jira's notify API returned 403 "Outgoing emails disabled" on our site. The app falls back to a comment that @mentions the team (internal in service projects), so people still get Jira's bell notification, and the panel says which channel was used.
6. **Bots are team members too.** Teams can include accounts such as `config-fy26-bot`. The app never assigns sample work to bots, never notifies them, and leaves them out of per-person workload.
7. **The Team field has a different id on every site** (for example `customfield_10001`). The app finds it by its field type (`atlassian-team`), stores the id, and uses the `cf[10001]` form in JQL so the same code works on any site.
8. **Jira's search index lags behind writes.** A property written now may not show in JQL for a few seconds. The sample loader therefore computes the expected counts from what it created, not from a search, and the sweep catches up on anything updated in the last 10 minutes.

## Accomplishments that we're proud of

- All five requests have a working answer that uses Jira's own JQL engine, so filters, boards, dashboards and automation get it for free.
- Verified live on our test site: sample data across Legal, Sales and People Services gave exactly the counts the Setup tab predicted. Legal had 9, Sales 6, People Services 4, multi-team work 4, and `teamMember = currentUser()` returned 15.
- Verified live: **Rebalance…** proposed moving two Legal items from Cassi Owens (4 open) to a teammate with none. After **Move 2 items**, the app reported "Moved 2 items." and the chart evened out to 2, 1 and 2.
- Verified live: **Who should take this?** picked the teammate with 2 open items over colleagues with 21 and 30, and **Assign** set Jira's Assignee field.
- Verified live: the dashboard gadget showed Legal 10 open / 2 overdue / 3 unassigned (High pressure), Sales 6 / 1 / 1 (Busy) and People Services 4 / 1 / 1 (Calm).
- One set of functions powers the Workload tab, the dashboard gadget, the Rovo agent, Rovo Studio tools and MCP, so they always agree.
- Search results respect Jira permissions. Views, Rovo and MCP search as the signed-in user, and notifications go through Jira itself.
- The app stores only team ids, names and member account ids, and no data leaves Atlassian.
- A judge can see every feature with known expected numbers in about 10 minutes.

## What we learned

- Indexed entity properties with JQL aliases are a strong way to extend Jira search. A `user`-type array makes `currentUser()` work with no custom JQL function.
- Platform limits shape the design. The `asUser`-only Teamwork Graph rule led to the cache, the re-index queue and the sweep.
- Real sites are messy: duplicate team names, bot members, email switched off, rate limits that come back as HTTP 200. Testing on a live site found each of these.
- Demos need known numbers. Making the sample loader report its own expected counts made testing faster for us, and will for judges.

## What's next

- A "Team name" custom field, so gadgets that sort by field can sort by team.
- Per-team JQL aliases using dynamic entity properties.
- An automation-friendly "team added" event, beyond notifications.
- Membership refresh without a person present, if Teamwork Graph adds app-level access.

---

### How it meets the judging criteria

| Criterion | How |
|---|---|
| **Technological Implementation** | Teamwork Graph curated queries with retry and back-off, a membership cache that works around `asUser`-only access, an indexed entity property with five JQL aliases, an event trigger plus 5-minute sweep with a race-safe re-index queue, Jira's notify API with an @mention fallback, a server-side rebalance planner that applies only confirmed moves as the user, a dashboard gadget, a Rovo agent with seven actions (one write action behind a confirmation), and six read-only tools over `rovo:mcp`. The pure logic has 65 passing unit tests. |
| **Design** | Works inside Jira's own surfaces: JQL, the work item view, the Apps menu, dashboards, Rovo chat. One page with three tabs, one panel and one gadget. Changes are previewed before they happen: the Rebalance dialog shows "Open now / After moving" and lets you untick moves. Every empty or error state says what to do next, for example "Team members unknown — open Apps → Teams, Finally once to sync." |
| **Potential Impact** | Five open Atlassian requests with about 1,630 votes. Teams exist in every department, so this helps any business team that uses Jira, not just software teams. |
| **Innovation** | Turns Atlassian Teams into first-class JQL values (`teamMember = currentUser()`), adds more than one team per work item without a custom field per team, and notifies whole teams. It uses Teamwork Graph membership to balance work inside a team in one click and to suggest who should take a work item, and gives Rovo and MCP exact team workload numbers. |
| **Presentation** | A 3-minute video with captions, a README with a diagram and permission reasons, and a 10-minute judge guide with expected numbers and real results from our test site. |

### Bonus: Teamwork Graph

Teamwork Graph is the core of the app, not an add-on. Team identity and membership come only from the Teamwork Graph curated queries `atlassianUserInTeams` and `atlassianTeamMembers`, called as the signed-in user with the `read:graph:user:atlassian` and `read:graph:team:atlassian` scopes. The app turns that graph data into something Jira can search: it writes each team's members into an indexed issue property, so `teamMember = currentUser()` follows the real team structure in the graph. When the graph changes, for example someone joins Legal, the next refresh notices and the sweep re-indexes Legal's work. The app handles the graph's real-world behaviour: 25-result pages, rate-limit errors returned as HTTP 200, and two teams with the same name. The same membership decides who can receive work: Rebalance moves items only between members of the team, and "Who should take this?" ranks only members of the work item's teams. The Rovo agent, Rovo Studio tools and MCP tools then answer team questions from the same graph-backed data.
