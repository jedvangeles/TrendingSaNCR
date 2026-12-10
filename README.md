# TrendingSaNCR
cross-platform social analytics dashboard

### Reports and CSV staging

Sign in as an Analyst or Administrator. Under **Reports & Insights**, choose the campaign, platform and reporting window, enter a title, select sections and generate the report. Open a saved report from history to read or download its UTF-8 text file. Each saved report uses the records and review decisions available at generation time. Report history is shared by authorized staff.

Use **Import CSV** to validate one file or a batch. Confirm the batch in the upload dialog, or close it and open **Settings → Import history → CSV Staging Review** to review, save or discard individual files. Pending previews belong to the signed-in account, expire after 15 minutes and are cleared on server restart. Each account can hold up to 20 previews. Saved imports appear in Shared Import History.

Both features run through the Node server on the same origin. Locally, run Node 24, `npm ci`, then `npm start`. On Railway, keep the existing start command, database settings, and volume. For SQLite, `DB_FILE` must point inside the mounted volume for saved reports to survive redeployment. A single Node instance holds pending previews. Neither feature needs a Bright Data key.
