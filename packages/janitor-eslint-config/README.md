# Janitor ESLint Config

Use these ESLint flat config presets to share lint, spelling, and formatting
rules across JavaScript and TypeScript projects. The recommended preset also
covers CSS, HTML, Markdown, JSON, YAML, and Vitest files.

## Installation

Install the package as a development dependency in your project.

```sh
# npm
npm install --save-dev @zthun/janitor-eslint-config eslint@^10 prettier@^3 typescript@^6

# Yarn
yarn add --dev @zthun/janitor-eslint-config eslint@^10 prettier@^3 typescript@^6
```

ESLint 10 is required. The recommended preset uses Prettier for formatting. For
TypeScript linting, use TypeScript 5 or 6 and a `tsconfig.json` that includes
the files you lint. The React preset supports React 18 and 19.

## Usage

Put this example in `eslint.config.mjs` for a Node.js project. Import the
presets by package name, which resolves to the published `src/index.mjs` entry
point.

```js
import { environments, recommended } from "@zthun/janitor-eslint-config";

export default [...recommended, ...environments.node];
```

Run ESLint from your project's root.

```sh
# npm
npx eslint .

# Yarn
yarn eslint .
```

## Features

| Feature                                          | Description                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| [ESLint configurations](./src/configs/README.md) | Lists the recommended and individual presets with a React example. |
| [File patterns](./src/files/README.md)           | Describes how configurations match source and test files.          |
