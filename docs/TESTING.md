# Verification checklist

## Automated verification

Run `npm test`. All seven finance unit tests passed in the initial development environment. The supplied browser smoke script requires Playwright and Chromium, and could not be executed in that environment because the Chromium executable was missing.

## Manual browser verification

1. Start the local server with `npm start` and open the application.
2. Check that a new browser profile opens an empty ledger. Load fictional demo data and verify the monthly summary, spending breakdown and chart.
3. Add an expense and an income, select a date, edit each, and reload. Check that records and totals persist.
4. Use the search, type and all-dates filters. Delete a record and check totals.
5. Create and edit a category budget; record spending above its limit and verify the over-budget label. Delete the budget without deleting transactions.
6. Export JSON. Clear the workspace and select a different currency. Restore the backup and verify that currency, transactions and budgets return.
7. Import malformed JSON and confirm it does not replace existing records. Export CSV and check the selected records.
8. Toggle light and dark themes. At mobile and desktop widths, use the navigation, forms and keyboard; check there is no clipped content or horizontal scrolling.
9. Open the application in a second browser profile; confirm it has separate local data.
10. After deploying to GitHub Pages, repeat basic loading, add/edit, refresh and backup/restore on HTTPS.
