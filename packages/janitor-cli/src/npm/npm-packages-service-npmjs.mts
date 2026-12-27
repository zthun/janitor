import type { IZNpmPackage } from "./npm-package.mjs";
import type { IZNpmPackagesService } from "./npm-packages-service.mjs";

/**
 * Calls the npm registry to retrieve package documents.
 *
 * See https://github.com/npm/registry
 */
export class ZNpmPackagesServiceNpmjs implements IZNpmPackagesService {
  /**
   * Builds the registry URL for a package.
   *
   * @param name -
   *        The name of the package, including the @ scope when present.
   *
   * @returns
   *        The URL to query for the package document.
   */
  public url(name: string) {
    const id = encodeURIComponent(name);
    return `https://registry.npmjs.org/${id}`;
  }

  /** {@inheritDoc IZNpmPackagesService.get} */
  public async get(name: string): Promise<IZNpmPackage> {
    const url = this.url(name);
    const response = await fetch(url);

    if (!response.ok) {
      const msg = `Failed to query npm for ${name}: ${response.status} ${response.statusText}`;
      throw new Error(msg);
    }

    const pkg = await response.json();
    return pkg as IZNpmPackage;
  }
}
