import { spawn } from "node:child_process";

import type {
  IZDockerBuildOptions,
  IZDockerOperations,
} from "./docker-operations.mjs";

/**
 * The platforms that every container is built for.  Multi-platform builds
 * require a buildx builder that supports them, such as one with the
 * docker-container driver.
 */
const Platforms = "linux/amd64,linux/arm64";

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
   *        A promise that resolves when docker exits with code 0.  The
   *        promise rejects when docker exits with any other code or when the
   *        docker cli fails to spawn.
   */
  private _run(args: string[], stdin?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn("docker", args, {
        stdio: stdin === undefined ? "inherit" : ["pipe", "inherit", "inherit"],
      });

      child.on("error", (error) => reject(error));
      child.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new Error(`docker ${args.join(" ")} exited with code ${code}.`),
          );
        }
      });

      if (stdin !== undefined) {
        child.stdin?.end(stdin);
      }
    });
  }

  /**
   * Logs in through the docker cli.
   */
  public login(user: string, pass: string): Promise<void> {
    return this._run(["login", "--username", user, "--password-stdin"], pass);
  }

  /**
   * Creates a new buildx build context and makes it the current builder.
   */
  public create(): Promise<void> {
    return this._run(["buildx", "create", "--use"]);
  }

  /**
   * Builds an oci container through the docker cli with buildx for every
   * supported platform and pushes the result to the registry.
   */
  public build(
    container: string,
    options: IZDockerBuildOptions = {},
  ): Promise<void> {
    const { file = "Dockerfile", version = "latest", target } = options;

    const args = [
      "buildx",
      "build",
      "--platform",
      Platforms,
      "--push",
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
   * Tags an oci container image that is already published to the registry with
   * a new tag through buildx imagetools.  The tag is created on the registry
   * itself, so the source image does not need to exist locally, and the new
   * tag is pushed in the same command.
   */
  public tag(image: string, tag: string): Promise<void> {
    return this._run(["buildx", "imagetools", "create", "-t", tag, image]);
  }
}
