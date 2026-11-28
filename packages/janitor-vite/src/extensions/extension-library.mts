import { resolve } from "node:path";

import { castArray } from "lodash-es";
import dts from "unplugin-dts/vite";
import type { Plugin } from "vite";

import { resolveCwd } from "../helpful/resolve-cwd.mjs";
import { extensionExternalize } from "./extension-externalize.mjs";

/**
 * Configures Vite to build a shared library from `src/index.mts`.
 *
 * Use `src/index.mts` as the public entry point and re-export the APIs
 * consumers should be able to import. The extension replaces any library
 * entry points and output formats already set in the Vite configuration.
 *
 * The build emits CommonJS and ES modules with source maps and disables minification.
 * Declaration generation uses source files under `src`, skips test and spec
 * files, and clears TypeScript path mappings for the declaration build.
 * Node.js built-ins and dependencies declared in `package.json` stay external.
 *
 * @returns
 *        The Vite plugins for library output, declaration generation, and
 *        dependency externalization.
 *
 * @example
 *
 * ```ts
 * import { extensionLibrary, project } from "@zthun/janitor-vite";
 * import { defineConfig } from "vite";
 *
 * export default defineConfig({ plugins: [project(), extensionLibrary()] });
 * ```
 */
export function extensionLibrary(): Plugin[] {
  return [
    ...extensionExternalize(),
    ...castArray(
      dts({
        compilerOptions: {
          // Always turn off paths when building for production.  You want to make
          // sure that your build is building in the correct order and that your
          // actual paths are correct.
          paths: {},
        },
        // We only want to include output source files, not any config files outside
        // of our source code directory.
        include: ["src/**/*.{js,mjs,cjs,ts,mts,jsx,tsx}"],
        // Make sure to exclude spec and test files as well, these don't need to
        // be included (and shouldn't be).
        exclude: ["**/*.{spec,test}.{js,mjs,cjs,ts,mts,jsx,tsx}"],
      }),
    ),
    {
      name: "janitor:extension-library",
      config: (current) => {
        const cwd = resolveCwd(current);

        // The library extension fully controls the lib, so if we have additional
        // formats or entry points, those have to go away.
        delete current?.build?.lib;

        return {
          build: {
            minify: false,
            sourcemap: true,
            lib: {
              entry: {
                index: resolve(cwd, "./src/index.mts"),
              },
              formats: ["cjs", "es"],
            },
          },
        };
      },
    },
  ];
}
