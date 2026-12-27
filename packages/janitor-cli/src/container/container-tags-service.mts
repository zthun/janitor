import type { IZContainerTag } from "./container-tag.mjs";

/**
 * A service that retrieves tags for an oci container.
 */
export interface IZContainerTagsService {
  /**
   * Lists all tags in the repository.
   *
   * @param container -
   *        A container to retrieve the tags for.
   *
   * @returns
   *       The list of tags.  If there is no existing container, then
   *       this will return an empty list.
   */
  list(container: string): Promise<IZContainerTag[]>;
}
