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
   * The interval string that determines how long to wait for the circle-ci
   * pipeline to complete.  This will be something like 5m or 1h.
   *
   * If this is falsy, then the circle pipeline is fire and forget.
   *
   * Set the {@link interval} property to control how often polling happens.
   */
  wait?: number | string;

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
  interval?: number | string;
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
