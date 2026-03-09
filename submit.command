#!/bin/bash
cd "$(dirname "$0")"

# Install Node.js if missing
if ! command -v node &>/dev/null; then
  echo ""
  echo "  Node.js not found. Installing via Homebrew..."
  if ! command -v brew &>/dev/null; then
    echo "  Installing Homebrew first..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  fi
  brew install node
fi

# Install deps if needed
if [ ! -d "node_modules" ]; then
  echo "  Installing dependencies..."
  npm install
  npx playwright install chromium
fi

# Find first batch folder with unprocessed PDFs
BATCH=""
for dir in expenses/batch*/; do
  [ ! -d "$dir" ] && continue
  pdfs=$(find "$dir" -maxdepth 1 -name "*.pdf" 2>/dev/null | head -1)
  if [ -n "$pdfs" ]; then
    BATCH="$dir"
    break
  fi
done

if [ -z "$BATCH" ]; then
  echo ""
  echo "  No batches with unsubmitted PDFs found."
  echo "  Drop your receipt PDFs into expenses/batch1/ and try again."
  echo ""
  read -p "  Press Enter to close..."
  exit 0
fi

BATCH="${BATCH%/}"
COUNT=$(find "$BATCH" -maxdepth 1 -name "*.pdf" | wc -l | tr -d ' ')

echo ""
echo "  Found $COUNT receipt(s) in $BATCH"
echo "  Launching Claude Code..."
echo ""

claude --allowedTools "Read,Write,Edit,Bash" "Read all the PDFs in $BATCH/, create a manifest.json for them, then show me a summary table with dates, descriptions, amounts, and total. Ask if I want to submit to Deel. If yes, run: echo yes | node submit-expenses.mjs $BATCH"
