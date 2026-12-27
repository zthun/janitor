import { type PathLike, readFileSync } from "node:fs";

/**
 * Collects the dependencies declared in a `package.json` as matchers.
 *
 * Matches dependencies, development dependencies, optional dependencies, and
 * peer dependencies, including their subpaths. When the manifest cannot be
 * read or parsed, the result is empty.
 *
 * @param pkg -
 *        The path to the `package.json` to read.
 *
 * @returns
 *        A regular expression for each declared dependency, or an empty list
 *        when the manifest cannot be read or parsed.
 */
export function getAllPackageDependencies(pkg: PathLike): RegExp[] {
  try {
    const externals = new Set<RegExp>();

    const contents = readFileSync(pkg).toString();
    const {
      dependencies = [],
      devDependencies = [],
      optionalDependencies = [],
      peerDependencies = [],
    } = JSON.parse(contents) as Record<string, Record<string, string>>;

    const push = externals.add.bind(externals);

    Object.keys(dependencies)
      .concat(Object.keys(devDependencies))
      .concat(Object.keys(optionalDependencies))
      .concat(Object.keys(peerDependencies))
      .map((dep) => new RegExp(`^${dep}(?:/.+)?$`))
      .forEach(push);

    return Array.from(externals);
  } catch {
    return [];
  }
}
