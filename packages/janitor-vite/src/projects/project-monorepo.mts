import "vitest/config";

import type { Plugin } from "vite";

import { resolveCwd } from "../helpful/resolve-cwd.mjs";
import { project } from "./project.mjs";

/**
 * Configures Vitest to discover projects in a monorepo.
 *
 * Add this preset to the root Vite or Vitest configuration. Vitest finds
 * `vite.config` and `vitest.config` files one level below `packages/`.
 *
 * @returns
 *        The plugins for the monorepo root configuration.
 */
export function projectMonorepo(): Plugin[] {
  return [
    ...project(),
    {
      name: "janitor:project-monorepo",
      config: (current) => {
        const cwd = resolveCwd(current);

        return {
          test: {
            projects: [
              `${cwd}/packages/*/{vite,vitest}.config.{js,cjs,mjs,ts,mts}`,
            ],
          },
        };
      },
    },
  ];
}
