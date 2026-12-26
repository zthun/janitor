export enum ZCircleWorkflowFailed {
  Error = "error",
  Failed = "failed",
  Failing = "failing",
  Canceled = "canceled",
  Unauthorized = "unauthorized",
}

export enum ZCircleWorkflowSuccess {
  Success = "success",
  NotRun = "not_run",
}

export enum ZCircleWorkflowRunning {
  Running = "running",
  OnHold = "on_hold",
}

/**
 * https://circleci.com/docs/api/v2/index.html#tag/Workflow/operation/getWorkflowById
 */
export type ZCircleWorkflowStatus =
  ZCircleWorkflowRunning | ZCircleWorkflowFailed | ZCircleWorkflowSuccess;

/**
 * https://circleci.com/docs/api/v2/index.html#tag/Workflow/operation/getWorkflowById
 */
export interface IZCircleWorkflow {
  id: string;
  name: string;
  pipeline_id: string;
  status: ZCircleWorkflowStatus;
}

export function isWorkflowFailed(wf: IZCircleWorkflow) {
  return Object.values(ZCircleWorkflowFailed)
    .map((s) => s as ZCircleWorkflowStatus)
    .includes(wf.status);
}

export function isWorkflowSucceeded(wf: IZCircleWorkflow) {
  return Object.values(ZCircleWorkflowSuccess)
    .map((s) => s as ZCircleWorkflowStatus)
    .includes(wf.status);
}
