import { defineConfig, globalIgnores } from "eslint/config";

/**
 * Adds the standard global ignores for build output, dependencies, coverage,
 * changelogs, and generated tool metadata.
 */
export const ignores = defineConfig([
  globalIgnores([
    // Outputs
    "**/dist",
    "**/node_modules",
    "**/coverage",
    "**/CHANGELOG.md",

    // Generated
    "**/.yarn",
    "**/*.husky",
    "**/lerna.json",
    "**/cspell.json",
    "**/.agents",
  ]),
]);
