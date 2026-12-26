import type { StringValue } from "ms";
import ms from "ms";

import type { IZCirclePage } from "./circle-ci-page.mjs";
import type { IZCirclePipeline } from "./circle-ci-pipeline.mjs";
import { isPipelineErrored } from "./circle-ci-pipeline.mjs";
import type { IZCircleWorkflow } from "./circle-ci-workflow.mjs";
import {
  isWorkflowFailed,
  isWorkflowSucceeded,
} from "./circle-ci-workflow.mjs";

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
   */
  public constructor(private _logger: Console) {}

  private _headers(token: string) {
    return {
      "Circle-Token": token,
      "Content-Type": "application/json",
    };
  }

  /**
   * Fetches all pages of the pipeline's workflows, following the
   * next_page_token continuation token until there are no more pages.
   *
   * @param pipeline -
   *        The pipeline to fetch the workflows for.
   *
   * @param token -
   *        The circle token.
   *
   * @returns
   *        The aggregated workflows across all pages, an empty list when the
   *        pipeline is not available yet because CircleCI creates pipelines
   *        asynchronously, or null if any page request failed.
   */
  private async _fetchAllWorkflows(
    pipeline: IZCirclePipeline,
    token: string,
  ): Promise<IZCircleWorkflow[] | null> {
    let pageToken: string | undefined = undefined;
    const items: IZCircleWorkflow[] = [];

    do {
      const query = pageToken
        ? `?page-token=${encodeURIComponent(pageToken)}`
        : "";

      const workflowResponse = await fetch(
        `https://circleci.com/api/v2/pipeline/${pipeline.id}/workflow${query}`,
        { headers: this._headers(token) },
      );

      // CircleCI creates pipelines asynchronously, so a 404 right after
      // triggering the pipeline means that it is not available yet.  Treat
      // this as if there are no workflows and keep polling.
      if (workflowResponse.status === 404) {
        return [];
      }

      if (!workflowResponse.ok) {
        const msg = `Failed to query the CircleCI pipeline: ${workflowResponse.status} ${workflowResponse.statusText}`;
        this._logger.error(msg);
        return null;
      }

      const workflowsJson = await workflowResponse.json();
      const workflows = workflowsJson as IZCirclePage<IZCircleWorkflow>;
      items.push(...(workflows?.items ?? []));
      pageToken = workflows?.next_page_token ?? undefined;
    } while (pageToken);

    return items;
  }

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
      const items = await this._fetchAllWorkflows(pipeline, token);

      if (items === null) {
        return 1;
      }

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

        const pipelineResponse = await fetch(
          `https://circleci.com/api/v2/pipeline/${pipeline.id}`,
          { headers: this._headers(token) },
        );

        // CircleCI creates pipelines asynchronously, so a 404 means that the
        // pipeline is not available yet.  Keep polling until it appears.
        if (pipelineResponse.status === 404) {
          const msg = `CircleCI pipeline ${pipeline.id} is not available yet.`;
          this._logger.log(msg);
        } else if (!pipelineResponse.ok) {
          const msg = `Failed to query the CircleCI pipeline: ${pipelineResponse.status} ${pipelineResponse.statusText}`;
          this._logger.error(msg);
          return 1;
        } else {
          const pipelineJson = await pipelineResponse.json();
          const pipelineState = pipelineJson as IZCirclePipeline;

          if (isPipelineErrored(pipelineState)) {
            this._logger.error("CircleCI pipeline errored.");
            return 1;
          }
        }
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    this._logger.error(`CircleCI pipeline did not complete within ${wait}.`);
    return 1;
  }

  /**
   * Triggers a CircleCI pipeline through the CircleCI API and optionally waits
   * for it to finish.
   *
   * This is equivalent to making an HTTP POST to
   * https://circleci.com/api/v2/project/gh/{org}/{project}/pipeline
   *
   * @param options -
   *        The options for the run. See {@link IZRunCirclePipelineOptions}.
   *
   * @returns
   *        A promise that resolves to the exit code for the run. The result
   *        depends on {@link IZRunCirclePipelineOptions.wait}. When `wait` is
   *        falsy, the promise resolves to 0 if a pipeline was created, or 1 if
   *        the API call returned a non-200 code. When `wait` is greater than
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

    const response = await fetch(
      `https://circleci.com/api/v2/project/gh/${org}/${project}/pipeline`,
      {
        method: "POST",
        headers: this._headers(token),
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

    return this._waitForPipelineToFinish(pipeline, options);
  }
}
