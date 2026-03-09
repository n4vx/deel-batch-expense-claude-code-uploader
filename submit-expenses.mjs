import { chromium } from "playwright";
import path from "path";
import fs from "fs";
import readline from "readline";

// --- Config ---
const USER_DATA_DIR = path.join(import.meta.dirname, ".browser-data");
const DEEL_CREATE_URL = "https://app.deel.com/adjustments/create";
const SGD_TO_GBP = 0.58;

// --- CLI ---
const batchDir = process.argv[2];
if (!batchDir || !fs.existsSync(batchDir)) {
  console.log("\nUsage: node submit-expenses.mjs <batch-folder>\n");
  console.log("  Each batch folder needs a manifest.json with receipt details.");
  console.log("  Example: node submit-expenses.mjs expenses/batch1\n");
  process.exit(1);
}

const manifestPath = path.join(batchDir, "manifest.json");
if (!fs.existsSync(manifestPath)) {
  console.log(`\n  No manifest.json found in ${batchDir}`);
  console.log("  Generate one by having Claude read your receipts first.\n");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
const SUBMITTED_DIR = path.join(batchDir, "submitted");

// Verify all files exist
for (const item of manifest) {
  const fp = path.join(batchDir, item.filename);
  if (!fs.existsSync(fp)) {
    console.log(`\n  ⚠ File not found: ${item.filename} (skipping)`);
    item._skip = true;
  }
}

const items = manifest.filter((i) => !i._skip);
if (items.length === 0) {
  console.log("\n  No receipt files to submit.\n");
  process.exit(0);
}

// --- Format date short ---
function shortDate(dateStr) {
  const d = new Date(dateStr);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

// --- Print Table ---
const colW = { num: 4, date: 8, route: 50, amount: 12 };

function printTable() {
  const hdr = [
    "#".padStart(colW.num),
    "Date".padEnd(colW.date),
    "Description".padEnd(colW.route),
    "Amount".padStart(colW.amount),
  ].join(" │ ");

  const sep = [
    "─".repeat(colW.num),
    "─".repeat(colW.date),
    "─".repeat(colW.route),
    "─".repeat(colW.amount),
  ].join("─┼─");

  console.log();
  console.log(`  ${hdr}`);
  console.log(`  ${sep}`);

  for (let i = 0; i < items.length; i++) {
    const r = items[i];
    const row = [
      String(i + 1).padStart(colW.num),
      shortDate(r.date).padEnd(colW.date),
      r.route.substring(0, colW.route).padEnd(colW.route),
      `${r.amount.toFixed(2)}`.padStart(colW.amount),
    ].join(" │ ");
    console.log(`  ${row}`);
  }

  console.log(`  ${sep}`);

  const totalSGD = items.reduce((s, r) => s + r.amount, 0);
  const totalGBP = totalSGD * SGD_TO_GBP;
  const currency = items[0]?.currency || "SGD";

  console.log();
  console.log(`  Total:  ${currency} ${totalSGD.toFixed(2)}`);
  console.log(`  Est:    GBP ${totalGBP.toFixed(2)}`);
  console.log();
}

// --- Prompt ---
function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

// --- Submit ---
async function submitAll() {
  fs.mkdirSync(SUBMITTED_DIR, { recursive: true });

  const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: false,
    viewport: { width: 1280, height: 900 },
    args: ["--disable-blink-features=AutomationControlled"],
  });

  const page = context.pages()[0] || (await context.newPage());

  // Dismiss cookie banner
  try {
    const btn = page.getByText("Allow all cookies");
    if (await btn.isVisible({ timeout: 2000 })) {
      await btn.click();
      await page.waitForTimeout(1000);
    }
  } catch {}

  let ok = 0;
  let fail = 0;

  for (let i = 0; i < items.length; i++) {
    const r = items[i];
    const filePath = path.join(batchDir, r.filename);
    const tag = `  [${i + 1}/${items.length}]`;

    process.stdout.write(`${tag} ${shortDate(r.date)} | ${r.route.substring(0, 40).padEnd(40)} | ${r.currency} ${r.amount.toFixed(2).padStart(7)} ... `);

    try {
      // Upload with retry — Deel AI sometimes doesn't trigger
      let suggestionsApplied = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        // Navigate
        await page.goto(DEEL_CREATE_URL, { waitUntil: "domcontentloaded", timeout: 30000 });
        await page.waitForSelector('input[type="file"]', { state: "attached", timeout: 15000 });
        await page.waitForTimeout(2000);

        // Upload
        await page.locator('input[type="file"]').setInputFiles(filePath);

        // Wait for preview
        try {
          await page.waitForSelector('text="Page"', { timeout: 10000 });
        } catch {}

        // Apply AI suggestions
        try {
          const applyBtn = page.getByText("Apply suggestions", { exact: true });
          await applyBtn.waitFor({ state: "visible", timeout: 35000 });
          await applyBtn.click();
          await page.waitForTimeout(3000);
          suggestionsApplied = true;
          break;
        } catch {
          if (attempt < 3) {
            process.stdout.write("retry... ");
          } else {
            throw new Error("AI suggestions not available after 3 attempts");
          }
        }
      }

      // Submit
      await page.locator('[data-qa="submit-button"]').click();

      // Wait for success
      await page.getByText("Item submitted").waitFor({ state: "visible", timeout: 20000 });

      // Close modal
      try {
        await page.getByText("Close", { exact: true }).click();
        await page.waitForTimeout(1000);
      } catch {}

      // Move file
      fs.renameSync(filePath, path.join(SUBMITTED_DIR, r.filename));
      ok++;
      console.log("✓");
    } catch (e) {
      fail++;
      console.log(`✗ (${e.message.substring(0, 50)})`);
      try {
        await page.screenshot({ path: path.join(SUBMITTED_DIR, `${path.parse(r.filename).name}-error.png`) });
      } catch {}
    }
  }

  console.log(`\n  Done: ${ok} submitted, ${fail} failed\n`);

  // Leave user on the expenses page to verify
  await page.goto("https://app.deel.com/expenses", { waitUntil: "domcontentloaded", timeout: 30000 });
  console.log("  Browser left open on expenses page for review.\n");
}

// --- Main ---
console.log(`\n  Batch: ${batchDir} (${items.length} receipts)`);
printTable();

const answer = await ask("  Submit this batch? (yes/no): ");
if (answer === "yes" || answer === "y") {
  console.log("\n  Starting submissions...\n");
  await submitAll();
} else {
  console.log("\n  Aborted.\n");
}
