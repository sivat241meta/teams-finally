# Teams, Finally: video script

- **Published cut:** 2:32, 1440p60, with captions burned in. It tells the same story as this longer working script (problem → See → Share → Balance → Ask → under the hood).
- **Upload:** public on YouTube, in English.
- **Data:** synthetic only. A test site, its seeded people, and the app's sample work items.
- **Audio:** AI voice-over (Gemini TTS) plus soft UI clicks generated in code. No music.
- **Visuals:** no logos, and no third-party trademarks on screen (see "Before recording").

The demo follows JUDGES.md (steps 2–13), so what judges see in the video is what they can repeat. The numbers below are the real ones from our test site. If a re-recording gives different numbers, say what the screen shows.

## Script

### 0:00–0:15 Hook

| | |
|---|---|
| **Screen** | Plain title card, dark text on a light background. |
| **Voice-over** | "Atlassian added Teams. Jira still can't show your team's work. You can't search for all my teams, you can't put two teams on one work item, and you can't notify a team." |
| **Caption** | Atlassian added Teams. Jira still can't show your team's work. |

### 0:15–0:35 The problem

| | |
|---|---|
| **Screen** | Text card: the five requests appear one by one with their votes; the total counts up to ~1,630. Then a second card: "Atlassian's demo site: three separate 'Teams' checkbox fields". |
| **Voice-over** | "Five open requests on Atlassian's own tracker ask for this, with about sixteen hundred and thirty votes. Even Atlassian's demo site has three separate Teams checkbox fields as a workaround. Teams, Finally fixes this inside Jira, and it runs entirely on Atlassian." |
| **Caption** | 5 open requests · ~1,630 votes · jira.atlassian.com |

Card text (keep it exactly like this):

```
JRACLOUD-87808  Sort by Team in gadgets, JQL, boards      657
JRACLOUD-89087  More than one team on an issue            470
JRACLOUD-82542  Team in notifications and automation      381
JRACLOUD-97542  JQL for all teams I'm a member of          95
JRACLOUD-97552  membersOf() with team names                29
                                                 Total  ~1,630
```

### 0:35–0:50 Open the app and load sample work

| | |
|---|---|
| **Screen** | Jira: **Apps → Teams, Finally**. Click **Setup**, then **Sync teams now**. Pick a project and click **Load sample work items**. Hold on "Run these searches in Jira — the numbers should match exactly". |
| **Voice-over** | "I open Apps, Teams, Finally. It reads my teams from Teamwork Graph. On Setup, I load fifteen sample work items across three real teams: Legal, Sales and People Services. The tab shows exactly what each search should return." |
| **Caption** | 15 sample work items · 3 real teams · expected counts shown |

### 0:50–1:15 Team search in plain JQL

| | |
|---|---|
| **Screen** | Click each **Run** link. Zoom on the result count. Put the Setup tab's expected number on screen next to it. |
| **Voice-over** | "Now plain Jira search. teamMember equals currentUser: fifteen, exactly as predicted. teamName equals Legal: nine. teamCount greater than one: four items that need two teams. And order by teamSort sorts by team. These work in filters, boards, dashboards and automation." |
| **Caption** | Changes with each query: |

Captions for this segment, in order:

1. `teamMember = currentUser()` → 15: all my teams' work
2. `teamName = "Legal"` → 9: a team by name
3. `teamCount > 1` → 4: work that needs more than one team
4. `ORDER BY teamSort`: sort by team

### 1:15–1:35 Two teams on one work item, and a team notification

| | |
|---|---|
| **Screen** | Open "Plan the 2027 roadmap workshop" (team: Sales). In the **Teams** panel, add **People Services** under **Also involves** and click **Save**. Zoom on "Saved. N team members notified with an @mention (this site's outgoing email is off)." Show the comment that @mentions the members, then a member's bell notification (a test account). |
| **Voice-over** | "This work item belongs to Sales. I add People Services under Also involves. Every People Services member is notified. This site has email turned off, so Teams, Finally mentions them in a comment, and they get Jira's bell notification." |
| **Caption** | "Also involves": more than one team · the whole team is notified |

### 1:35–1:50 Who should take this?

| | |
|---|---|
| **Screen** | Same panel, **Who should take this?**. Zoom on the **Best fit** row and its open count, then the colleagues with 21 and 30. Click **Assign**; show "Assigned to …" and Jira's Assignee field. |
| **Voice-over** | "Who should take it? The panel ranks everyone on both teams by their open work in Jira. Best fit has two open items; the others have twenty-one and thirty. One click assigns it." |
| **Caption** | Who should take this? · ranked by open work · one-click Assign |

### 1:50–2:10 Workload

| | |
|---|---|
| **Screen** | **Workload** tab. Show "All teams at a glance", then scroll to the Legal card. Zoom on the per-person chart and the **Rebalance?** message. |
| **Voice-over** | "The Workload tab. For each of my teams: open, overdue and unassigned work, and the load per person. Legal is under the most pressure: Cassi Owens has four items, two of them overdue, while a teammate has none." |
| **Caption** | Open · overdue · unassigned · load per person |

### 2:10–2:35 Rebalance in one click

| | |
|---|---|
| **Screen** | Click **Rebalance…**. Hold on the dialog: two suggested moves with checkboxes, and the **Person / Open now / After moving** table (Cassi Owens 4 → 2, Kevin Campbell 1 → 1, signed-in user 0 → 2). Click **Move 2 items**. Show "Moved 2 items." and the chart evening out. |
| **Voice-over** | "Rebalance shows exactly what would change before anything moves: two items from Cassi to a teammate, four becomes two. I can untick any move. Move two items. Jira reassigns them as me, with my permissions, and the chart evens out." |
| **Caption** | Preview the moves · untick any · Move 2 items |

