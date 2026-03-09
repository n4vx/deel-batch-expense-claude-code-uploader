# Deel Expense Batch Submitter

Deel makes you submit expenses one by one. This tool lets you batch submit them all at once.

Uses [Claude Code](https://claude.ai/claude-code) to read your receipts and [Playwright](https://playwright.dev/) to automate the Deel UI.

## Quick start

1. Install [Claude Code](https://docs.anthropic.com/en/docs/claude-code) if you don't have it
2. Clone this repo
3. Drop your PDF receipts into `expenses/batch1/`
4. Double-click **`submit.command`** (macOS) or run `./submit.command`
5. Claude reads your receipts, shows you a summary with totals, asks to confirm
6. Say yes — it submits everything to Deel

Everything else is handled automatically — Node.js, dependencies, browser setup. On first run a browser opens for you to log into Deel once, after that it remembers your session.

## How it works

1. Claude Code reads each PDF receipt and extracts the details
2. Shows you a table with dates, descriptions, amounts, and totals
3. On confirmation, Playwright opens Deel and submits each receipt
4. Deel's own AI parses the receipts, the tool clicks "Apply suggestions" and submits
5. Retries automatically if Deel's AI is slow (it often is)
6. Submitted files are moved to a `submitted/` subfolder

Everything runs locally on your machine. No server, no third party.

## Notes

- Works with any receipt PDFs — rideshare, taxis, flights, whatever Deel accepts
- macOS only for now (the `.command` launcher). The script itself works anywhere with Node.js
- The `CLAUDE.md` file gives Claude Code context about the project so future sessions work smoothly
