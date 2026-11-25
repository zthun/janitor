import type { Plugin } from "vite";

import { projectNode } from "./project-node.mjs";

/**
 * Configures a Node.js command-line application.
 *
 * Uses the same build settings as {@link projectNode}, including
 * `src/main.mts` as the entry point.
 *
 * @returns
 *        The Vite plugins for a Node.js command-line application.
 */
export function projectCli(): Plugin[] {
  return [
    ...projectNode(),
    {
      name: "janitor:project-cli",
    },
  ];
}
