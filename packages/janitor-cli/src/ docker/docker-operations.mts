/**
 * Optional arguments for container builds.
 */
export interface IZDockerBuildOptions {
  /**
   * The target dockerfile.
   *
   * Defaults to dockerfile.
   */
  file?: string;

  /**
   * The dockerfile stage to build for multi-stage builds, or
   * undefined to build the default stage.
   */
  target?: string;

  /**
   * The output tag version.
   *
   * Defaults to latest.
   */
  version?: string;
}

/**
 * The operations on the docker cli needed to build and publish oci
 * containers.
 *
 * This abstraction exists so that the sync command can be tested without
 * requiring a docker daemon.
 */
export interface IZDockerOperations {
  /**
   * Logs into docker hub.
   *
   * @param user -
   *        The dockerhub username.
   *
   * @param pass -
   *        The dockerhub password.
   *
   * @returns
   *        A promise that resolves when the login succeeds.  The promise
   *        rejects when the login fails.
   */
  login(user: string, pass: string): Promise<void>;

  /**
   * Builds an oci container for a version of an npm package.
   *
   * @param container -
   *        The name of the container to build, such as zthun/janitor-cli.
   *
   * @param options -
   *        Optional arguments for the build, such as the target dockerfile
   *        and stage.
   *
   * @returns
   *        A promise that resolves when the build succeeds.  The promise
   *        rejects when the build fails.
   */
  build(container: string, options?: IZDockerBuildOptions): Promise<void>;

  /**
   * Tags an existing oci container image with a new tag.
   *
   * @param image -
   *        The source image to tag, such as zthun/janitor-cli:12.3.0.
   *
   * @param tag -
   *        The new tag to apply, such as zthun/janitor-cli:latest.
   *
   * @returns
   *        A promise that resolves when the tag succeeds.  The promise
   *        rejects when the tag fails.
   */
  tag(image: string, tag: string): Promise<void>;

  /**
   * Pushes an oci container image to docker hub.
   *
   * @param image -
   *        The image to push, such as zthun/janitor-cli:12.3.0.
   *
   * @returns
   *        A promise that resolves when the push succeeds.  The promise
   *        rejects when the push fails.
   */
  push(image: string): Promise<void>;
}
