/**
 * Optional arguments for container builds.
 */
export interface IZDockerBuildOptions {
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
   *        `true` if the login succeeded, otherwise `false`.
   */
  login(user: string, pass: string): Promise<boolean>;

  /**
   * Builds an oci container for a version of an npm package.
   *
   * @param file -
   *        The path to the dockerfile to build from.
   *
   * @param container -
   *        The name of the container to build, such as zthun/janitor-cli.
   *
   * @returns
   *        `true` if the build succeeded, otherwise `false`.
   */
  build(
    file: string,
    container: string,
    options?: IZDockerBuildOptions,
  ): Promise<boolean>;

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
   *        `true` if the tag succeeded, otherwise `false`.
   */
  tag(image: string, tag: string): Promise<boolean>;

  /**
   * Pushes an oci container image to docker hub.
   *
   * @param image -
   *        The image to push, such as zthun/janitor-cli:12.3.0.
   *
   * @returns
   *        `true` if the push succeeded, otherwise `false`.
   */
  push(image: string): Promise<boolean>;
}
