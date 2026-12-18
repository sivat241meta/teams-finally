# Teams, Finally: 3-minute video script

- **Target length:** 3:00 (the rules allow under 5 minutes).
- **Upload:** public on YouTube, in English, with captions on.
- **Data:** synthetic only. A test site, its seeded people, and the app's sample work items.
- **Audio:** voice-over only. No music, no sound effects.
- **Visuals:** no logos, and no third-party trademarks on screen (see "Before recording").

The demo follows JUDGES.md (steps 2–10), so what judges see in the video is what they can repeat. The numbers below are the real ones from our test site. If a re-recording gives different numbers, say what the screen shows.

## Script

### 0:00–0:15 Hook

| | |
|---|---|
| **Screen** | Plain title card, dark text on a light background. |
| **Voice-over** | "Atlassian added Teams. Jira still can't show your team's work. You can't search for all my teams, you can't put two teams on one work item, and you can't notify a team." |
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
| **Screen** | Jira: **Apps → Teams, Finally**. Click **Setup**, then **Sync teams now**. Pick a project and click **Load sample work items**. Hold on "Run these searches in Jira — the numbers should match exactly". |
| **Voice-over** | "I open Apps, Teams, Finally. It reads my teams from Teamwork Graph. On Setup, I load fifteen sample work items across three real teams: Legal, Sales and People Services. The tab shows exactly what each search should return." |
| **Caption** | 15 sample work items · 3 real teams · expected counts shown |

### 0:55–1:25 Team search in plain JQL

| | |
|---|---|
| **Screen** | Click each **Run** link (or type in Jira search, JQL mode). Zoom on the result count. Put the Setup tab's expected number on screen next to it. |
| **Voice-over** | "Now plain Jira search. teamMember equals currentUser: fifteen, every item for every team I'm in, exactly as predicted. teamName equals Legal: nine. teamCount greater than one: four items that need two teams. And order by teamSort sorts by team name. These work in filters, boards, dashboards and automation." |
| **Caption** | Changes with each query: |

Captions for this segment, in order:

1. `teamMember = currentUser()` → 15: all my teams' work
2. `teamName = "Legal"` → 9: a team by name
3. `teamCount > 1` → 4: work that needs more than one team
4. `ORDER BY teamSort`: sort by team

### 1:25–1:50 Two teams on one work item, and a team notification

| | |
|---|---|
| **Screen** | Open "Plan the 2027 roadmap workshop" (team: Sales). In the **Teams** panel, add **People Services** under **Also involves** and click **Save**. Zoom on "Saved. N team members notified with an @mention (this site's outgoing email is off)." Scroll to the comment that @mentions the members. Cut to a People Services member's bell notification (a test account). Cut back to search: `teamCount > 1` now shows 5. |
| **Voice-over** | "This work item belongs to Sales. In the Teams panel, I add People Services under Also involves. Every People Services member is notified. This site has outgoing email turned off, so Teams, Finally posts a comment that mentions them, and they get Jira's bell notification. Work that needs two teams: now five." |
| **Caption** | "Also involves": more than one team · the whole team is notified |

### 1:50–2:20 Workload

| | |
|---|---|
| **Screen** | **Workload** tab. Show "All teams at a glance", then scroll slowly to the Legal card. Zoom on the per-person chart and the **Rebalance?** message. |
| **Voice-over** | "The Workload tab. For each of my teams: open, overdue and unassigned work, and the load per person. Legal is under the most pressure. Cassi Owens has four items, two of them overdue, while others have almost none. Teams, Finally suggests moving about two of them. The numbers come from the same team search, so they match Jira." |
| **Caption** | Open · overdue · unassigned · load per person · rebalance hint |

### 2:20–2:45 Teamwork Graph, Rovo and MCP

