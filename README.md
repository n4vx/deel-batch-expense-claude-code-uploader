# Deel Expense Batch Submitter

Deel makes you submit expenses one by one. This tool lets you batch submit them all at once.

Uses [Claude Code](https://claude.ai/claude-code) to read your receipts and [Playwright](https://playwright.dev/) to automate the Deel UI.

## Setup

```bash
npm install
npx playwright install chromium
```

## Usage

### 1. Drop your receipts

Put your PDF receipts in a batch folder:

```
expenses/batch1/
  receipt1.pdf
  receipt2.pdf
  ...
```

### 2. Generate the manifest

Open Claude Code in this folder and ask it to read your receipts:

```
> Read the PDFs in expenses/batch1/ and create a manifest.json
```

Claude reads each PDF and generates `expenses/batch1/manifest.json`:

```json
[
  {
    "filename": "receipt1.pdf",
    "date": "23 February 2026",
    "route": "Origin → Destination",
    "amount": 13.29,
    "currency": "SGD"
  }
]
```

### 3. Submit the batch

```bash
node submit-expenses.mjs expenses/batch1
```

The script will:
- Show a summary table with all receipts and totals
- Ask you to confirm before submitting
- Open a browser and submit each receipt to Deel
- Move submitted files to `expenses/batch1/submitted/`
- Leave the browser open so you can verify on Deel

### First run

On the first run, a Chromium window opens and you'll need to **log into Deel**. Your session is saved in `.browser-data/` so you only need to do this once.

## How it works

1. Uploads each PDF to Deel's expense form
2. Waits for Deel's AI to analyze the receipt
3. Clicks "Apply suggestions" to auto-fill the form
4. Submits the expense
5. Retries up to 3 times if Deel's AI is slow

## Notes

- Works with any receipt PDFs — Grab, taxis, flights, whatever Deel accepts
- Deel's AI is flaky sometimes, the retry mechanism handles it
- The `CLAUDE.md` file gives Claude Code context about the project so future sessions work smoothly
