import type { StringValue } from "ms";
import ms from "ms";

import type { IZCirclePipeline } from "../circle-ci/circle-ci-pipeline.mjs";
import { isPipelineErrored } from "../circle-ci/circle-ci-pipeline.mjs";
import type { IZCircleCiPipelineService } from "../circle-ci/circle-ci-pipeline-service.mjs";
import {
  isWorkflowFailed,
  isWorkflowSucceeded,
} from "../circle-ci/circle-ci-workflow.mjs";
import type { IZCircleCiWorkflowService } from "../circle-ci/circle-ci-workflow-service.mjs";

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
   * The duration string that determines how long to wait for the CircleCI
   * pipeline to complete, such as `5m` or `1h`.
   *
   * If this is falsy, then the CircleCI pipeline is fire and forget and the
   * command exits after triggering the pipeline.
   *
   * Set the {@link interval} property to control how often polling happens.
   */
  wait?: StringValue;

  /**
   * The duration string between each polling cycle before querying the
   * CircleCI pipeline again, such as `30s`.
   *
   * The minimum interval is 10s.  Any value lower than that
   * will be the same as 10s.
   *
   * The maximum is 5m.  Any value greater than that will be the same as
   * 5m.
   *
   * The default interval is 30s.
   *
   * This has no effect if {@link wait} is falsy.
   */
  interval?: StringValue;
}

/**
 * A command to start a CircleCI pipeline.
 */
export class ZRunCirclePipeline {
  /**
   * Initializes a new instance of this object.
   *
   * @param _logger -
   *        The logger to output status to.
   *
   * @param _pipelineService -
   *        The service used to trigger and retrieve CircleCI pipelines.
   *
   * @param _workflowService -
   *        The service used to retrieve the workflows for a CircleCI pipeline.
   */
  public constructor(
    private _logger: Console,
    private _pipelineService: IZCircleCiPipelineService,
    private _workflowService: IZCircleCiWorkflowService,
  ) {}

  /**
   * Polls the CircleCI pipeline until it finishes, the wait duration expires,
   * or the pipeline fails.
   *
   * @param pipeline -
   *        The pipeline to wait on.
   *
   * @param options -
   *        The options for the run. See {@link IZRunCirclePipelineOptions}.
   *
   * @returns
   *        A promise that resolves to the exit code for the wait.  Resolves to
   *        0 when the pipeline succeeds, otherwise 1.
   */
  private async _waitForPipelineToFinish(
    pipeline: IZCirclePipeline,
    { token, wait = "0ms", interval = "30s" }: IZRunCirclePipelineOptions,
  ) {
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
      const items = await this._workflowService.get(pipeline.id, token);

      for (const workflow of items) {
        const msg = `CircleCI workflow ${workflow?.name} status: ${workflow?.status}`;
        this._logger.log(msg);
      }

      if (items.some(isWorkflowFailed)) {
        this._logger.error("Pipeline failed.");
        return 1;
      }

      if (items.length > 0 && items.every(isWorkflowSucceeded)) {
        this._logger.log("Pipeline succeeded.");
        return 0;
      }

      if (items.length === 0) {
        const pending = `No CircleCI workflows have been created for the pipeline yet.`;
        this._logger.log(pending);

        const state = await this._pipelineService.get(pipeline.id, token);

        // CircleCI creates pipelines asynchronously, so a null pipeline means
        // that the pipeline is not available yet.  Keep polling until it
        // appears.
        if (state === null) {
          const msg = `CircleCI pipeline ${pipeline.id} is not available yet.`;
          this._logger.log(msg);
        } else if (isPipelineErrored(state)) {
          this._logger.error("CircleCI pipeline errored.");
          return 1;
        }
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    this._logger.error(`CircleCI pipeline did not complete within ${wait}.`);
    return 1;
  }

  /**
   * Triggers a CircleCI pipeline and optionally waits for it to finish.
   *
   * @param options -
   *        The options for the run. See {@link IZRunCirclePipelineOptions}.
   *
   * @returns
   *        A promise that resolves to the exit code for the run. The result
   *        depends on {@link IZRunCirclePipelineOptions.wait}. When `wait` is
   *        falsy, the promise resolves to 0 if a pipeline was created, or 1 if
   *        the pipeline could not be created. When `wait` is greater than
   *        zero, the promise resolves to 0 if the CircleCI pipeline completes
   *        successfully, or 1 if it fails or does not complete within the wait
   *        duration. The promise also resolves to 1 if the token is falsy.
   */
  public async run(options: IZRunCirclePipelineOptions): Promise<number> {
    const { org, project, token, branch = "main" } = options;

    if (!token) {
      this._logger.error("Missing CircleCI token.");
      return 1;
    }

    try {
      const pipeline = await this._pipelineService.create(
        org,
        project,
        token,
        branch,
      );

      if (!pipeline?.id) {
        this._logger.error("CircleCI did not return a pipeline id.");
        return 1;
      }

      this._logger.log(`Triggered CircleCI pipeline ${pipeline.id}.`);

      return await this._waitForPipelineToFinish(pipeline, options);
    } catch (e) {
      this._logger.error(e);
      return 1;
    }
  }
}
