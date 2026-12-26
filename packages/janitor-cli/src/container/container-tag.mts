import { cloneDeep, isUndefined, omitBy } from "lodash-es";

import type { IZContainerImage } from "./container-image.mjs";
import { ZContainerImageBuilder } from "./container-image.mjs";

/**
 * An oci container tag.
 *
 * Example: https://docs.docker.com/reference/api/hub/latest/
 */
export interface IZContainerTag {
  /**
   * The name of the tag, such as `12.3.0` or `latest`.
   */
  name: string;

  /**
   * The images that make up the tag.
   */
  images: IZContainerImage[];
}

/**
 * Builds models of oci container tags.
 */
export class ZContainerTagBuilder {
  private _tag: IZContainerTag = { name: "", images: [] };

  public name(name: string): this {
    this._tag.name = name;
    return this;
  }

  public images(images: IZContainerImage[]): this {
    this._tag.images = images;
    return this;
  }

  public image(digest: string): this {
    return this.images([
      ...this._tag.images,
      new ZContainerImageBuilder().digest(digest).build(),
    ]);
  }

  public build(): IZContainerTag {
    const clone = cloneDeep(this._tag);
    return omitBy(clone, isUndefined) as IZContainerTag;
  }
}
