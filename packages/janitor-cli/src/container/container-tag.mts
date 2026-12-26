import type { IZContainerImage } from "./container-image.mjs";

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
