import react from "@vitejs/plugin-react-swc";
import type { Plugin } from "vite";

import { projectDom } from "./project-dom.mjs";

/**
 * Configures a React project with SWC and the browser test environment from
 * {@link projectDom}.
 *
 * Pair this preset with {@link extensionDevServer} to configure the development
 * server host and port.
 *
 * @returns
 *        The Vite plugins for a React project.
 */
export function projectReact(): Plugin[] {
  return [
    ...projectDom(),
    ...react(),
    {
      name: "janitor:project-react",
      config: () => {
        return {
          oxc: false,
        };
      },
    },
  ];
}
