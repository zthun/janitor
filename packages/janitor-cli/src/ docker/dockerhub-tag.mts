/**
 * An image within an oci container tag on docker hub.
 */
export interface IZDockerHubImage {
  /**
   * The digest of the image content, such as
   * `sha256:ab7693b6`... This uniquely identifies the content of the image.
   */
  digest: string;
}

/**
 * An oci container tag on docker hub.
 *
 * https://docs.docker.com/reference/api/hub/latest/
 */
export interface IZDockerHubTag {
  /**
   * The name of the tag, such as `12.3.0` or `latest`.
   */
  tag: string;

  /**
   * The images that make up the tag.
   */
  images: IZDockerHubImage[];
}

/**
 * A page of oci container tags on docker hub.
 */
export interface IZDockerHubTagPage {
  /**
   * The total number of tags across all pages.
   */
  count: number;

  /**
   * The url of the next page of tags, or null when there are no more pages.
   */
  next: string | null;

  /**
   * The url of the previous page of tags, or null when there is no previous
   * page.
   */
  previous: string | null;

  /**
   * The tags on this page.
   */
  results: IZDockerHubTag[];
}
