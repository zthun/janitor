import type { IZNpmPackage } from "./npm-package.mjs";
import type { IZNpmPackagesService } from "./npm-packages-service.mjs";

export class ZNpmPackagesServiceNpmjs implements IZNpmPackagesService {
  public url(name: string) {
    const id = encodeURIComponent(name);
    return `https://registry.npmjs.org/${id}`;
  }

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
