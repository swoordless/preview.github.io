/**
 * Removes server-side secrets from `.open-next/cloudflare/next-env.mjs`.
 *
 * `@opennextjs/cloudflare` generates that file from `.env*` at build time and
 * the worker imports it, so every value in `.env.local` — Stripe, PayPal,
 * MongoDB, AUTH_SECRET, Resend, Printify — ends up inside the uploaded bundle.
 * That is fine for `wrangler dev` on your own machine, but it means deploying
 * ships production credentials to Cloudflare instead of keeping them there as
 * Worker secrets.
 *
 * Run this before a public/preview deploy, then set the real values with
 * `wrangler secret put <NAME>` so they never enter the JavaScript bundle.
 * `npm run cf:build` regenerates the file, so this only ever affects the
 * artifact you are about to deploy.
 *
 * Usage: node scripts/strip-cf-secrets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const envPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  ".open-next",
  "cloudflare",
  "next-env.mjs",
);

if (!fs.existsSync(envPath)) {
  console.error(
    `[strip-cf-secrets] ${envPath} not found — run \`npm run cf:build\` first.`,
  );
  process.exit(1);
}

const source = fs.readFileSync(envPath, "utf8");
const DROP = /^(?!NEXT_PUBLIC_)[A-Z][A-Z0-9_]*$/;
const dropped = new Set();

const rewritten = source.replace(
  /(export const (\w+) = )(\{.*?\});/gs,
  (_match, prefix, _name, json) => {
    const values = JSON.parse(json);
    const kept = {};
    for (const [key, value] of Object.entries(values)) {
      if (DROP.test(key)) {
        dropped.add(key);
        continue;
      }
      kept[key] = value;
    }
    return `${prefix}${JSON.stringify(kept)};`;
  },
);

fs.writeFileSync(envPath, rewritten);
console.log(
  `[strip-cf-secrets] removed ${dropped.size} server-side keys from next-env.mjs: ` +
    [...dropped].sort().join(", "),
);
console.log(
  "[strip-cf-secrets] set them at deploy time with `wrangler secret put <NAME>`.",
);
