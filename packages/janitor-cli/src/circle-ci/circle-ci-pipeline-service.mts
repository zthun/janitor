import type { IZCirclePipeline } from "./circle-ci-pipeline.mjs";

/**
 * A service that triggers and retrieves CircleCI pipelines.
 */
export interface IZCircleCiPipelineService {
  /**
   * Triggers a new pipeline for a project on a branch.
   *
   * This is equivalent to making an HTTP POST to
   * https://circleci.com/api/v2/project/gh/{org}/{project}/pipeline
   *
   * @param org -
   *        The organization that owns the project.
   *
   * @param project -
   *        The name of the project.
   *
   * @param token -
   *        The circle token.
   *
   * @param branch -
   *        The branch to run the pipeline on.
   *
   * @returns
   *        The pipeline that circle-ci created, or `null` when circle-ci does
   *        not return a pipeline document.
   *
   * @throws
   *        Throws an error if the circle-ci API returns a non-200 status code.
   */
  create(
    org: string,
    project: string,
    token: string,
    branch: string,
  ): Promise<IZCirclePipeline | null>;

  /**
   * Gets a pipeline by id.
   *
   * @param pipelineId -
   *        The id of the pipeline to get.
   *
   * @param token -
   *        The circle token.
   *
   * @returns
   *        The pipeline, or `null` when the pipeline is not available yet
   *        because circle-ci creates pipelines asynchronously.
   *
   * @throws
   *        Throws an error if the circle-ci API returns a non-200 status code
   *        other than 404.
   */
  get(pipelineId: string, token: string): Promise<IZCirclePipeline | null>;
}

/**
 * Calls the circle-ci REST API to trigger and retrieve pipelines.
 *
 * See https://circleci.com/docs/api/v2/
 */
export class ZCircleCiPipelineService implements IZCircleCiPipelineService {
  private _headers(token: string) {
    return {
      "Circle-Token": token,
      "Content-Type": "application/json",
    };
  }

  /** {@inheritDoc IZCircleCiPipelineService.create} */
  public async create(
    org: string,
    project: string,
    token: string,
    branch: string,
  ): Promise<IZCirclePipeline | null> {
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
      throw new Error(msg);
    }

    const pipeline = await response.json();
    return pipeline as IZCirclePipeline | null;
  }

  /** {@inheritDoc IZCircleCiPipelineService.get} */
  public async get(
    pipelineId: string,
    token: string,
  ): Promise<IZCirclePipeline | null> {
    const response = await fetch(
      `https://circleci.com/api/v2/pipeline/${pipelineId}`,
      { headers: this._headers(token) },
    );

    // CircleCI creates pipelines asynchronously, so a 404 right after
    // triggering the pipeline means that the pipeline is not available yet.
    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const msg = `Failed to query the CircleCI pipeline: ${response.status} ${response.statusText}`;
      throw new Error(msg);
    }

    const pipeline = await response.json();
    return pipeline as IZCirclePipeline;
  }
}
