import "vitest/config";

import type { Plugin } from "vite";

import { project } from "./project.mjs";

/**
 * Configures a browser project with a simulated DOM for tests.
 *
 * The default Vitest configuration uses Happy DOM with the `vmThreads` pool.
 * Use this preset for browser projects such as those built with web components.
 * The `projectReact()` preset includes these test settings.
 *
 * @returns
 *        The Vite plugins for a browser project.
 */
export function projectDom(): Plugin[] {
  return [
    ...project(),
    {
      name: "janitor:project-dom",
      config: () => {
        return {
          test: {
            environment: "happy-dom",
            pool: "vmThreads",
            environmentOptions: {
              happyDOM: {
                settings: {
                  // This is to shut up happy-dom yelling about not being able
                  // to download some injected css files.
                  handleDisabledFileLoadingAsSuccess: true,
                },
              },
            },
          },
        };
      },
    },
  ];
}
