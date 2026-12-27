import { cloneDeep, isUndefined, omitBy } from "lodash-es";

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
   * The metadata for each version of the package, keyed by version.
   */
  versions: Record<string, unknown>;
}

/**
 * Builds models of npm package documents.
 */
export class ZNpmPackageBuilder {
  private _pkg: IZNpmPackage = { "dist-tags": {}, versions: {} };

  /**
   * Sets the dist-tags of the package.
   *
   * @param distTags -
   *        The dist-tags of the package, keyed by tag name.
   *
   * @returns
   *        This builder for chaining.
   */
  public distTags(distTags: Record<string, string>): this {
    this._pkg["dist-tags"] = distTags;
    return this;
  }

  /**
   * Sets a single dist-tag of the package.
   *
   * @param tag -
   *        The name of the dist-tag, such as `latest`.
   * @param version -
   *        The version the dist-tag points at.
   *
   * @returns
   *        This builder for chaining.
   */
  public distTag(tag: string, version: string): this {
    return this.distTags({ ...this._pkg["dist-tags"], [tag]: version });
  }

  /**
   * Sets the metadata for each version of the package.
   *
   * @param versions -
   *        The metadata for each version, keyed by version.
   *
   * @returns
   *        This builder for chaining.
   */
  public versions(versions: Record<string, unknown>): this {
    this._pkg.versions = versions;
    return this;
  }

  /**
   * Adds a version to the package.
   *
   * @param version -
   *        The version to add.
   *
   * @returns
   *        This builder for chaining.
   */
  public version(version: string): this {
    return this.versions({ ...this._pkg.versions, [version]: {} });
  }

  /**
   * Builds the package document model.
   *
   * @returns
   *        A new package document with the configured values.
   */
  public build(): IZNpmPackage {
    const clone = cloneDeep(this._pkg);
    return omitBy(clone, isUndefined) as IZNpmPackage;
  }
}
