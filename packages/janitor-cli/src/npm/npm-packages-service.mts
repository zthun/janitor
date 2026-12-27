import type { IZNpmPackage } from "./npm-package.mjs";

/**
 * A service that retrieves package documents from an npm registry.
 */
export interface IZNpmPackagesService {
  /**
   * Gets the package document for a package.
   *
   * @param name -
   *        The name of the package to get, including the @ scope when present.
   *
   * @returns
   *        A promise that resolves to the package document.
   *
   * @throws
   *        The promise rejects when the registry responds with an error or the
   *        package does not exist.
   */
  get(name: string): Promise<IZNpmPackage>;
}
