/**
 * The lifecycle states of a CircleCI pipeline.
 */
export enum ZCirclePipelineState {
  /**
   * The pipeline is created but has not started running.
   */
  Created = "created",

  /**
   * The pipeline errored.
   */
  Errored = "errored",

  /**
   * The pipeline is waiting for its setup to begin.
   */
  SetupPending = "setup-pending",

  /**
   * The pipeline is running its setup.
   */
  Setup = "setup",

  /**
   * The pipeline is waiting to run.
   */
  Pending = "pending",
}

/**
 * A CircleCI pipeline.
 *
 * https://circleci.com/docs/api/v2/index.html#tag/Pipeline/operation/getPipelineById
 */
export interface IZCirclePipeline {
  /**
   * The unique identifier of the pipeline.
   */
  id: string;

  /**
   * The current lifecycle state of the pipeline.
   */
  state: ZCirclePipelineState;
}

/**
 * Checks whether the pipeline has errored.
 *
 * @param pipeline -
 *        The pipeline to check.
 *
 * @returns
 *        `true` if the pipeline state is {@link ZCirclePipelineState.Errored},
 *        otherwise `false`.
 */
export function isPipelineErrored(pipeline: IZCirclePipeline) {
  return pipeline?.state === ZCirclePipelineState.Errored;
}
