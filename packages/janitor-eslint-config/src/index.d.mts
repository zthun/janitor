import type { Config } from "eslint/config";

/** ESLint configurations that add globals for specific runtimes. */
export const environments: {
  /** Defines browser globals such as `window` and `document`. */
  browser: Config[];
  /** Defines Node.js globals, including CommonJS globals such as `require`. */
  node: Config[];
};

/** Recommended lint rules for HTML and CSS, with HTML formatting overrides for Prettier. */
export const html: Config[];

/** Global ignore patterns for build output, dependencies, and generated files. */
export const ignores: Config[];

/** Lint rules for JavaScript-family files, including import checks and sorting. */
export const javascript: Config[];

/** Recommended lint rules for JSON, JSONC, and JSON5 files. */
export const json: Config[];

/** Recommended lint rules for Markdown files. */
export const markdown: Config[];

/** Prettier formatting enforced through ESLint, with Markdown prose wrapping. */
export const prettier: Config[];

/** Recommended React lint rules with automatic React version detection. */
export const react: Config[];

/**
 * The default mix of language, test, spelling, formatting, and ignore rules.
 *
 * Spread these configurations into an ESLint flat config. Add {@link react}
 * for React projects and the appropriate {@link environments} entry for runtime
 * globals.
 */
export const recommended: Config[];

/** Spelling checks using CSpell. */
export const spelling: Config[];

/** Recommended lint rules for CSS files. */
export const styles: Config[];

/** Vitest lint rules for JavaScript-family files with a `.test` or `.spec` suffix before the extension. */
export const test: Config[];

/** Type-aware lint rules for TypeScript files, including TSX, using the TypeScript project service. */
export const typescript: Config[];

/** Recommended lint rules for YAML files. */
export const yaml: Config[];
