import type { UserConfig } from "vite";

import { projectCli } from "../janitor-vite/src/index.mjs";

export default function config(): UserConfig {
  return {
    plugins: [projectCli()],
  };
}
