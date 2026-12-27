import type { UserConfig } from "vite";

/**
 * Resolves the working directory for a Vite configuration.
 *
 * @param current -
 *        The current Vite configuration, or `undefined` when no configuration
 *        exists yet.
 *
 * @returns
 *        The configured Vite root, or the current working directory when no
 *        root is configured.
 */
export function resolveCwd(current?: UserConfig): string {
  return current?.root || process.cwd();
}
