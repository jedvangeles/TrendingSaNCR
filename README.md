# TrendingSaNCR
cross-platform social analytics dashboard

### Reports and CSV staging

Sign in as an Analyst or Administrator. Under **Reports & Insights**, choose the campaign, platform and reporting window, enter a title, select sections and generate the report. Open a saved report from history to read or download its UTF-8 text file. Each saved report uses the records and review decisions available at generation time. Report history is shared by authorized staff.

Use **Import CSV** to validate one file or a batch. Confirm the batch in the upload dialog, or close it and open **Settings → Import history → CSV Staging Review** to review, save or discard individual files. Pending previews belong to the signed-in account, expire after 15 minutes and are cleared on server restart. Each account can hold up to 20 previews. Saved imports appear in Shared Import History.

Both features run through the Node server on the same origin. Locally, run Node 24, `npm ci`, then `npm start`. On Railway, keep the existing start command, database settings, and volume. For SQLite, `DB_FILE` must point inside the mounted volume for saved reports to survive redeployment. A single Node instance holds pending previews. Neither feature needs a Bright Data key.

### Railway collection and campaign controls

An active Administrator can open **Request Latest Data** on the Railway dashboard, select a campaign, platform and content type, then use **Pull latest data** to confirm a billable request. Set `BRIGHT_DATA_API_KEY` on the server and use a Bright Data account with billing and access to the selected scraper. **Check status** resumes the existing request. If its submission is uncertain, check for a matching run before starting another pull. **Clear Data** clears the selected saved collection after confirmation. **Campaign Accounts → Delete campaigns** removes the selected campaigns' saved records and import history after confirmation. The dashboard retains source configuration for future pulls.

To grant these four actions to individual hosted Analysts, set `DASHBOARD_OPERATOR_EMAILS` to their comma-separated sign-in email addresses and redeploy. Leave the shared evaluation account off this list. Administrators need no additional variable. Analysts connecting directly through localhost retain their existing access. On Railway, use one running replica with persistent database storage so collection state survives redeployment and in-process collection locks apply across requests.
