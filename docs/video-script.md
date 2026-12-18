# Teams, Finally: 3-minute video script

- **Target length:** 3:00 (the rules allow under 5 minutes).
- **Upload:** public on YouTube, in English, with captions on.
- **Data:** synthetic only. Made-up people, made-up work items, a test site.
- **Audio:** voice-over only. No music, no sound effects.
- **Visuals:** no logos, and no third-party trademarks on screen (see "Before recording").

The demo follows JUDGES.md (steps 2–9), so what judges see in the video is what they can repeat.

## Script

### 0:00–0:15 Hook

| | |
|---|---|
| **Screen** | Plain title card, dark text on a light background. |
| **Voice-over** | "Atlassian added Teams. Jira still can't show your team's work. You can't search for all my teams, you can't put two teams on one work item, and you can't email a team." |
| **Caption** | Atlassian added Teams. Jira still can't show your team's work. |

### 0:15–0:40 The problem

| | |
|---|---|
| **Screen** | Text card: the five requests appear one by one with their votes; the total counts up to ~1,630. Then a second card: "Atlassian's demo site: three separate 'Teams' checkbox fields". |
| **Voice-over** | "Five open requests on Atlassian's own tracker ask for this. Together they have about sixteen hundred and thirty votes. Even Atlassian's demo site has three separate Teams checkbox fields as a workaround. Teams, Finally fixes this inside Jira, and it runs entirely on Atlassian." |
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

### 0:40–0:55 Open the app and load sample work

| | |
|---|---|
| **Screen** | Jira: **Apps → Teams, Finally**. Click **Setup**, then **Sync teams now**. Pick a project and click **Load sample work items**. Hold on the expected counts. |
| **Voice-over** | "I open Apps, Teams, Finally. Opening the app reads my teams from Teamwork Graph. On Setup, I load fifteen sample work items across three real teams. The tab shows exactly what each search should return." |
| **Caption** | 15 sample work items · 3 real teams · expected counts shown |

### 0:55–1:25 Team search in plain JQL

| | |
|---|---|
| **Screen** | Jira search, JQL mode. Type each query and zoom on the result count. Put the Setup tab's expected number on screen next to it. |
| **Voice-over** | "Now plain Jira search. teamMember equals currentUser: every item for every team I'm in. The count matches the Setup tab. teamName equals Legal: one team, by name. teamCount greater than one: items that involve two teams. And order by teamSort sorts by team name. These work in filters, boards, dashboards and automation." |
| **Caption** | Changes with each query: |

Captions for this segment, in order:

1. `teamMember = currentUser()`: all my teams' work
2. `teamName = "Legal"`: a team by name
3. `teamCount > 1`: work that needs more than one team
4. `ORDER BY teamSort`: sort by team

### 1:25–1:50 Two teams on one work item, and a team email

| | |
|---|---|
| **Screen** | Open "Plan the 2027 roadmap workshop" (owned by Front End Wizards). In the **Teams** panel, add **Legal** under **Also involves** and save. Cut to a Legal member's inbox (a test account) showing the email subject. Cut back to search: `teamCount > 1` is now one higher. |
| **Voice-over** | "This work item belongs to Front End Wizards. In the Teams panel, I add Legal under Also involves. Every Legal member gets one email from Jira. And the search for work that needs more than one team now shows one more item." |
| **Caption** | "Also involves": more than one team · the whole team is emailed |

### 1:50–2:20 Workload

| | |
|---|---|
| **Screen** | **Workload** tab. Scroll slowly through the team cards. Zoom on the busiest person and the rebalance hint. |
| **Voice-over** | "The Workload tab. For each of my teams: open, overdue and unassigned work, and the load per person. One person on the support team has four items, two of them overdue, while others have none. Teams, Finally suggests moving two of them. The numbers come from the same team search, so they match Jira." |
| **Caption** | Open · overdue · unassigned · load per person · rebalance hint |

Read the real numbers off the screen; adjust "four", "two" and "two" if they differ.

### 2:20–2:45 Teamwork Graph, Rovo and MCP

| | |
|---|---|
| **Screen** | 3 seconds of the "How it works" diagram from the README. Then Rovo chat: pick the **Teams, Finally** agent, type "Which of my teams is overloaded?", show the answer. Then 4 seconds of a neutral MCP client listing the four tools and the same answer. |
| **Voice-over** | "Membership comes from Teamwork Graph and is indexed into Jira, so search follows the real team structure. Rovo uses the same data. I ask the Teams, Finally agent: which of my teams is overloaded? Same team, same numbers, with links. And the same four tools work over MCP." |
| **Caption** | Teamwork Graph → Jira index → Rovo agent + MCP tools, same numbers |

### 2:45–3:00 Close

| | |
|---|---|
| **Screen** | Closing card: "Teams, Finally", one line, install link, "Runs on Atlassian". |
| **Voice-over** | "Teams, Finally. For any business team that works in Jira: legal, IT, design, finance. It runs on Atlassian, and no data leaves your site. The install link is below." |
| **Caption** | Teams, Finally · Runs on Atlassian · install link in the description |

Voice-over total: about 340 words. At a calm pace that is about 2.5 minutes, which leaves room for pauses during clicks.

## Shot list

| # | Shot | Source | Length | Notes |
|---|---|---|---|---|
| 1 | Hook title card | Slide or text card | 15 s | Plain background, no logos |
| 2 | Five requests with votes, counting to ~1,630 | Text card | 15 s | Typed text, not screenshots |
| 3 | "Three Teams checkbox fields" card | Text card | 10 s | Describe it in text; don't show the other site |
| 4 | Apps → Teams, Finally → Setup → Sync teams now | Screen recording | 5 s | |
| 5 | Load sample work items → expected counts | Screen recording | 10 s | Hold 3 s on the counts |
| 6 | Four JQL queries with counts | Screen recording | 30 s | Zoom on each count; overlay the expected number |
| 7 | Work item → Teams panel → add Legal → save | Screen recording | 15 s | Use "Plan the 2027 roadmap workshop" |
| 8 | Test member's inbox showing the email subject | Screen recording | 5 s | Test account only; blur the address |
| 9 | `teamCount > 1` search, now one higher | Screen recording | 5 s | |
| 10 | Workload tab, team cards and rebalance hint | Screen recording | 30 s | Slow scroll, zoom on the hint |
| 11 | "How it works" diagram | README diagram as an image | 3 s | |
| 12 | Rovo chat with the Teams, Finally agent | Screen recording | 18 s | Pre-type the question; cut the wait |
| 13 | MCP client: tools list and answer | Screen recording | 4 s | Neutral client with no brand visible (e.g. a terminal), or crop it |
| 14 | Closing card | Slide or text card | 15 s | Name, one line, install link, "Runs on Atlassian" |

## Before recording

- **Check every team name on screen.** The demo site has a team called "AWS Support", which is a third-party trademark. Rename it for the recording (for example "Cloud Support") or pick another team before loading sample data.
- **Check every person on screen.** Make sure all names, avatars and emails are made-up test accounts.
- **Load the data, then reload it on camera.** Do a dry run, click **Remove sample work items**, then record the real load. Wait 30 seconds after loading before recording the search shots, so Jira's index has caught up.
- **Hide the noise.** Use 1920×1080, browser zoom 125%, no bookmarks bar, no other tabs, notifications off.
- **Keep the MCP client neutral.** Its brand must not be visible.
- **Captions.** Upload the voice-over as an SRT file to YouTube and burn in the segment captions above.
- **Final check.** Under 5 minutes, public, English, no music, no logos, no third-party trademarks.
