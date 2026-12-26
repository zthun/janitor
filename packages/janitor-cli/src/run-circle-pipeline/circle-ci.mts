export interface IZCirclePipeline {
  created_at: string;
  id: string;
  number: number;
  state: "pending";
}

export interface IZCircleItems<T> {
  items: T[];
}

export enum ZCircleWorkflowStatus {
  Running = "running",
  Success = "success",
  Failed = "failed",
  Canceled = "canceled",
  NotRun = "not_run",
}

export interface IZCircleWorkflow {
  created_at: string;
  id: string;
  name: string;
  pipeline_id: string;
  pipeline_number: number;
  started_by: string;
  status: ZCircleWorkflowStatus;
}
