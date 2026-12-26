/**
 * An image within an oci container tag on docker hub.
 */
export interface IZContainerImage {
  /**
   * The digest of the image content, such as
   * `sha256:ab7693b6`... This uniquely identifies the content of the image.
   */
  digest: string;
}
