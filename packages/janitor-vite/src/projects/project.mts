import swc from "unplugin-swc";
import type { Plugin } from "vite";

/**
 * Configures the shared Vite build and Vitest defaults.
 *
 * This preset enables SWC with the automatic JSX runtime and resolves
 * TypeScript path aliases. Vitest globals are enabled with a 20-second
 * test timeout and a limit of 10 concurrent tests. Builds are minified and
 * source maps are disabled by default.
 *
 * Each specialized project preset includes these defaults. Choose one project
 * preset per Vite configuration, then add any extensions it needs.
 *
 * @returns
 *        The Vite plugins used by all Janitor project presets.
 */
export function project(): Plugin[] {
  return [
    swc.vite({
      jsc: {
        transform: {
          react: {
            runtime: "automatic",
          },
        },
      },
    }),
    {
      name: "janitor:project",
      config: () => {
        return {
          oxc: false,
          resolve: {
            tsconfigPaths: true,
          },
          build: {
            chunkSizeWarningLimit: 8000,
            minify: true,
            sourcemap: false,
            rolldownOptions: {
              checks: {
                pluginTimings: false,
              },
            },
          },
          test: {
            globals: true,
            testTimeout: 20000,
            maxConcurrency: 10,
          },
        };
      },
    },
  ];
}
