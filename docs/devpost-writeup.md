# Teams, Finally

**Forge app · Jira · Teamwork Graph · Rovo agent · Atlassian MCP**

Atlassian added Teams to Jira, but Jira still cannot answer "what is my team working on?". Teams, Finally makes Teams work everywhere in Jira: JQL search, more than one team per work item, team emails, team workload, and Rovo and MCP answers with exact numbers.

- Category: **Apps for Business Teams**
- Bonus prize: **Best apps with Teamwork Graph integration**
- Install: «INSTALL LINK» · Video: «YOUTUBE LINK» · Code: «REPO LINK» · Judge guide: JUDGES.md in the repo

---

## Inspiration

Every department has teams: legal, IT support, design, finance. Atlassian Teams gives them a shared identity across Atlassian apps. But inside Jira, the Team field is a single value that search, sorting and notifications barely understand.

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
  - `teamId = "<uuid>"`: the same, stable across renames.
  - `teamCount > 1`: work that involves more than one team.
  - `ORDER BY teamSort`: sort by team name.

  They work anywhere Jira takes JQL: filters, dashboard gadgets, board quick filters, automation conditions.
- **More than one team per work item.** A **Teams** panel on each work item shows Jira's own Team field plus an **"Also involves"** picker for extra teams.
- **Team emails.** Add a team in the panel and every member of that team gets one email from Jira.
- **Workload tab.** For each team: open, overdue and unassigned work, work assigned outside the team, load per person, and a rebalance hint ("move 2 items from Asha to Chen") when one person has 4 or more items and at least twice the lightest load.
- **My teams' work.** One list of open work across all your teams.
- **Rovo agent and MCP tools.** Ask *"Which of my teams is overloaded?"* or *"What is my team working on?"* in Rovo chat or any MCP client. The answers come from the same code as the Workload tab, with exact counts and links.
- **One-click sample data.** Admins load 15 sample work items across three real teams. The Setup tab then shows the exact count each JQL check should return.

## How we built it

Teams, Finally is a Forge app that runs entirely on Atlassian, with no external servers. The Forge CLI reports it as eligible for the Runs on Atlassian program.

**Modules**

| Module | Use |
|---|---|
| `jira:globalPage` (UI Kit) | Workload, My teams' work and Setup tabs |
| `jira:issuePanel` (UI Kit) | Teams panel: primary team, "Also involves" picker, members |
| `jira:entityProperty` | Indexes the `teamsFinally` issue property and adds the five JQL aliases |
| `trigger` | Re-indexes a work item when it is created or updated |
| `scheduledTrigger` (every 5 minutes) | Sweep: re-index teams whose members changed, back-fill, catch up |
| `rovo:agent` + 4 `action` modules | `get-team-workload`, `list-my-teams-work`, `find-overloaded-teams`, `get-team-members` |
| `rovo:mcp` + `app.rovo` metadata | The same four tools for MCP clients |

**APIs**

- **Teamwork Graph** curated queries `atlassianUserInTeams` (a person's teams) and `atlassianTeamMembers` (a team's members), through `requestTeamworkGraph` as the signed-in user.
- **Jira REST v3:**
  - `GET /field` finds the Team field.
  - `PUT /issue/{key}/properties/teamsFinally` writes the index.
  - `POST /search/jql` and `/search/approximate-count` run searches and counts.
  - `POST /issue/{key}/notify` sends team emails.
  - `POST /issue/bulk` creates the sample work items.
- **Forge Key-Value Store** holds the membership cache and settings.

**Data model.** Each work item gets a `teamsFinally` property: team ids, team names, member account ids, team count and a sort name. Jira indexes it, so the new JQL fields are native Jira search, not a search the app runs on the side.

**Tests.** The pure logic lives in one file (`src/lib/logic.js`) with a `node:test` suite of 60 unit tests. It covers the index document, workload numbers and the rebalance hint, JQL escaping, and team lookup.

## Challenges we ran into

