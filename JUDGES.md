# Teams, Finally: judge walkthrough (about 10 minutes)

This guide checks every feature against exact numbers. After you load the sample data, the Setup tab lists each check with the number it should return, so you can compare it with Jira search.

Placeholders in «angle quotes» mean "read this from the Setup tab". The real numbers depend on the teams on your site. The "On our test site" notes show what we saw on ours, so you know what a pass looks like.

## Before you start (1 minute)

You need:

- A Jira Cloud site where you are an **org admin** (and a Jira admin, for the sample data).
- At least **two teams with two or more people each**, and you in at least one of them. Check at home.atlassian.com → Teams. No teams? See [No teams on the site](#no-teams-on-the-site) below (2 minutes).
- A **Jira software or business project** where you can create, assign and delete work items. Service-management projects work too, but they can auto-assign new requests, which changes the "unassigned" numbers.
- Rovo enabled on the site (for steps 12 and 13).

## Walkthrough

| # | Step | Time |
|---|---|---|
| 1 | Install as an org admin | 1 min |
| 2 | Open the app and sync teams | 0.5 min |
| 3 | Load sample work items | 1 min |
| 4 | Run the JQL checks | 1.5 min |
| 5 | Open a sample work item | 0.5 min |
| 6 | Add a team under "Also involves" | 0.5 min |
| 7 | Check the team notification | 0.5 min |
| 8 | Who should take this? | 0.5 min |
| 9 | Workload tab | 0.5 min |
| 10 | Rebalance a team in one click | 1 min |
| 11 | Dashboard gadget | 1 min |
| 12 | Ask Rovo | 1.5 min |
| 13 | Optional: the same tools in Rovo Studio and MCP | 0.5 min |
| 14 | Clean up | 0.5 min |

### 1. Install as an org admin

Open [install link](https://developer.atlassian.com/console/install/7866ea12-0d63-4e1a-aaac-49a658532632?signature=AYABeDnHitc5RXOLjClj8amj4YwAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBmQZeqYOkuO%2FtKc8DFc8%2BVAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIKZOxZh8OVHsF0x7QIBEIA7lDGnWkwN6fjkpcQWKR3fkLaScEkacUXFUCGYVD3vKdSv3yyAzMUZmDdyVHSH%2FTTGbfKWYxY5QGLvZScAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHN4mTsr2XE65xSf5l0CNCVAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMh2ShN1rT2piTInA2AgEQgDuDE4C4j%2FA8XtLrNiIeAtXQLgr33r36LylYozsq1lY%2BwzsPZKJGNgf5fxJeERirDquAozivaCqXwDhEJQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAStEQ%2F815onCW%2BKmiMBChCAAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwUFg9b5fgrqtvuLUACARCAO1fDoI8LIwSMr4SnkTDOQjM%2FQj0a4i%2BTUXSAMvqqAlXAig7PWJw%2B5cRjyknc8lBbJ0KCCQ3%2BgjXNl88VAgAAAAAMAAAQAAAAAAAAAAAAAAAAAL3aI4QDSVc6T%2FxmyYCiOYn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLZEFtwkBuJRfYEBxP19iMt6PX9FPMi75so1A9cW5n7jjTdwgJSX%2Bf1Qum7xHswJmTs4j6%2F1RnjIP%2BcXebPB0eMAog%3D&product=jira), pick your site and approve the permissions.

**Install as an org admin.** Teams, Finally reads teams through Teamwork Graph, and its two Teamwork Graph scopes (`read:graph:user:atlassian`, `read:graph:team:atlassian`) can only be approved by an org admin. If someone who is not an org admin installs it, the app sees no teams.

### 2. Open the app and sync teams

In Jira, open **Apps → Teams, Finally**. Opening the app reads your teams from Teamwork Graph, as you.

Go to the **Setup** tab and click **Sync teams now**.

**Expected:**

- A message like "Synced «n» teams and re-indexed «m» work items."
- A **Teams found** table with each team's member count. Your own teams are marked **Your team**.

### 3. Load sample work items

On the **Setup** tab, under **2. Sample data (admins)**, pick a project and click **Load sample work items**. It takes about 15 seconds.

**Expected:**

- "Created 15 sample work items", all labelled `teams-finally-sample`.
- They are spread over three of your site's teams (your own teams first). The app picks teams with different people, unique names and two or more real (non-bot) members. We call them Team A, Team B and Team C here.
- One person in Team A gets 4 items, 2 of them overdue. Some items are unassigned, some are overdue, and 4 involve two teams. Bot accounts are never assigned.
- A list headed "Run these searches in Jira — the numbers should match exactly", each with a **Run** link.

On our test site the three teams were **Legal** (Team A), **Sales** (Team B) and **People Services** (Team C).

If you see the warning "The Team field is not on this project's create screen", that is fine. The items are still created, and their teams are recorded under "Also involves" instead. Every check below still works.

### 4. Run the JQL checks

Click each **Run** link on the Setup tab, or open Jira search (**Filters → Search work items**), switch to **JQL**, and paste the query.

| # | JQL | Expected count | On our test site | Open request it answers |
|---|---|---|---|---|
| a | `teamMember = currentUser() AND labels = teams-finally-sample` | «N shown on the Setup tab» | 15 | [JRACLOUD-97542](https://jira.atlassian.com/browse/JRACLOUD-97542): work of all my teams (95 votes) |
| b | `teamName = "«Team A»" AND labels = teams-finally-sample` | «Team A count on the Setup tab» | Legal: 9 | [JRACLOUD-97552](https://jira.atlassian.com/browse/JRACLOUD-97552): teams by name (29 votes) |
| c | `teamCount > 1 AND labels = teams-finally-sample` | «multi-team count on the Setup tab» | 4 | [JRACLOUD-89087](https://jira.atlassian.com/browse/JRACLOUD-89087): more than one team (470 votes) |
| d | `labels = teams-finally-sample ORDER BY teamSort` | 15, grouped by team name | 15 | [JRACLOUD-87808](https://jira.atlassian.com/browse/JRACLOUD-87808): sort by team (657 votes) |

Check b works for each team: on our site Sales returned 6 and People Services 4. The three team counts add up to 19, because the 4 multi-team items count once for each of their two teams.

Check a equals 15 only if you are in all three teams. Otherwise it is the number of sample items that involve at least one of your teams, as shown on the Setup tab.

These are plain JQL, so they also work in saved filters, dashboard gadgets, board quick filters and automation conditions.

### 5. Open a sample work item

Open the sample work item **"Plan the 2027 roadmap workshop"**. It belongs to one team (Team B; Sales on our site) and is unassigned.

Find the **Teams** panel. If it is not open yet, click the **Teams** button in the row of buttons under the summary (it may be under **Apps**).

**Expected:** under **Team**, the panel shows Team B, and it lists Team B's members.

### 6. Add a team under "Also involves"

In the Teams panel, add Team C (People Services on our site) under **Also involves** and click **Save**.

**Expected:**

- The panel shows both teams and the members of each.
- After a few seconds, check c from step 4 returns **one more** than before (5 on our site).
- `teamName = "«Team C»" AND labels = teams-finally-sample` also returns one more (5 on our site).

### 7. Check the team notification

Right after saving, the panel shows one of two messages:

- **"Saved. «N» team members emailed."** Your site sends email. Every member of Team C gets one email from Jira with the subject `[«Team C»] New work for your team: «KEY» Plan the 2027 roadmap workshop`. Check another member's inbox.
- **"Saved. «N» team members notified with an @mention (this site's outgoing email is off)."** Many demo and test sites turn Jira's outgoing email off (ours does). The app then adds a comment to the work item that @mentions every Team C member, so each of them gets Jira's in-app notification (the bell). Scroll to the work item's comments to see it. In service-management projects the comment is internal.

You are never notified about your own change, and bot accounts are never notified. Changing Jira's own **Team** field on a work item notifies the new team the same way. Notifications can be turned off on the Setup tab (admins).

This answers [JRACLOUD-82542](https://jira.atlassian.com/browse/JRACLOUD-82542) (381 votes): team-based notifications.

### 8. Who should take this?

Stay on the same work item. In the Teams panel, find **Who should take this?**.

**Expected:**

- A list of the members of the work item's teams (Team B and, after step 6, Team C), without bots, ordered by how much open work each person already has in Jira, fewest first.
- The first person is marked **Best fit**. The current assignee, if any, is marked **Current**. Each row has an **Assign** button.

Click **Assign** on the Best fit row.

**Expected:** "Assigned to «name»." and Jira's **Assignee** field shows that person.

On our test site, the signed-in user was Best fit with 2 open items, ahead of colleagues with 21 and 30.

### 9. Workload tab

Open the **Workload** tab.

**Expected:**

- An "All teams at a glance" table, then one card per team, with your teams first. Each card shows open, overdue and unassigned work, the open items per person, and a pressure level (Calm, Busy or High pressure).
- Team A's card shows a **Rebalance?** message naming «busiest person shown on the Setup tab». The hint appears when one person has 4 or more open items and at least twice as many as the least busy person.

On our test site, Legal was the busiest team and Cassi Owens the busiest person, with 4 items.

If your site already has other work for these teams, the Workload tab includes it too. The sample-only numbers are on the Setup tab.

### 10. Rebalance a team in one click

On Team A's card, click **Rebalance…**.

**Expected:** a "Rebalance «Team A»" dialog with:

- the suggested moves, each with a checkbox (work item, from whom, to whom);
- a **Person / Open now / After moving** table.

On our test site it suggested moving two Legal items (PROC-144 and PROC-143) from Cassi Owens to the signed-in user: Cassi Owens 4 → 2, Kevin Campbell 1 → 1, signed-in user 0 → 2.

Click **Move «N» items**.

**Expected:** "Moved «N» items.", and the team's per-person chart evens out. The team's open, overdue and unassigned totals do not change; only who holds the work does.

How the plan is made: the app moves one item at a time from the busiest person to the least busy, until everyone is within one item of each other (up to 6 moves). Items that are not yet in progress, with the latest due date, go first. The plan is recomputed on the server when you click Move, and only the ticked moves are applied. The moves run as you, so Jira checks your Assign permission.

Rebalancing changes the sample data. To repeat it, reload the sample: **Remove sample work items**, then **Load sample work items** (step 14, then step 3).

### 11. Dashboard gadget

Go to **Dashboards → Create dashboard**, then **Add gadget**, search for **"Team workload"** and add **Team workload (Teams, Finally)**.

**Expected:** a compact table (Team, Open, Overdue, Unassigned, Pressure) and a bar chart of open items per team, with a **Refresh** button. The numbers match the Workload tab.

On our test site it showed Legal 10 open / 2 overdue / 3 unassigned (High pressure), Sales 6 / 1 / 1 (Busy) and People Services 4 / 1 / 1 (Calm). Your numbers include any changes you made in earlier steps.

### 12. Ask Rovo

Open Rovo chat, pick the **Teams, Finally** agent, and use its conversation starters or type:

1. *"Which of my teams is overloaded this week?"*
   **Expected:** the same team and the same open, overdue and unassigned numbers as the Workload tab, with links. The real answer on our test site (before rebalancing) was:
   > The Legal team is the most overloaded with a pressure score of 80. They have 10 open items and 2 overdue items. Cassi Owens is the busiest person with 4 items. There is a suggestion to move about 2 items from Cassi Owens to you.

   (The agent and the Workload tab count all open work for a team, not only sample items, so they can be higher than the Setup tab's sample count.)
2. *"What is my team working on?"*
   **Expected:** the open work for your teams with links, the same list as `teamMember = currentUser() AND statusCategory != Done`, and a link to the same search in Jira.
3. *"How do we rebalance the «Team A» team?"*
   **Expected:** the agent lists the suggested moves and asks you to confirm. It changes nothing until you reply with a clear yes. After you say yes, it moves the items, and the Workload tab shows the new numbers.

   If you already rebalanced Team A in step 10, the agent says the team is already balanced. For example, on our site, asked about Sales, it answered: "The Sales team is already balanced… Mitch Davis has 2 open items, while Emma Paris and you have 1 each." To see the confirm-and-move flow, reload the sample data (Remove, then Load) and ask again.

You can also try *"Who is on the Legal team?"* or *"Who should take «KEY»?"* with a work item key.

The agent always calls an action for numbers and never estimates. It has seven actions: `get-team-workload`, `list-my-teams-work`, `find-overloaded-teams`, `get-team-members`, `suggest-rebalance`, `suggest-assignee` (all read-only) and `apply-rebalance` (the only one that changes anything). They call the same code as the Workload tab, so the numbers match.

### 13. Optional: the same tools in Rovo Studio and MCP

Open **Rovo Studio → Tools → Connected apps → teams-finally**.

**Expected:** the Teams, Finally tools are listed, so any custom agent built in Rovo Studio can add them.

Over MCP (`rovo:mcp`, name "Teams Finally") the app exposes six read-only tools: the four above plus `suggest-rebalance` and `suggest-assignee`. The write action `apply-rebalance` is not exposed over MCP. Third-party MCP clients need the site admin to turn on the Rovo MCP setting, which is in Preview.

### 14. Clean up

On the **Setup** tab, click **Remove sample work items** and confirm with **Remove**. It takes a few seconds and deletes only work items labelled `teams-finally-sample`.

## If something looks wrong

| What you see | Why | What to do |
|---|---|---|
| No teams on the Setup tab, or "Couldn't read teams from Teamwork Graph" | The app was installed by someone who is not an org admin, so the Teamwork Graph scopes were not granted. Teamwork Graph then returns nothing. | Ask an org admin to install (or re-approve) the app, then click **Sync teams now**. |
| "Couldn't read members of «n» teams" | Teamwork Graph sometimes asks apps to slow down. The app retries with back-off, and teams keep their previous member list rather than going empty. | Wait a minute and click **Sync teams now** again. |
| A JQL count is lower than the Setup tab says | Jira's search index lags by a few seconds after the app writes its data. | Wait 10–30 seconds and run the query again. The 5-minute sweep catches anything missed. |
| `teamMember = currentUser()` returns 0 | You are not a member of any of the three sample teams. | Add yourself to one of them at home.atlassian.com, click **Sync teams now**, and run the query again. |
| "Team members unknown — open Apps → Teams, Finally once to sync." in the Teams panel | A team on the work item has not been synced yet. | Open **Apps → Teams, Finally** and click **Sync teams now**. |
| "Need at least 2 teams with 2+ members" when loading samples | The site has fewer than two uniquely named teams with two or more real members. | Create teams as shown below, then click **Sync teams now**. |
| "Only Jira admins can load sample data." | Sample data needs the Jira admin permission. | Use a Jira admin account, or try the JQL on your own work items. |
| Some "unassigned" sample items have an assignee | The project is a service-management project that auto-assigns new requests. | Use a Jira software or business project, or rely on the Workload tab, which always shows the real numbers. |
| No email arrived | The site's outgoing email is off, notifications are off, or you are checking your own inbox. | Look at the panel message and the work item's comments (see step 7), and check the toggle on the Setup tab. |
| No **Rebalance…** button, or Rovo says the team is already balanced | The team is already even: no one has 4 or more items and twice the lightest load. This is expected after step 10. | Reload the sample data (Remove, then Load) to start again. |
| "Couldn't move the work items", or an Assign button is disabled ("You need permission to assign this work item.") | Moves and Assign run as you, so Jira checks your Assign permission and whether the person can be assigned in that project. | Use an account with Assign permission in the sample project, or a project with default permissions. |
| The gadget is not in the gadget list | The dashboard's gadget search has not refreshed since the install. | Reload Jira and search for "Team workload" again. |
| The Teams, Finally agent is not in Rovo | Rovo is not enabled on the site, or the agent list has not refreshed. | Enable Rovo for the site, reload Jira, and look in the agent list in Rovo chat. |

### No teams on the site

Creating two teams takes about two minutes:

1. Go to home.atlassian.com → **Teams** → **Create team**.
2. Name it (for example "Legal") and add two or more people, including yourself.
3. Repeat for a second team (for example "Sales").
4. Back in Jira, open **Apps → Teams, Finally → Setup** and click **Sync teams now**.
