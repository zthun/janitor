import type { UserConfig } from "vite";

import { extensionLibrary, projectNode } from "./src/index.mjs";

export default function config(): UserConfig {
  return {
    plugins: [projectNode(), extensionLibrary()],
  };
}