1. **Teamwork Graph allows `asUser` calls only.** Background jobs cannot read team membership. We split the work:
   - When a signed-in person opens any view, the app refreshes a membership cache as that person (at most every 10 minutes, or on **Sync teams now**).
   - The trigger and the 5-minute sweep index work items as the app, from the cache.
   - When a refresh finds that a team's members changed, that team goes into a re-index queue for the next sweep.

   Teamwork Graph also returns at most 25 results per page, so member lists are read page by page. To stay inside Forge's function time limit, each sync covers up to 25 teams.
2. **The Team field has a different id on every site** (for example `customfield_10001`). The app finds it by its field type (`atlassian-team`), stores the id, and uses the `cf[10001]` form in JQL so the same code works on any site.
3. **Jira's search index lags behind writes.** A property written now may not show in JQL for a few seconds. The sample loader therefore computes the expected counts from what it created, not from a search. JUDGES.md says to re-run after a few seconds. The sweep also catches up on anything updated in the last 10 minutes.
4. **Projects differ.** Some projects do not have the Team field on the create screen. The sample loader retries without it and records the team under "Also involves" instead, so the demo still works.

## Accomplishments that we're proud of

- All five requests have a working answer that uses Jira's own JQL engine, so filters, boards, dashboards and automation get it for free.
- One set of functions powers the Workload tab, the Rovo agent and the MCP tools, so the three always agree.
- Search results respect Jira permissions. Views, Rovo and MCP search as the signed-in user, and team emails go through Jira's own notification service.
- The app stores only team ids, names and member account ids, and no data leaves Atlassian.
- A judge can see every feature with known expected numbers in about 8 minutes.

## What we learned

- Indexed entity properties with JQL aliases are a strong way to extend Jira search. A `user`-type array makes `currentUser()` work with no custom JQL function.
- Platform limits shape the design. The `asUser`-only Teamwork Graph rule led to the cache, the re-index queue and the sweep.
- Demos need known numbers. Making the sample loader report its own expected counts made testing faster for us and will for judges.

## What's next

- A dashboard gadget with a team load chart.
- A "Team name" custom field, so gadgets that sort by field can sort by team.
- Per-team JQL aliases using dynamic entity properties.
- An automation-friendly "team added" event, beyond email.
- Membership refresh without a person present, if Teamwork Graph adds app-level access.

---

### How it meets the judging criteria

| Criterion | How |
|---|---|
| **Technological Implementation** | Teamwork Graph curated queries, a membership cache that works around `asUser`-only access, an indexed entity property with five JQL aliases, event trigger plus 5-minute sweep, Jira's notify API, a Rovo agent with four actions, and the same tools over `rovo:mcp`. Pure logic has 60 unit tests. |
| **Design** | Works inside Jira's own surfaces: JQL, the work item view, Apps menu, Rovo chat. Three tabs, one panel. Clear empty and error states, such as missing Teamwork Graph access. |
| **Potential Impact** | Five open Atlassian requests with about 1,630 votes. Teams exist in every department, so this helps any business team that uses Jira, not just software teams. |
| **Innovation** | Turns Atlassian Teams into first-class JQL values (`teamMember = currentUser()`), adds more than one team per work item without a custom field per team, and gives Rovo and MCP exact team workload numbers. |
| **Presentation** | 3-minute video with captions, a README with a diagram and permission reasons, and an 8-minute judge guide with expected numbers. |

### Bonus: Teamwork Graph

Teamwork Graph is the core of the app, not an add-on. Team identity and membership come only from the Teamwork Graph curated queries `atlassianUserInTeams` and `atlassianTeamMembers`, called as the signed-in user with the `read:graph:user:atlassian` and `read:graph:team:atlassian` scopes. The app turns that graph data into something Jira can search: it writes each team's members into an indexed issue property, so `teamMember = currentUser()` follows the real team structure in the graph. When the graph changes, for example someone joins Legal, the next refresh notices and the sweep re-indexes Legal's work. The Rovo agent and MCP tools then answer team questions from the same graph-backed data.
