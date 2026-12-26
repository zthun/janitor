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
