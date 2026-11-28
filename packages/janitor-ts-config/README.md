# Janitor TypeScript Config

Share compiler options across JavaScript and TypeScript projects that use
TypeScript. Start with `base.json` and layer on the preset for your runtime. The
base targets ES2022, uses NodeNext module resolution, and enables strict null
checks and strict checking for `bind`, `call`, and `apply`.

## Installation

Use TypeScript 5 or 6 with this package.

```sh
# npm
npm install --save-dev @zthun/janitor-ts-config 'typescript@>=5 <7'

# Yarn
yarn add --dev @zthun/janitor-ts-config 'typescript@>=5 <7'
```

## Available Presets

| Preset                           | Description                                                                                                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`base.json`](./base.json)       | Shared compiler options for all projects, including declaration output, source maps, and the automatic JSX runtime.                                         |
| [`browser.json`](./browser.json) | Adds the ESNext and DOM libraries. Layer it after the base.                                                                                                 |
| [`node.json`](./node.json)       | Selects the ESNext library without DOM types. Layer it after the base.                                                                                      |
| [`nest-js.json`](./nest-js.json) | Optional NestJS overlay for the Node preset. The base already enables legacy decorators and decorator metadata, and this overlay currently adds no options. |
| [`react.json`](./react.json)     | Optional React overlay for the browser preset. The base already enables the automatic JSX runtime, and this overlay currently adds no options.              |

## Usage Examples

### Library for Both Browser and Node.js

```json
{
  "$schema": "https://www.schemastore.org/tsconfig",
  "extends": ["@zthun/janitor-ts-config/base.json"]
}
```

### Browser

```json
{
  "$schema": "https://www.schemastore.org/tsconfig",
  "extends": [
    "@zthun/janitor-ts-config/base.json",
    "@zthun/janitor-ts-config/browser.json"
  ]
}
```

### React

```json
{
  "$schema": "https://www.schemastore.org/tsconfig",
  "extends": [
    "@zthun/janitor-ts-config/base.json",
    "@zthun/janitor-ts-config/browser.json",
    "@zthun/janitor-ts-config/react.json"
  ]
}
```

### Node.js

```json
{
  "$schema": "https://www.schemastore.org/tsconfig",
  "extends": [
    "@zthun/janitor-ts-config/base.json",
    "@zthun/janitor-ts-config/node.json"
  ]
}
```

Install `@types/node` if your project uses Node.js globals such as `process`.
TypeScript 5 loads visible `@types` packages by default. In TypeScript 6, add
`"types": ["node"]` under `compilerOptions` to load those globals. See the
[TypeScript release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html#types-now-defaults-to-).

### NestJS

```json
{
  "$schema": "https://www.schemastore.org/tsconfig",
  "extends": [
    "@zthun/janitor-ts-config/base.json",
    "@zthun/janitor-ts-config/node.json",
    "@zthun/janitor-ts-config/nest-js.json"
  ]
}
```
