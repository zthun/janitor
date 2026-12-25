import { projectCli } from "@zthun/janitor-vite";
import type { UserConfig } from "vite";

export default function config(): UserConfig {
  return {
    plugins: [projectCli()],
  };
}
