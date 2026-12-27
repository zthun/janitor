import { cloneDeep, isUndefined, omitBy } from "lodash-es";

/**
 * Workflow states that indicate the workflow did not succeed.
 */
export enum ZCircleWorkflowFailed {
  /**
   * The workflow finished with an error.
   */
  Error = "error",

  /**
   * The workflow failed.
   */
  Failed = "failed",

  /**
   * The workflow is in a failing state.
   */
  Failing = "failing",

  /**
   * The workflow was canceled.
   */
  Canceled = "canceled",

  /**
   * The workflow is unauthorized.
   */
  Unauthorized = "unauthorized",
}

/**
 * Workflow states that indicate the workflow succeeded.
 */
export enum ZCircleWorkflowSuccess {
  /**
   * The workflow succeeded.
   */
  Success = "success",

  /**
   * The workflow did not run.
   */
  NotRun = "not_run",
}

/**
 * Workflow states that indicate the workflow is still running.
 */
export enum ZCircleWorkflowRunning {
  /**
   * The workflow is running.
   */
  Running = "running",

  /**
   * The workflow is on hold.
   */
  OnHold = "on_hold",
}

/**
 * The status of a CircleCI workflow.
 *
 * https://circleci.com/docs/api/v2/index.html#tag/Workflow/operation/getWorkflowById
 */
export type ZCircleWorkflowStatus =
  ZCircleWorkflowRunning | ZCircleWorkflowFailed | ZCircleWorkflowSuccess;

/**
 * A CircleCI workflow that belongs to a pipeline.
 *
 * https://circleci.com/docs/api/v2/index.html#tag/Workflow/operation/getWorkflowById
 */
export interface IZCircleWorkflow {
  /**
   * The unique identifier of the workflow.
   */
  id: string;

  /**
   * The name of the workflow.
   */
  name: string;

  /**
   * The identifier of the pipeline that owns the workflow.
   */
  pipeline_id: string;

  /**
   * The current status of the workflow.
   */
  status: ZCircleWorkflowStatus;
}

/**
 * Checks whether the workflow failed.
 *
 * @param wf -
 *        The workflow to check.
 *
 * @returns
 *        `true` if the workflow status is one of the
 *        {@link ZCircleWorkflowFailed} states, otherwise `false`.
 */
export function isWorkflowFailed(wf: IZCircleWorkflow) {
  return Object.values(ZCircleWorkflowFailed)
    .map((s) => s as ZCircleWorkflowStatus)
    .includes(wf.status);
}

/**
 * Checks whether the workflow succeeded.
 *
 * @param wf -
 *        The workflow to check.
 *
 * @returns
 *        `true` if the workflow status is one of the
 *        {@link ZCircleWorkflowSuccess} states, otherwise `false`.
 */
export function isWorkflowSucceeded(wf: IZCircleWorkflow) {
  return Object.values(ZCircleWorkflowSuccess)
    .map((s) => s as ZCircleWorkflowStatus)
    .includes(wf.status);
}

/**
 * Builds models of CircleCI workflows.
 */
export class ZCircleWorkflowBuilder {
  private _workflow: IZCircleWorkflow = {
    id: "",
    name: "",
    pipeline_id: "",
    status: ZCircleWorkflowRunning.Running,
  };

  /**
   * Sets the unique identifier of the workflow.
   *
   * @param id -
   *        The unique identifier of the workflow.
   *
   * @returns
   *        This builder for chaining.
   */
  public id(id: string): this {
    this._workflow.id = id;
    return this;
  }

  /**
   * Sets the name of the workflow.
   *
   * @param name -
   *        The name of the workflow.
   *
   * @returns
   *        This builder for chaining.
   */
  public name(name: string): this {
    this._workflow.name = name;
    return this;
  }

  /**
   * Sets the identifier of the pipeline that owns the workflow.
   *
   * @param pipelineId -
   *        The identifier of the pipeline that owns the workflow.
   *
   * @returns
   *        This builder for chaining.
   */
  public pipelineId(pipelineId: string): this {
    this._workflow.pipeline_id = pipelineId;
    return this;
  }

  /**
   * Sets the current status of the workflow.
   *
   * @param status -
   *        The current status of the workflow.
   *
   * @returns
   *        This builder for chaining.
   */
  public status(status: ZCircleWorkflowStatus): this {
    this._workflow.status = status;
    return this;
  }

  /**
   * Builds the workflow model.
   *
   * @returns
   *        A new workflow with the configured values.
   */
  public build(): IZCircleWorkflow {
    const clone = cloneDeep(this._workflow);
    return omitBy(clone, isUndefined) as IZCircleWorkflow;
  }
}
