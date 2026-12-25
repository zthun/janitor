/**
 * The name of the project to run the pipeline for.
 */
export interface IZRunCirclePipeline {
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
   * The total number of milliseconds to wait for the
   * pipeline to return before timing out and failing the command.
   *
   * If this is falsy, then the circle pipeline is fire and forget.
   *
   * Any number greater than 0 will poll on circle ci to get the project
   * status.
   *
   * Set the {@link interval} property to control how often polling happens.
   */
  wait?: number;

  /**
   * The interval, in milliseconds between each polling cycle to wait before querying circle-ci
   * again.  
   *
   * The minimum interval is 10 seconds.  Any number lower than that
   * will be the same as 10 seconds.
   *
   * The maximum is 5 minutes.  Any number greater than that will be the same as
   * 5 minutes.
   *
   * The default interval is 30 seconds.
   *
   * This has no effect if {@link wait} is falsy.
   */
  interval?: number;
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
   *        The promise will reject if the token is falsy as well.
   */
  public run(options: IZRunCirclePipeline): Promise<number> {
    return Promise.reject(new Error("Not yet implemented"));
  }
}
