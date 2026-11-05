# ESLint configurations

## Overview

Shared ESLint flat configurations for code, documents, styles, spelling, and
formatting.

## Scope

Use the combined recommendation or select individual configurations. File
patterns come from the internal [files feature](../files/README.md).

## Public API

Each export is an ESLint `Config[]` value, except `environments`, which contains
`browser: Config[]` and `node: Config[]`. Spread the arrays into your flat
configuration.

| Export         | Purpose                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `environments` | Browser or Node globals; applies without file restrictions.                                                                                                              |
| `html`         | HTML/HTM linting and CSS rules; disables HTML formatting rules that conflict with Prettier.                                                                              |
| `ignores`      | Ignores generated output, dependencies, changelogs, and selected tool metadata.                                                                                          |
| `javascript`   | JavaScript-family rules, dependency checks, import/export sorting, and unused-import removal.                                                                            |
| `json`         | JSON, JSONC, and JSON5 linting selected by extension.                                                                                                                    |
| `markdown`     | Recommended Markdown linting.                                                                                                                                            |
| `prettier`     | Prettier formatting with `proseWrap: "always"`.                                                                                                                          |
| `react`        | Recommended React linting with automatic version detection.                                                                                                              |
| `recommended`  | Combines ignores, JavaScript, TypeScript, Markdown, JSON, YAML, styles, HTML, test, spelling, and Prettier, in that order. Add React and environment globals separately. |
| `spelling`     | CSpell spelling checks using the project's dictionary configuration.                                                                                                     |
| `styles`       | Recommended CSS linting.                                                                                                                                                 |
| `test`         | Vitest rules for `*.test.*` and `*.spec.*` JavaScript-family files; allows assertions in helpers.                                                                        |
| `typescript`   | Type-checked TS/TSX linting with Janitor overrides; requires an appropriate TypeScript project.                                                                          |
| `yaml`         | Recommended YAML linting.                                                                                                                                                |

## Usage

In `eslint.config.mjs`:

```javascript
import { defineConfig } from "eslint/config";
import { environments, recommended, react } from "@zthun/janitor-eslint-config";

export default defineConfig([
  ...recommended,
  ...environments.browser,
  ...react,
]);
```
