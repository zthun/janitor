# File Patterns

Keeps extension groups and glob patterns consistent across the
[ESLint configurations](../configs/README.md). The `test` configuration matches
`*.test.<extension>` and `*.spec.<extension>` for JavaScript-family extensions
regardless of the containing directory.

## Exports

| Export                     | Kind     | Description                                                                                      |
| -------------------------- | -------- | ------------------------------------------------------------------------------------------------ |
| [`ExtJs`](./files.mjs)     | Constant | The JavaScript extensions `js`, `cjs`, and `mjs`.                                                |
| [`ExtTs`](./files.mjs)     | Constant | The TypeScript extensions `ts`, `mts`, and `cts`.                                                |
| [`ExtJsx`](./files.mjs)    | Constant | The JSX extensions `jsx`, `mjsx`, and `cjsx`.                                                    |
| [`ExtTsx`](./files.mjs)    | Constant | The TSX extensions `tsx`, `mtsx`, and `ctsx`.                                                    |
| [`ExtEs`](./files.mjs)     | Constant | A combination of all the JavaScript-family extensions.                                           |
| [`ExtCss`](./files.mjs)    | Constant | The CSS extension `css`.                                                                         |
| [`ExtHtml`](./files.mjs)   | Constant | The HTML extensions `html` and `htm`.                                                            |
| [`ExtMd`](./files.mjs)     | Constant | The Markdown extension `md`.                                                                     |
| [`ExtJson`](./files.mjs)   | Constant | The JSON extensions `json`, `jsonc`, and `json5`.                                                |
| [`ExtYaml`](./files.mjs)   | Constant | The YAML extensions `yml` and `yaml`.                                                            |
| [`files`](./files.mjs)     | Function | Builds a `**/*.<extension>` glob pattern for each extension provided.                            |
| [`filesTest`](./files.mjs) | Function | Builds `**/*.test.<extension>` and `**/*.spec.<extension>` patterns for each extension provided. |
