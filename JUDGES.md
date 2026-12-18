# Teams, Finally: judge walkthrough (about 8 minutes)

This guide checks every feature with exact numbers. The Setup tab shows the expected numbers after you load the sample data, so you can compare them with Jira search.

Placeholders in «angle quotes» mean "read this from the Setup tab". The numbers depend on the teams on your site, so we do not print them here.

## Before you start (1 minute)

You need:

- A Jira Cloud site where you are an **org admin**.
- At least **two teams with two or more people each**, and you in at least one of them. Check at home.atlassian.com → Teams. No teams? See [No teams on the site](#no-teams-on-the-site) below (2 minutes).
- A project where you can create and delete work items (any project type).
- Rovo enabled on the site (for step 9).

## Walkthrough

| # | Step | Time |
|---|---|---|
| 1 | Install as an org admin | 1 min |
| 2 | Open the app (first team sync) | 0.5 min |
| 3 | Load sample work items | 1 min |
| 4 | Run the JQL checks | 1.5 min |
| 5 | Open a sample work item | 0.5 min |
| 6 | Add a team under "Also involves" | 1 min |
| 7 | Check the team email | 0.5 min |
| 8 | Workload tab | 1 min |
| 9 | Ask Rovo | 1 min |
| 10 | Optional: MCP tools | 1 min |
| 11 | Clean up | 0.5 min |

### 1. Install as an org admin

Open «INSTALL LINK», pick your site and approve the permissions.

**Install as an org admin.** Teams, Finally reads teams through Teamwork Graph, and its two Teamwork Graph scopes (`read:graph:user:atlassian`, `read:graph:team:atlassian`) can only be approved by an org admin. If a site admin who is not an org admin installs it, the app sees no teams.

### 2. Open the app

In Jira, open **Apps → Teams, Finally**.

Opening the app reads your teams from Teamwork Graph, as you. This is the first sync.

Go to the **Setup** tab and click **Sync teams now**.

**Expected:** the Setup tab lists your site's teams with their member counts.

### 3. Load sample work items

On the **Setup** tab, pick a project and click **Load sample work items**.

**Expected:**

- 15 work items are created, all labelled `teams-finally-sample`.
- They are spread over three real teams from your site (your own teams first). We call them Team A, Team B and Team C here; the Setup tab shows their real names.
- One person in Team A gets 4 items, 2 of them overdue. Some items are unassigned, some are overdue, and 4 involve two teams.
- The Setup tab shows the expected counts and the JQL to check them.

If you see the warning "The Team field is not on this project's create screen", that is fine. The items are still created, and their teams are recorded under "Also involves" instead. Every check below still works.

### 4. Run the JQL checks

Open Jira search (**Filters → Search work items**), switch to **JQL**, and run each query.

| # | JQL | Expected count | Which open request it answers |
|---|---|---|---|
| a | `teamMember = currentUser() AND labels = teams-finally-sample` | «N shown on the Setup tab» | [JRACLOUD-97542](https://jira.atlassian.com/browse/JRACLOUD-97542): work of all my teams (95 votes) |
| b | `teamName = "«Team A name»" AND labels = teams-finally-sample` | «Team A count shown on the Setup tab» | [JRACLOUD-97552](https://jira.atlassian.com/browse/JRACLOUD-97552): teams by name (29 votes) |
| c | `teamCount > 1 AND labels = teams-finally-sample` | «multi-team count shown on the Setup tab» (4 when three different teams were used) | [JRACLOUD-89087](https://jira.atlassian.com/browse/JRACLOUD-89087): more than one team (470 votes) |
| d | `labels = teams-finally-sample ORDER BY teamSort` | 15, grouped by team name | [JRACLOUD-87808](https://jira.atlassian.com/browse/JRACLOUD-87808): sort by team (657 votes) |

Repeat check b for Team B and Team C if you like; the Setup tab shows a count for each team.

These are plain JQL, so they also work in saved filters, dashboard gadgets, board quick filters and automation conditions.

### 5. Open a sample work item

Open the sample work item **"Plan the 2027 roadmap workshop"**. It belongs to one team (Team B) and is unassigned.

Find the **Teams** panel. If it is not open yet, click the **Teams** button in the row of buttons under the summary (it may be under **Apps**).

**Expected:** the panel shows Team B as the team and lists its members.

### 6. Add a team under "Also involves"

In the Teams panel, add a second team (for example Team C) under **Also involves** and save.

**Expected:**

- The panel now shows both teams and the members of each.
- After a few seconds, check c from step 4 returns **one more** than before.
- `teamName = "«Team C name»" AND labels = teams-finally-sample` also returns one more.

### 7. Check the team email

Every member of the team you just added gets one email from Jira with the subject:

`[«Team C name»] New work for your team: «KEY» Plan the 2027 roadmap workshop`

You do not get the email yourself, because you made the change. To see it, check the inbox of another member of that team, or ask a teammate. Jira only emails people who can see the work item. Emails can be turned off on the Setup tab.

This answers [JRACLOUD-82542](https://jira.atlassian.com/browse/JRACLOUD-82542) (381 votes): team-based notifications.

### 8. Workload tab

Open the **Workload** tab.

**Expected:**

- Your teams come first. Each team shows open, overdue and unassigned work, work assigned to people outside the team, and the load per person.
- Team A shows «busiest person shown on the Setup tab» as the busiest person, with a rebalance hint such as "move «n» items from «busiest person» to «lightest person»". The hint appears when one person has 4 or more open items and at least twice as many as the least busy person.

If your site already has work for these teams, the Workload tab includes it too. The sample-only numbers are on the Setup tab.

### 9. Ask Rovo

Open Rovo chat, pick the **Teams, Finally** agent, and ask:

1. *"Which of my teams is overloaded?"*
   **Expected:** the same team and the same open, overdue and unassigned numbers as the Workload tab, with links to the work items.
2. *"What is my team working on?"*
   **Expected:** the open work for your teams, the same list as `teamMember = currentUser() AND statusCategory != Done`.

You can also try *"Who is on «Team A name»?"*.

The agent uses four actions: `get-team-workload`, `list-my-teams-work`, `find-overloaded-teams`, `get-team-members`. They call the same code as the Workload tab, so the numbers match.

### 10. Optional: MCP tools

The same four tools are exposed through `rovo:mcp`. Connect an MCP client to the Atlassian Rovo MCP server for your site (following Atlassian's guide), list the tools, and ask the same question as in step 9.

**Expected:** the four Teams, Finally tools are listed, and the answer matches step 9.

### 11. Clean up

On the **Setup** tab, click **Remove sample work items**. This deletes only work items labelled `teams-finally-sample`.

## If something looks wrong

| What you see | Why | What to do |
|---|---|---|
| No teams on the Setup tab, or an access message | The app was installed by someone who is not an org admin, so the Teamwork Graph scopes were not granted. Teamwork Graph then returns nothing. | Ask an org admin to install (or re-approve) the app, then click **Sync teams now**. |
| A JQL count is lower than the Setup tab says | Jira's search index lags by a few seconds after the app writes its data. | Wait 10–30 seconds and run the query again. The 5-minute sweep catches anything missed. |
| `teamMember = currentUser()` returns 0 | You are not a member of any of the three sample teams. | Add yourself to one of them at home.atlassian.com, click **Sync teams now**, and wait up to 5 minutes. The sweep re-indexes that team's work items. |
| "Need at least 2 teams with 2+ members" when loading samples | The site has fewer than two teams with two or more people. | Create teams as shown below, then click **Sync teams now**. |
| No email arrived | Emails are off, the recipient cannot see the work item, or you are checking your own inbox (you are never emailed about your own change). | Check the toggle on the Setup tab and the project's permissions, and check another member's inbox. |
| The Teams, Finally agent is not in Rovo | Rovo is not enabled on the site, or the agent list has not refreshed. | Enable Rovo for the site, reload Jira, and look under the agent list in Rovo chat. |

### No teams on the site

Creating two teams takes about two minutes:

1. Go to home.atlassian.com → **Teams** → **Create team**.
2. Name it (for example "Legal") and add two or more people, including yourself.
3. Repeat for a second team (for example "Front End Wizards").
4. Back in Jira, open **Apps → Teams, Finally → Setup** and click **Sync teams now**.
