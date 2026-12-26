import { defineConfig } from "eslint/config";
import { configs } from "eslint-plugin-yml";

/**
 * Adds support for linting YAML files.
 */
export const yaml = defineConfig([configs.recommended]);
