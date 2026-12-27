import { cloneDeep, isUndefined, omitBy } from "lodash-es";

/**
 * An image within an oci container tag in a docker repository
 */
export interface IZContainerImage {
  /**
   * The digest of the image content, such as
   * `sha256:ab7693b6`... This uniquely identifies the content of the image.
   */
  digest: string;
}

export class ZContainerImageBuilder {
  private _image = { digest: "" };

  public digest(digest: string): this {
    this._image.digest = digest;
    return this;
  }

  public build() {
    const clone = cloneDeep(this._image);
    return omitBy(clone, isUndefined) as IZContainerImage;
  }
}
