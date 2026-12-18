# Teams, Finally: privacy policy

Last updated: 18 December 2026

Teams, Finally is a Forge app for Jira. It runs entirely on Atlassian's Forge platform ("Runs on Atlassian"): it calls no outside servers and sends no data outside your Atlassian site.

## What the app stores

| Data | Where | Why |
|---|---|---|
| Team IDs, team names and avatar links | Forge storage for your site | To list teams and match them to work items |
| Team members' Atlassian account IDs and display names | Forge storage for your site | To make `teamMember = currentUser()` work and to show who is on a team |
| A `teamsFinally` property on work items that have a team (team IDs, team names, member account IDs, team count) | Your Jira site, on the work item | So Jira can search work by team. Anyone who can see the work item can read it |
| App settings (team notifications on/off) and the keys of sample work items | Forge storage for your site | To remember settings and clean up sample data |

Team membership is read from Atlassian Teamwork Graph as the signed-in user, so the app only sees teams and people that user can see.

## What the app does not do

- It does not send data to any third party or outside service.
- It does not track users, show ads, or use cookies of its own.
- It does not use AI models of its own. The Rovo agent uses Atlassian Rovo, under your site's Rovo settings.

## Notifications

When a team is added to a work item, the app asks Jira to email that team's members. If Jira's outgoing email is off on your site, it posts an internal comment that @mentions them instead. Admins can turn this off on the app's Setup tab.

## Retention and deletion

Forge storage data is deleted by Atlassian when the app is uninstalled. The `teamsFinally` work item properties remain on work items until an admin deletes them (for example with the Jira REST API). Sample work items can be removed from the Setup tab.

## Contact

Questions or deletion requests: sivat241@gmail.com
