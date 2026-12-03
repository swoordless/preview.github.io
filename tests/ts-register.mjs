import { registerHooks } from "node:module";

/**
 * Minimal resolver for the repository's extensionless relative imports.
 *
 * Next/TypeScript resolve `./password` to `password.ts`; Node's ESM loader does
 * not. Tests import the real source files with Node's built-in TypeScript
 * stripping, so this hook only adds the missing `.ts` suffix for relative
 * specifiers. Package imports and explicit file extensions are left alone.
 */
function withTsSuffix(target) {
  return /\.[cm]?[jt]sx?$/i.test(target) ? target : `${target}.ts`;
}

function projectTarget(specifier) {
  if (specifier.startsWith("@/")) {
    return withTsSuffix(
      new URL(`../src/${specifier.slice(2)}`, import.meta.url).href,
    );
  }
  return withTsSuffix(specifier);
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    // Next 16 ships `next/server` as a CJS file without an exports map.
    // Node's ESM resolver needs the explicit filename; Next's bundler does not.
    if (specifier === "next/server") {
      return nextResolve("next/server.js", context);
    }

    const parent = context.parentURL ?? "";
    const isProjectSource =
      parent.includes("/src/") &&
      !parent.includes("/node_modules/");
    const isTest = parent.includes("/tests/") && !parent.includes("/node_modules/");
    const isProjectSpecifier =
      specifier.startsWith(".") || specifier.startsWith("@/");

    return nextResolve(
      (isProjectSource || isTest) && isProjectSpecifier
        ? projectTarget(specifier)
        : specifier,
      context,
    );
  },
});
