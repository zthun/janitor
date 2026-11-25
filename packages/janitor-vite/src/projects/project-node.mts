import { resolve } from "node:path";

import type { Plugin } from "vite";

import { extensionExternalize } from "../extensions/extension-externalize.mjs";
import { resolveCwd } from "../helpful/resolve-cwd.mjs";
import { project } from "./project.mjs";

/**
 * Configures Vite to build a Node.js application.
 *
 * The build emits an ES module from `src/main.mts` using Node.js module
 * resolution conditions. It keeps Node.js built-ins and package dependencies
 * external through {@link extensionExternalize}.
 *
 * @returns
 *        The Vite plugins for a Node.js application.
 */
export function projectNode(): Plugin[] {
  return [
    ...project(),
    ...extensionExternalize(),
    {
      name: "janitor:project-node",
      config: (current) => {
        const cwd = resolveCwd(current);

        return {
          resolve: {
            conditions: ["module", "node", "development|production"],
            mainFields: ["module", "jsnext:main", "jsnext"],
          },
          build: {
            lib: {
              entry: {
                main: resolve(cwd, "./src/main.mts"),
              },
              formats: ["es"],
            },
          },
        };
      },
    },
  ];
}
