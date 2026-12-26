/**
 * The document the npm registry returns for a package.
 *
 * https://github.com/npm/registry/blob/main/docs/responses/package.json
 */
export interface IZNpmPackage {
  /**
   * The dist-tags of the package, such as `latest` pointing at the version
   * that should be installed by default.
   */
  "dist-tags": Record<string, string>;

  /**
   * The timestamp each version of the package was published.
   */
  time: Record<string, string>;

  /**
   * The metadata for each version of the package, keyed by version.
   */
  versions: Record<string, unknown>;
}
