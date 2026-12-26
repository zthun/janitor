import type { IZNpmPackage } from "./npm-package.mjs";

export interface IZNpmPackagesService {
  get(name: string): Promise<IZNpmPackage>;
}
