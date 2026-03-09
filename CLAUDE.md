# Deel Expense Batch Submitter

Automates submitting expense receipts to Deel in batches via Playwright browser automation.

## Workflow

1. User drops PDF receipts into a new batch folder: `expenses/batch<N>/`
2. Claude reads the PDFs visually (no libraries needed) and creates `manifest.json`
3. User runs: `node submit-expenses.mjs expenses/batch<N>`
4. Script shows a summary table with dates, descriptions, amounts, and totals (SGD + estimated GBP)
5. User confirms with "yes" → automation submits each receipt to Deel
6. Submitted files are moved to `expenses/batch<N>/submitted/`
7. Browser stays open on expenses page for manual verification

## manifest.json format

```json
[
  {
    "filename": "receipt.pdf",
    "date": "23 February 2026",
    "route": "Origin → Destination",
    "amount": 13.29,
    "currency": "SGD"
  }
]
```

- `route` is a short description (used in the summary table column labeled "Description")
- `amount` is the numeric total from the receipt
- `currency` is typically SGD

## Key files

- `submit-expenses.mjs` — Main automation script
- `.browser-data/` — Persistent Playwright browser profile (keeps Deel login session)
- `expenses/batch<N>/manifest.json` — Receipt metadata per batch
- `expenses/batch<N>/submitted/` — Receipts moved here after successful submission

## Deel UI details

- Create URL: `https://app.deel.com/adjustments/create`
- Upload: `input[type="file"]` (state: attached)
- After upload, Deel AI analyzes the receipt → click "Apply suggestions" button
- Submit: `[data-qa="submit-button"]`
- Success: "Item submitted" modal appears
- Deel AI is flaky — script retries up to 3 times (refresh + re-upload)

## Notes

- Don't ask for permissions to run commands or make folders — just ask for high-level decisions
- User prefers concise output, no over-engineering
- SGD_TO_GBP rate is hardcoded at 0.58 (update if needed)
- When reading receipts, Claude reads PDFs directly — no pdf-parse libraries
