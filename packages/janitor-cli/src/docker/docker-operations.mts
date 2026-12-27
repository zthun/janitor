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
   * Logs in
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
   * Creates a docker driver build context.
   *
   * For janitor, the build context uses the same name,
   * janitor-buildx so only 1 is required for use.
   *
   * Invoke this before build is invoked.
   */
  create(): Promise<void>;

  /**
   * Builds an oci container for a version of an npm package for every
   * supported platform and pushes it to the registry.
   *
   * Multi-platform builds do not produce a local image, so the build and the
   * push happen in the same command.  This requires a buildx builder that
   * supports multiple platforms, such as one with the docker-container driver.
   *
   * @param container -
   *        The name of the container to build, such as zthun/janitor-cli.
   *
   * @param options -
   *        Optional arguments for the build, such as the target dockerfile
   *        and stage.
   *
   * @returns
   *        A promise that resolves when the build and push succeed.  The
   *        promise rejects when either fails.
   */
  build(container: string, options?: IZDockerBuildOptions): Promise<void>;

  /**
   * Tags an oci container image that is already published to the registry with
   * a new tag.
   *
   * The tag is created on the registry itself through buildx imagetools, so
   * the source image does not need to exist locally and the new tag is pushed
   * in the same command.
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
}
