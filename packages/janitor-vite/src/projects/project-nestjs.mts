import type { Plugin } from "vite";

import { projectNode } from "./project-node.mjs";

/**
 * Configures the build for a NestJS application.
 *
 * Uses the same build settings as {@link projectNode}, including
 * `src/main.mts` as the entry point.
 *
 * @returns
 *        The Vite plugins for a NestJS application.
 */
export function projectNestJs(): Plugin[] {
  return [
    ...projectNode(),
    {
      name: "janitor:project-nestjs",
    },
  ];
}
