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

  public distTags(distTags: Record<string, string>): this {
    this._pkg["dist-tags"] = distTags;
    return this;
  }

  public distTag(tag: string, version: string): this {
    return this.distTags({ ...this._pkg["dist-tags"], [tag]: version });
  }

  public versions(versions: Record<string, unknown>): this {
    this._pkg.versions = versions;
    return this;
  }

  public version(version: string): this {
    return this.versions({ ...this._pkg.versions, [version]: {} });
  }

  public build(): IZNpmPackage {
    const clone = cloneDeep(this._pkg);
    return omitBy(clone, isUndefined) as IZNpmPackage;
  }
}
