import type { IZContainerTag } from "./container-tag.mjs";
import type { IZContainerTagsService } from "./container-tags-service.mjs";

/**
 * Fetches tags from docker hub.
 *
 * See https://hub.docker.com
 */
export class ZContainerTagsServiceDockerHub implements IZContainerTagsService {
  /**
   * Builds the docker hub tags URL for a container.
   *
   * @param container -
   *        A container to retrieve the tags for.
   *
   * @returns
   *        The URL to query for the first page of tags.
   */
  public url(container: string) {
    return `https://hub.docker.com/v2/repositories/${container}/tags?page_size=100`;
  }

  /** {@inheritDoc IZContainerTagsService.list} */
  public async list(container: string): Promise<IZContainerTag[]> {
    const items: IZContainerTag[] = [];
    let url: string | null | undefined = this.url(container);

    while (url) {
      const response = await fetch(url);

      if (response.status === 404) {
        // No containers exists.  Return an empty list of tags.
        return [];
      }

      if (!response.ok) {
        const msg = `Failed to query dockerhub for ${container}: ${response.status} ${response.statusText}`;
        throw new Error(msg);
      }

      type DockerHubPage = { next?: string | null; results?: IZContainerTag[] };
      const pageJson = await response.json();
      const page: DockerHubPage | undefined = pageJson as DockerHubPage;

      items.push(...(page?.results ?? []));
      url = page?.next;
    }

    return items;
  }
}
