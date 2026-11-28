# ESLint Configurations

Use `recommended` for shared linting across code, documents, and styles, or
compose individual presets for the files you want to check. The
[File Patterns](../files/README.md) feature defines how the presets match files.

## Exports

Each preset is an ESLint `Config[]` that you can spread into your flat config.
The `environments` object provides separate arrays for browser and Node.js
globals and applies them across the config unless you scope them.

| Export                               | Kind     | Description                                                                                                               |
| ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| [`environments`](./environments.mjs) | Constant | Provides `browser` and `node` configurations for runtime globals.                                                         |
| [`html`](./html.mjs)                 | Constant | Lints HTML and CSS, with HTML formatting overrides for Prettier.                                                          |
| [`ignores`](./ignores.mjs)           | Constant | Ignores build output, dependencies, changelogs, and selected tool metadata.                                               |
| [`javascript`](./javascript.mjs)     | Constant | Lints JavaScript-family files, checks declared dependencies, sorts imports and exports, and flags unused imports.         |
| [`json`](./json.mjs)                 | Constant | Lints JSON, JSONC, and JSON5 according to the file extension.                                                             |
| [`markdown`](./markdown.mjs)         | Constant | Applies recommended Markdown rules.                                                                                       |
| [`prettier`](./prettier.mjs)         | Constant | Enforces Prettier formatting with `proseWrap: "always"`.                                                                  |
| [`react`](./react.mjs)               | Constant | Lints React projects with automatic React version detection.                                                              |
| [`recommended`](./recommended.mjs)   | Constant | Combines ignores, JavaScript, TypeScript, Markdown, JSON, YAML, styles, HTML, test, spelling, and Prettier in that order. |
| [`spelling`](./spelling.mjs)         | Constant | Checks spelling with CSpell and picks up the project's dictionary configuration when present.                             |
| [`styles`](./styles.mjs)             | Constant | Applies recommended CSS rules.                                                                                            |
| [`test`](./test.mjs)                 | Constant | Lints Vitest files with a `.test` or `.spec` suffix and allows assertions in helpers.                                     |
| [`typescript`](./typescript.mjs)     | Constant | Runs type-aware lint rules for TypeScript and TSX through the TypeScript project service.                                 |
| [`yaml`](./yaml.mjs)                 | Constant | Applies recommended YAML rules.                                                                                           |

## Usage

Add React rules and browser globals separately when using `recommended` in a
React project. Put the following in `eslint.config.mjs`.

```js
import { defineConfig } from "eslint/config";
import { environments, react, recommended } from "@zthun/janitor-eslint-config";

export default defineConfig([
  ...recommended,
  ...environments.browser,
  ...react,
]);
```
