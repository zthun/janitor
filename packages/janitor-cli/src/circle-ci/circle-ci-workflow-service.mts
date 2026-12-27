import type { IZCirclePage } from "./circle-ci-page.mjs";
import type { IZCircleWorkflow } from "./circle-ci-workflow.mjs";

/**
 * A service that retrieves the workflows for a circle-ci pipeline.
 */
export interface IZCircleCiWorkflowService {
  /**
   * Gets all workflows for a pipeline, following the next_page_token
   * continuation token until there are no more pages.
   *
   * @param pipelineId -
   *        The id of the pipeline to get the workflows for.
   *
   * @param token -
   *        The circle token.
   *
   * @returns
   *        The aggregated workflows across all pages.  This is an empty list
   *        when the pipeline has no workflows or when the pipeline is not
   *        available yet because circle-ci creates pipelines asynchronously.
   *
   * @throws
   *        Throws an error if the circle-ci API returns a non-200 status code
   *        other than 404.
   */
  get(pipelineId: string, token: string): Promise<IZCircleWorkflow[]>;
}

/**
 * Calls the circle-ci REST API to retrieve the workflows for a pipeline.
 *
 * See https://circleci.com/docs/api/v2/
 */
export class ZCircleCiWorkflowService implements IZCircleCiWorkflowService {
  private _headers(token: string) {
    return {
      "Circle-Token": token,
      "Content-Type": "application/json",
    };
  }

  /** {@inheritDoc IZCircleCiWorkflowService.get} */
  public async get(
    pipelineId: string,
    token: string,
  ): Promise<IZCircleWorkflow[]> {
    let pageToken: string | undefined = undefined;
    const items: IZCircleWorkflow[] = [];

    do {
      const query = pageToken
        ? `?page-token=${encodeURIComponent(pageToken)}`
        : "";

      const response = await fetch(
        `https://circleci.com/api/v2/pipeline/${pipelineId}/workflow${query}`,
        { headers: this._headers(token) },
      );

      // CircleCI creates pipelines asynchronously, so a 404 right after
      // triggering the pipeline means that no workflows exist yet.
      if (response.status === 404) {
        return [];
      }

      if (!response.ok) {
        const msg = `Failed to query the CircleCI pipeline: ${response.status} ${response.statusText}`;
        throw new Error(msg);
      }

      const workflowsJson = await response.json();
      const workflows = workflowsJson as IZCirclePage<IZCircleWorkflow>;
      items.push(...(workflows?.items ?? []));
      pageToken = workflows?.next_page_token ?? undefined;
    } while (pageToken);

    return items;
  }
}
