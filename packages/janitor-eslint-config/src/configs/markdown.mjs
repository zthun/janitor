import md from "@eslint/markdown";
import { defineConfig } from "eslint/config";

/**
 * Adds Markdown linting to your project.
 */
export const markdown = defineConfig(...md.configs.recommended);
