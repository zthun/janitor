import { spawn } from "node:child_process";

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
   *        `true` if the login succeeded, otherwise `false`.
   */
  login(user: string, pass: string): Promise<boolean>;

  /**
   * Builds an oci container for a version of an npm package.
   *
   * @param container -
   *        The name of the container to build, such as zthun/janitor-cli.
   *
   * @returns
   *        `true` if the build succeeded, otherwise `false`.
   */
  build(container: string, options?: IZDockerBuildOptions): Promise<boolean>;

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

/**
 * Docker operations that shell out to the docker cli.
 */
export class ZDockerOperationsCli implements IZDockerOperations {
  /**
   * Runs the docker cli with the given arguments.
   *
   * @param args -
   *        The docker cli arguments.
   *
   * @param stdin -
   *        Optional input to write to the docker cli's standard input.
   *
   * @returns
   *        A promise that resolves to `true` if docker exited with code 0,
   *        otherwise `false`.
   */
  private _run(args: string[], stdin?: string): Promise<boolean> {
    return new Promise((resolve) => {
      const child = spawn("docker", args, {
        stdio: stdin === undefined ? "inherit" : ["pipe", "inherit", "inherit"],
      });

      child.on("error", () => resolve(false));
      child.on("close", (code) => resolve(code === 0));

      if (stdin !== undefined) {
        child.stdin?.end(stdin);
      }
    });
  }

  /**
   * Logs into docker hub through the docker cli.
   */
  public login(user: string, pass: string): Promise<boolean> {
    return this._run(["login", "--username", user, "--password-stdin"], pass);
  }

  /**
   * Builds an oci container through the docker cli.
   */
  public build(
    container: string,
    options: IZDockerBuildOptions = {},
  ): Promise<boolean> {
    const { file = "Dockerfile", version = "latest", target } = options;

    const args = [
      "build",
      "--build-arg",
      `VERSION=${version}`,
      "-t",
      `${container}:${version}`,
    ];

    if (target) {
      args.push("--target", target);
    }

    args.push("-f", file, ".");

    return this._run(args);
  }

  /**
   * Tags an oci container through the docker cli.
   */
  public tag(image: string, tag: string): Promise<boolean> {
    return this._run(["tag", image, tag]);
  }

  /**
   * Pushes an oci container through the docker cli.
   */
  public push(image: string): Promise<boolean> {
    return this._run(["push", image]);
  }
}
