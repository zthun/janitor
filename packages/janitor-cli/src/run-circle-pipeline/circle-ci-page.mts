/**
 * One page of results from the CircleCI API.
 *
 * Requests that return a `next_page_token` have more pages available. Use the
 * token to fetch the next page.
 *
 * https://circleci.com/docs/api/v2/index.html#tag/Pipeline/operation/listWorkflowsByPipelineId
 */
export interface IZCirclePage<T> {
  /**
   * The items on this page.
   */
  items?: T[];

  /**
   * The token for the next page of results, or `null` when there are no more
   * pages.
   */
  next_page_token?: string | null;
}