### 2:35–2:50 Dashboard gadget

| | |
|---|---|
| **Screen** | A dashboard named "Teams, Finally demo" with the **Team workload (Teams, Finally)** gadget: the team table (Legal 10 / 2 / 3 High pressure, Sales 6 / 1 / 1 Busy, People Services 4 / 1 / 1 Calm) and the open-items chart. Optionally show **Add gadget** → search "Team workload" first. |
| **Voice-over** | "The same numbers on any Jira dashboard: the Team workload gadget shows open, overdue and unassigned work and pressure for every team." |
| **Caption** | Team workload gadget · any Jira dashboard |

### 2:50–3:15 Teamwork Graph, Rovo and MCP

| | |
|---|---|
| **Screen** | 3 seconds of the "How it works" diagram from the README. Then Rovo chat with the **Teams, Finally** agent: the starter "Which of my teams is overloaded this week?" and its answer. Then "How do we rebalance the Legal team?": the agent lists the moves and asks to confirm; type "yes"; it moves them. Then 3 seconds of **Rovo Studio → Tools → Connected apps → teams-finally**. |
| **Voice-over** | "Membership comes from Teamwork Graph and is indexed into Jira. Rovo uses the same data. Which team is overloaded? Legal: pressure fifty-three, ten open, two overdue. How do we rebalance it? The agent shows the moves and waits for my yes before it changes anything. The read-only tools are also ready for Rovo Studio agents and MCP." |
| **Caption** | Teamwork Graph → Jira index → Rovo agent + MCP tools, same numbers |

The real answer on our site, for reference:

> The Legal team is the most overloaded with a pressure score of 80. They have 10 open items and 2 overdue items. Cassi Owens is the busiest person with 4 items. There is a suggestion to move about 2 items from Cassi Owens to «signed-in user».

### 3:15–3:30 Close

| | |
|---|---|
| **Screen** | Closing card: "Teams, Finally", one line, install link, "Runs on Atlassian". |
| **Voice-over** | "Teams, Finally. For any business team that works in Jira: legal, sales, people services, IT. It runs on Atlassian, and no data leaves your site. The install link is below." |
| **Caption** | Teams, Finally · Runs on Atlassian · install link in the description |

Voice-over total: about 410 words. At a calm pace that is about 3 minutes, which leaves room for pauses during clicks within 3:30.

## Shot list

The edit order is above. Record in this order instead, because rebalancing changes the sample data: shots 4–10, then 13–16 (Rovo rebalance on fresh sample data), then **Remove** and **Load** the sample again and record 11–12.

| # | Shot | Source | Length | Notes |
|---|---|---|---|---|
| 1 | Hook title card | Slide or text card | 15 s | Plain background, no logos |
| 2 | Five requests with votes, counting to ~1,630 | Text card | 12 s | Typed text, not screenshots |
| 3 | "Three Teams checkbox fields" card | Text card | 8 s | Describe it in text; don't show the other site |
| 4 | Apps → Teams, Finally → Setup → Sync teams now | Screen recording | 5 s | |
| 5 | Load sample work items → expected counts | Screen recording | 10 s | Takes about 15 s; cut the wait; hold 3 s on the counts |
| 6 | Four JQL checks with counts (15, 9, 4, sorted) | Screen recording | 25 s | Zoom on each count; overlay the expected number |
| 7 | Work item → Teams panel → add People Services → Save → panel message | Screen recording | 12 s | Use "Plan the 2027 roadmap workshop" |
| 8 | The @mention comment, then a member's bell notification | Screen recording | 8 s | Test account only |
| 9 | Who should take this? → Best fit → Assign → Assignee field | Screen recording | 15 s | Same work item |
| 10 | Workload tab, Legal card and Rebalance? message | Screen recording | 20 s | Slow scroll |
| 11 | Rebalance… dialog → Move 2 items → "Moved 2 items." → chart | Screen recording | 25 s | Hold 3 s on "Open now / After moving" |
| 12 | Dashboard with the Team workload gadget | Screen recording | 15 s | Dashboard named "Teams, Finally demo" |
| 13 | "How it works" diagram | README diagram as an image | 3 s | |
| 14 | Rovo chat: "Which of my teams is overloaded this week?" | Screen recording | 8 s | Use the conversation starter; cut the wait |
| 15 | Rovo chat: "How do we rebalance the Legal team?" → confirm → moved | Screen recording | 11 s | Record on fresh sample data, before shot 11 |
| 16 | Rovo Studio → Tools → Connected apps → teams-finally | Screen recording | 3 s | Tools visible |
| 17 | Closing card | Slide or text card | 15 s | Name, one line, install link, "Runs on Atlassian" |

## Before recording

- **Check every team name on screen.** Do not show the demo site's "AWS Support" team; "AWS" is a third-party trademark. Our sample uses Legal, Sales and People Services, so keep the Teams found table, team pickers and the gadget scrolled or cropped away from it.
- **Check every person on screen.** Use only the site's seeded people and test accounts. The Rovo answer, the Rebalance dialog and "Who should take this?" name the signed-in user; blur that name if you prefer.
- **Rebalancing changes the data.** Follow the recording order above, and reload the sample (Remove, then Load) between takes.
- **Load the data, then reload it on camera.** Do a dry run, click **Remove sample work items**, then record the real load. Wait 30 seconds after loading before recording the search shots, so Jira's index has caught up.
- **Hide the noise.** Use 1920×1080, browser zoom 125%, no bookmarks bar, no other tabs, notifications off.
- **Captions.** Upload the voice-over as an SRT file to YouTube and burn in the segment captions above.
- **Final check.** Under 5 minutes, public, English, no music, no logos, no third-party trademarks.
