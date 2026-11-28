# Janitor

Janitor keeps linting, TypeScript settings, and Vite build and test conventions
consistent across projects. Use the shared presets to get the same defaults
without maintaining a separate copy of each configuration.

## Packages

| Package                                                                      | Description                                                                       |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`@zthun/janitor-eslint-config`](./packages/janitor-eslint-config/README.md) | ESLint flat config presets for code, documents, styles, spelling, and formatting. |
| [`@zthun/janitor-ts-config`](./packages/janitor-ts-config/README.md)         | Composable TypeScript compiler presets for browser and Node.js projects.          |
| [`@zthun/janitor-vite`](./packages/janitor-vite/README.md)                   | Vite and Vitest project presets with extensions for common build and test tasks.  |

## Janitor Lint

The standalone `janitor-lint` package has been retired. Use the shared ESLint
configuration for JavaScript, TypeScript, CSS, Markdown, HTML, JSON, and YAML.

## License

Licensed under the [MIT License](./LICENSE.md).
