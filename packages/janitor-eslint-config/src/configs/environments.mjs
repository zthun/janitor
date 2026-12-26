import { defineConfig } from "eslint/config";
import globals from "globals";

function environment(environment) {
  return defineConfig({
    languageOptions: {
      globals: {
        ...environment,
      },
    },
  });
}

/**
 * Configurations for different environments.
 */
export const environments = {
  /**
   * Adds support for browser globals.
   */
  browser: [...environment(globals.browser)],
  /**
   * Adds support for Node.js globals and Node.js built-in APIs.
   */
  node: [...environment(globals.node), ...environment(globals.nodeBuiltin)],
};
