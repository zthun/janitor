import type { Plugin } from "vite";

/**
 * Network settings for the Vite development server.
 */
export interface ExtensionDevServerOptions {
  /**
   * The TCP port the development server listens on.
   *
   * @defaultValue 5173
   */
  port?: number;

  /**
   * The hostname or IP address the development server binds to.
   * The default listens on all IPv4 interfaces.
   *
   * @defaultValue `"0.0.0.0"`
   */
  host?: string;
}

/**
 * Configures the Vite development server for a fixed host and port.
 *
 * The server accepts requests for any hostname so you can use custom hostnames
 * during local development. Vite exits if the configured port is already in use.
 *
 * @param options -
 *        The host and port overrides. Omit either value to use the default
 *        described in {@link ExtensionDevServerOptions}.
 * @returns
 *        The plugins to add to the Vite configuration.
 */
export function extensionDevServer(
  options: ExtensionDevServerOptions = {},
): Plugin[] {
  const { port = 5173, host = "0.0.0.0" } = options;

  return [
    {
      name: "janitor:extension-dev-server",
      config: () => {
        return {
          server: {
            allowedHosts: true,
            strictPort: true,
            host,
            port,
          },
        };
      },
    },
  ];
}
