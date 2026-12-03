/**
 * Read-only check for secrets baked into deployable build artifacts.
 *
 * Reads `.env.local` only to know which values are sensitive, then scans build
 * output directories for those values. It prints file paths and variable
 * names only — never a secret value — so it is safe to run in CI logs.
 *
 * Exit code 0: no secret values found in build artifacts.
 * Exit code 1: at least one secret value is embedded (fix before deploying).
 * Exit code 2: no .env.local found, so nothing could be checked.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
const scanDirs = [".open-next", ".wrangler", ".next", ".vercel"];
const scanExtensions = new Set([
  ".js", ".mjs", ".cjs", ".ts", ".json", ".map", ".html", ".txt", ".toml", ".yaml", ".yml",
]);
const SENSITIVE = /(SECRET|TOKEN|PASSWORD|CREDENTIAL|PRIVATE|API_KEY|MONGODB_URI|DATABASE_URL)/i;

if (!fs.existsSync(envPath)) {
  console.error("[check-bundle-secrets] .env.local not found — nothing to check.");
  process.exit(2);
}

/** @type {Array<{ name: string, value: string }>} */
const secrets = [];
for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
  if (!match) continue;
  const [, name, rawValue] = match;
  if (name.startsWith("NEXT_PUBLIC_")) continue;
  if (!SENSITIVE.test(name)) continue;
  const value = rawValue.replace(/^["']|["']$/g, "").trim();
  if (value.length < 8) continue;
  secrets.push({ name, value });
}

/** @type {string[]} */
const files = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "cache") continue;
      walk(full);
    } else if (scanExtensions.has(path.extname(entry.name).toLowerCase())) {
      files.push(full);
    }
  }
}
for (const dir of scanDirs) walk(path.join(root, dir));

/** @type {Array<{ file: string, name: string }>} */
const findings = [];
for (const file of files) {
  let contents;
  try {
    contents = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }
  for (const secret of secrets) {
    if (contents.includes(secret.value)) {
      findings.push({ file: path.relative(root, file), name: secret.name });
    }
  }
}

if (findings.length === 0) {
  console.log(
    `[check-bundle-secrets] clean — no configured secret values found in ${files.length} build files.`,
  );
  process.exit(0);
}

console.error("[check-bundle-secrets] secret values embedded in build artifacts:");
for (const finding of findings) {
  console.error(`  ${finding.file} -> ${finding.name}`);
}
console.error("Rotate the listed credentials and remove build-time env inlining before deploying.");
process.exit(1);