| | |
|---|---|
| **Screen** | 3 seconds of the "How it works" diagram from the README. Then Rovo chat: pick the **Teams, Finally** agent, click the starter "Which of my teams is overloaded this week?", show the answer. Then 4 seconds of **Rovo Studio → Tools → Connected apps → teams-finally** listing the four tools. |
| **Voice-over** | "Membership comes from Teamwork Graph and is indexed into Jira, so search follows the real team structure. Rovo uses the same data. Which of my teams is overloaded this week? Legal: pressure fifty-three, ten open, two overdue, and Cassi Owens is the busiest. Same numbers as the Workload tab. The same four tools are ready for custom agents in Rovo Studio, and over MCP." |
| **Caption** | Teamwork Graph → Jira index → Rovo agent + MCP tools, same numbers |

The real answer on our site, for reference:

> The Legal team is the most overloaded with a pressure score of 53. They have 10 open items and 2 overdue items. Cassi Owens is the busiest person with 4 items. There is a suggestion to move about 2 items from Cassi Owens to «signed-in user».

### 2:45–3:00 Close

| | |
|---|---|
| **Screen** | Closing card: "Teams, Finally", one line, install link, "Runs on Atlassian". |
| **Voice-over** | "Teams, Finally. For any business team that works in Jira: legal, sales, people services, IT. It runs on Atlassian, and no data leaves your site. The install link is below." |
| **Caption** | Teams, Finally · Runs on Atlassian · install link in the description |

Voice-over total: about 370 words. At a calm pace that is about 2 minutes 40 seconds, which leaves room for pauses during clicks.

## Shot list

| # | Shot | Source | Length | Notes |
|---|---|---|---|---|
| 1 | Hook title card | Slide or text card | 15 s | Plain background, no logos |
| 2 | Five requests with votes, counting to ~1,630 | Text card | 15 s | Typed text, not screenshots |
| 3 | "Three Teams checkbox fields" card | Text card | 10 s | Describe it in text; don't show the other site |
| 4 | Apps → Teams, Finally → Setup → Sync teams now | Screen recording | 5 s | |
| 5 | Load sample work items → expected counts | Screen recording | 10 s | Takes about 15 s; cut the wait; hold 3 s on the counts |
| 6 | Four JQL checks with counts (15, 9, 4, sorted) | Screen recording | 30 s | Zoom on each count; overlay the expected number |
| 7 | Work item → Teams panel → add People Services → Save → panel message | Screen recording | 12 s | Use "Plan the 2027 roadmap workshop" |
| 8 | The @mention comment, then a member's bell notification | Screen recording | 8 s | Test account only |
| 9 | `teamCount > 1` search, now 5 | Screen recording | 5 s | |
| 10 | Workload tab, Legal card and Rebalance? message | Screen recording | 30 s | Slow scroll, zoom on the hint |
| 11 | "How it works" diagram | README diagram as an image | 3 s | |
| 12 | Rovo chat with the Teams, Finally agent | Screen recording | 18 s | Use the conversation starter; cut the wait |
| 13 | Rovo Studio → Tools → Connected apps → teams-finally | Screen recording | 4 s | Four tools visible |
| 14 | Closing card | Slide or text card | 15 s | Name, one line, install link, "Runs on Atlassian" |

## Before recording

- **Check every team name on screen.** Do not show the demo site's "AWS Support" team; "AWS" is a third-party trademark. Our sample uses Legal, Sales and People Services, so keep the Teams found table and team pickers scrolled or cropped away from it.
- **Check every person on screen.** Use only the site's seeded people and test accounts. The Rovo answer names the signed-in user ("to «signed-in user»"); blur that name if you prefer.
- **Load the data, then reload it on camera.** Do a dry run, click **Remove sample work items**, then record the real load. Wait 30 seconds after loading before recording the search shots, so Jira's index has caught up.
- **Hide the noise.** Use 1920×1080, browser zoom 125%, no bookmarks bar, no other tabs, notifications off.
- **Captions.** Upload the voice-over as an SRT file to YouTube and burn in the segment captions above.
- **Final check.** Under 5 minutes, public, English, no music, no logos, no third-party trademarks.
