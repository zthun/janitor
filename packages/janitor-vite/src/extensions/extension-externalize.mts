import type { PathLike } from "node:fs";
import { resolve } from "node:path";

import type { Plugin, UserConfig } from "vite";

import { getAllNodeBuiltins } from "../helpful/get-all-node-builtins.mjs";
import { getAllPackageDependencies } from "../helpful/get-all-package-dependencies.mjs";
import { resolveCwd } from "../helpful/resolve-cwd.mjs";

/**
 * Controls which package dependencies Vite excludes from its bundle.
 */
export interface ExternalizeOptions {
  /**
   * The path to a `package.json` whose dependencies should stay external.
   * Use `false` to externalize only Node.js built-in modules.
   *
   * Defaults to the `package.json` in the configured Vite root or, when
   * no root is configured, the current working directory. A relative override
   * is resolved from the current working directory.
   */
  packageJson?: PathLike | false;
}

/**
 * Keeps Node.js built-ins and declared package dependencies out of a Vite bundle.
 *
 * Matches imports of dependencies, development dependencies, optional
 * dependencies, and peer dependencies, including their subpaths. If the
 * manifest cannot be read or parsed, only Node.js built-ins are externalized.
 *
 * The `extensionLibrary()` and `projectNode()` presets already include this
 * extension with its default settings.
 *
 * @param options -
 *        Overrides for selecting a manifest or using only built-ins.
 * @returns
 *        The Vite plugins that configure dependency externalization.
 */
export const extensionExternalize = (
  options: ExternalizeOptions = {},
): Plugin[] => {
  return [
    {
      name: "janitor:extension-externalize",
      config: (current) => {
        const cwd = resolveCwd(current);
        const fallback = resolve(cwd, "package.json");
        const { packageJson = fallback } = options;
        const externalDeps = new Set<RegExp>(getAllNodeBuiltins());

        if (packageJson !== false) {
          getAllPackageDependencies(packageJson).forEach((p) =>
            externalDeps.add(p),
          );
        }

        const depMatchers = Array.from(externalDeps);

        return {
          build: {
            rolldownOptions: {
              external: (source) => {
                return depMatchers.some((depMatcher) =>
                  depMatcher.test(source),
                );
              },
            },
          },
        } satisfies UserConfig;
      },
    },
  ];
};
