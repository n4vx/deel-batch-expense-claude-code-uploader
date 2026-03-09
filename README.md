# Deel Expense Batch Submitter

Deel makes you submit expenses one by one. This tool lets you batch submit them all at once.

Uses [Claude Code](https://claude.ai/claude-code) to read your receipts and [Playwright](https://playwright.dev/) to automate the Deel UI.

## Quick start (one click)

1. Drop your PDF receipts into `expenses/batch1/`
2. Double-click **`submit.command`** (macOS) or run `./submit.command`
3. Claude Code reads your receipts, shows a summary table, and asks to submit
4. Confirm — done

On first run it installs dependencies and opens a browser for you to log into Deel once.

## Manual usage

If you prefer step by step:

```bash
# Setup
npm install
npx playwright install chromium

# 1. Drop receipts
#    Put PDFs in expenses/batch1/

# 2. Generate manifest (in Claude Code)
#    > Read the PDFs in expenses/batch1/ and create a manifest.json

# 3. Submit
node submit-expenses.mjs expenses/batch1
```

### First run

On the first run, a Chromium window opens and you'll need to **log into Deel**. Your session is saved in `.browser-data/` so you only need to do this once.

## How it works

1. Uploads each PDF to Deel's expense form
2. Waits for Deel's AI to analyze the receipt
3. Clicks "Apply suggestions" to auto-fill the form
4. Submits the expense
5. Retries up to 3 times if Deel's AI is slow

## Requirements

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) CLI (`claude`)
- Node.js

## Notes

- Works with any receipt PDFs — Grab, taxis, flights, whatever Deel accepts
- Deel's AI is flaky sometimes, the retry mechanism handles it
- The `CLAUDE.md` file gives Claude Code context about the project so future sessions work smoothly
