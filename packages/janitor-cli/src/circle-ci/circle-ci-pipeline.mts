import { cloneDeep, isUndefined, omitBy } from "lodash-es";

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

/**
 * Builds models of CircleCI pipelines.
 */
export class ZCirclePipelineBuilder {
  private _pipeline: IZCirclePipeline = {
    id: "",
    state: ZCirclePipelineState.Created,
  };

  /**
   * Sets the unique identifier of the pipeline.
   *
   * @param id -
   *        The unique identifier of the pipeline.
   *
   * @returns
   *        This builder for chaining.
   */
  public id(id: string): this {
    this._pipeline.id = id;
    return this;
  }

  /**
   * Sets the lifecycle state of the pipeline.
   *
   * @param state -
   *        The current lifecycle state of the pipeline.
   *
   * @returns
   *        This builder for chaining.
   */
  public state(state: ZCirclePipelineState): this {
    this._pipeline.state = state;
    return this;
  }

  /**
   * Builds the pipeline model.
   *
   * @returns
   *        A new pipeline with the configured values.
   */
  public build(): IZCirclePipeline {
    const clone = cloneDeep(this._pipeline);
    return omitBy(clone, isUndefined) as IZCirclePipeline;
  }
}
