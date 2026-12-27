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

  /**
   * Sets the name of the tag.
   *
   * @param name -
   *        The name of the tag, such as `12.3.0` or `latest`.
   *
   * @returns
   *        This builder for chaining.
   */
  public name(name: string): this {
    this._tag.name = name;
    return this;
  }

  /**
   * Sets the images that make up the tag.
   *
   * @param images -
   *        The images that make up the tag.
   *
   * @returns
   *        This builder for chaining.
   */
  public images(images: IZContainerImage[]): this {
    this._tag.images = images;
    return this;
  }

  /**
   * Adds an image to the tag by digest.
   *
   * @param digest -
   *        The digest of the image content.
   *
   * @returns
   *        This builder for chaining.
   */
  public image(digest: string): this {
    return this.images([
      ...this._tag.images,
      new ZContainerImageBuilder().digest(digest).build(),
    ]);
  }

  /**
   * Builds the tag model.
   *
   * @returns
   *        A new tag with the configured values.
   */
  public build(): IZContainerTag {
    const clone = cloneDeep(this._tag);
    return omitBy(clone, isUndefined) as IZContainerTag;
  }
}
