/**
 * https://circleci.com/docs/api/v2/index.html#tag/Pipeline/operation/listWorkflowsByPipelineId
 */
export interface IZCirclePage<T> {
  items?: T[];
  next_page_token?: string | null;
}
