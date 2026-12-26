import type { StringValue } from "ms";
import ms from "ms";

import {
  type IZCircleItems,
  type IZCirclePipeline,
  type IZCircleWorkflow,
  ZCircleWorkflowStatus,
} from "./circle-ci.mjs";

// Ten Seconds
const TenSeconds = 10000;

// Five Minutes
const FiveMinutes = 300000;

/**
 * The name of the project to run the pipeline for.
 */
export interface IZRunCirclePipelineOptions {
  /**
   * The name of the project to run.
   */
  project: string;

  /**
   * The organization to run the pipeline for.
   */
  org: string;

  /**
   * The circle token.
   */
  token: string;

  /**
   * The target branch.
   *
   * Defaults to main.
   */
  branch?: string;

  /**
   * The interval string that determines how long to wait for the circle-ci
   * pipeline to complete.  This will be something like 5m or 1h.
   *
   * If this is falsy, then the circle pipeline is fire and forget.
   *
   * Set the {@link interval} property to control how often polling happens.
   */
  wait?: StringValue;

  /**
   * The interval, in milliseconds between each polling cycle to wait before querying circle-ci
   * again.
   *
   * The minimum interval is 10s.  Any number lower than that
   * will be the same as 10s.
   *
   * The maximum is 5m.  Any number greater than that will be the same as
   * 5m.
   *
   * The default interval is 30s.
   *
   * This has no effect if {@link wait} is falsy.
   */
  interval?: StringValue;
}

/**
 * A command to start a circle ci pipeline.
 */
export class ZRunCirclePipeline {
  /**
   * Initializes a new instance of this object.
   *
   * @param _logger -
   *        The logger to output status to.
   */
  public constructor(private _logger: Console) {}

  /**
   * Invokes the circle-ci api to invoke a pipeline.
   *
   * This is equivalent to making an http call to
   * https://circleci.com/api/v2/project/gh/{org}/{project}/pipeline"
   *
   * @param options -
   *        Options for the run.
   *
   * @returns
   *        The return value depends on whether wait was set to a non
   *        falsy value.  If wait is falsy, then the return value will be 0
   *        if a pipeline was created, or 1 if the api call returned a non 200
   *        code.  If wait is any value greater than 0, then 0 will be returned
   *        if the circle-ci pipeline completes successfully, and 1 if it fails.
   *        It also returns 1 if the token is falsy.
   */
  public async run(options: IZRunCirclePipelineOptions): Promise<number> {
    const {
      org,
      project,
      token,
      branch = "main",
      wait = "0ms",
      interval = "30s",
    } = options;

    if (!token) {
      this._logger.error("Missing CircleCI token.");
      return 1;
    }

    const headers = {
      "Circle-Token": token,
      "Content-Type": "application/json",
    };

    const response = await fetch(
      `https://circleci.com/api/v2/project/gh/${org}/${project}/pipeline`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ branch }),
      },
    );

    if (!response.ok) {
      const msg = `Failed to trigger the CircleCI pipeline: ${response.status} ${response.statusText}`;
      this._logger.error(msg);
      return 1;
    }

    const pipelineJson = await response.json();
    const pipeline = pipelineJson as IZCirclePipeline;

    if (!pipeline?.id) {
      this._logger.error("CircleCI did not return a pipeline id.");
      return 1;
    }

    this._logger.log(`Triggered CircleCI pipeline ${pipeline?.id}.`);

    const intervalMs = Math.max(
      TenSeconds,
      Math.min(FiveMinutes, ms(interval) || 30000),
    );

    const waitMs = ms(wait) || 0;

    if (!waitMs || waitMs <= 0) {
      return 0;
    }

    const deadline = Date.now() + waitMs;

    while (Date.now() < deadline) {
      const workflowResponse = await fetch(
        `https://circleci.com/api/v2/pipeline/${pipeline.id}/workflow`,
        { headers },
      );

      if (!workflowResponse.ok) {
        const msg = `Failed to query the CircleCI pipeline: ${workflowResponse.status} ${workflowResponse.statusText}`;
        this._logger.error(msg);
        return 1;
      }

      const workflowsJson = await workflowResponse.json();
      const workflows = workflowsJson as IZCircleItems<IZCircleWorkflow>;
      const { items } = workflows;

      for (const workflow of items) {
        const msg = `CircleCI workflow ${workflow?.name} status: ${workflow?.status}`;
        this._logger.log(msg);
      }

      const failed = items.some(
        (workflow) =>
          workflow?.status === ZCircleWorkflowStatus.Failed ||
          workflow?.status === ZCircleWorkflowStatus.Canceled,
      );

      if (failed) {
        this._logger.error("Pipeline failed.");
        return 1;
      }

      // An empty list of workflows is considered finished.
      const allComplete = items.every(
        (workflow) =>
          workflow?.status === ZCircleWorkflowStatus.Success ||
          workflow?.status === ZCircleWorkflowStatus.NotRun,
      );

      if (allComplete) {
        return 0;
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    this._logger.error(`CircleCI pipeline did not complete within ${wait}.`);
    return 1;
  }
}
