# Janitor Vite

Configure Vite builds and Vitest with shared project presets and extensions.
Choose a preset for your build target, then add extensions for library output,
development server settings, or test scheduling.

## Installation

Use Node.js 24 or later, Vite 8, and Vitest 4 or 5. Browser and React presets
use Happy DOM for tests and support Happy DOM 20 and 21.

```sh
# npm
npm install --save-dev @zthun/janitor-vite vite@^8 'vitest@>=4 <6'

# Yarn
yarn add --dev @zthun/janitor-vite vite@^8 'vitest@>=4 <6'
```

## Features

| Feature                                     | Description                                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Project presets](./src/projects/README.md) | Shared defaults and presets for browser, React, Node.js, CLI, NestJS, and monorepo projects. |
| [Extensions](./src/extensions/README.md)    | Library output, dependency externalization, development server settings, and serial tests.   |

## Usage Examples

### Library for Both Browser and Node.js

Place the public exports in `src/index.mts` and add this configuration to
`vite.config.mts`. Run `vite build` through your package manager or build
script.

```ts
import { extensionLibrary, project } from "@zthun/janitor-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [project(), extensionLibrary()],
});
```

### React Library

```ts
import { extensionLibrary, projectReact } from "@zthun/janitor-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [projectReact(), extensionLibrary()],
});
```

### Node.js CLI

Put the CLI entry point in `src/main.mts`. The CLI preset keeps Node.js
built-ins and declared package dependencies external.

```ts
import { projectCli } from "@zthun/janitor-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [projectCli()],
});
```

### React Application

```ts
import { extensionDevServer, projectReact } from "@zthun/janitor-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [projectReact(), extensionDevServer({ host: "127.0.0.1" })],
});
```

### Monorepo Tests

Use this configuration in `vitest.config.mts` at the repository root to discover
Vite and Vitest configurations in the directories under `packages/`.

```ts
import { projectMonorepo } from "@zthun/janitor-vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [projectMonorepo()],
});
```
