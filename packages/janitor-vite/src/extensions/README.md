# Extensions

Add extensions alongside a [project preset](../projects/README.md) to configure
library output, bundle externals, the development server, or test scheduling.

## Exports

| Export                                                    | Kind      | Description                                                                                                         |
| --------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| [`extensionDevServer`](./extension-dev-server.mts)        | Function  | Configures the development server to use a fixed host and port and fail if the port is occupied.                    |
| [`ExtensionDevServerOptions`](./extension-dev-server.mts) | Interface | Overrides the listening host and port, which default to `0.0.0.0` and `5173`.                                       |
| [`extensionExternalize`](./extension-externalize.mts)     | Function  | Keeps Node.js built-ins and declared package dependencies out of the bundle.                                        |
| [`ExternalizeOptions`](./extension-externalize.mts)       | Interface | Selects a manifest or uses `false` to externalize only Node.js built-ins.                                           |
| [`extensionLibrary`](./extension-library.mts)             | Function  | Builds CommonJS and ES modules from `src/index.mts` with declarations, source maps, and dependency externalization. |
| [`extensionTestSerially`](./extension-test-serially.mts)  | Function  | Runs Vitest test files serially, limits concurrent tests to one, and keeps file isolation enabled.                  |

`extensionExternalize()` reads `package.json` from the Vite root by default,
falling back to the current working directory when no root is configured. If the
manifest cannot be read or parsed, only Node.js built-ins stay external.
`extensionLibrary()` and `projectNode()` already include this behavior.

`extensionDevServer()` binds to all IPv4 interfaces by default and accepts
requests for any hostname. Set `host: "127.0.0.1"` for loopback-only access.
