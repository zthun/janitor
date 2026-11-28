# Project Presets

Choose one project preset to configure Vite and Vitest for your build target.
Each specialized preset includes the shared defaults from `project()`. Add
[extensions](../extensions/README.md) for other requirements.

## Exports

| Export                                      | Kind     | Description                                                                                             |
| ------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| [`project`](./project.mts)                  | Function | Applies shared SWC, TypeScript alias, build, and Vitest defaults.                                       |
| [`projectCli`](./project-cli.mts)           | Function | Uses the Node.js build settings for a command-line application.                                         |
| [`projectDom`](./project-dom.mts)           | Function | Configures browser tests with Happy DOM and the `vmThreads` pool.                                       |
| [`projectMonorepo`](./project-monorepo.mts) | Function | Discovers Vite and Vitest project configs one level below `packages/`.                                  |
| [`projectNestJs`](./project-nestjs.mts)     | Function | Uses the Node.js build settings for a NestJS application.                                               |
| [`projectNode`](./project-node.mts)         | Function | Builds an ES module from `src/main.mts` and keeps declared dependencies and Node.js built-ins external. |
| [`projectReact`](./project-react.mts)       | Function | Adds the React SWC plugin to the browser preset.                                                        |
