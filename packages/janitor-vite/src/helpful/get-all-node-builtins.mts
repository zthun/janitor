import { builtinModules as modules } from "node:module";

/**
 * Builds matchers for every Node.js built-in module.
 *
 * Each matcher accepts the module name with or without the `node:` prefix.
 *
 * @returns
 *        A regular expression for each built-in module.
 */
export function getAllNodeBuiltins(): RegExp[] {
  return modules.map((m) => new RegExp(`^(?:node:)?${m}$`));
}
