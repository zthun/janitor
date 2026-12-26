export enum ZCirclePipelineState {
  Created = "created",
  Errored = "errored",
  SetupPending = "setup-pending",
  Setup = "setup",
  Pending = "pending",
}
/**
 * https://circleci.com/docs/api/v2/index.html#tag/Pipeline/operation/getPipelineById
 */
export interface IZCirclePipeline {
  id: string;
  state: ZCirclePipelineState;
}

export function isPipelineErrored(pipeline: IZCirclePipeline) {
  return pipeline?.state === ZCirclePipelineState.Errored;
}
