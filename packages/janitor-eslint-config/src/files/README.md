# File patterns

## Overview

Keep ESLint configurations consistent about source extensions and test naming.

## Scope

Supply extension groups and glob patterns to the
[configurations](../configs/README.md) for JavaScript, TypeScript, JSX/TSX,
styles, markup, and structured data.

## Public API

None. These patterns are internal.

## Usage

Use configurations from `@zthun/janitor-eslint-config`; see
[configuration usage](../configs/README.md#usage). The `test` configuration
matches `*.test.<extension>` and `*.spec.<extension>` for JavaScript-family
extensions. A `test` directory alone does not make a file match.
