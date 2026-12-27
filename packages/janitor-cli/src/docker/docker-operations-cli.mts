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
   * The name of the buildx builder used for multi-platform builds.
   */
  public static readonly BuildXName = "buildx-janitor-cli";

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
   * @inheritdoc
   */
  public login(user: string, pass: string): Promise<void> {
    return this._run(["login", "--username", user, "--password-stdin"], pass);
  }

  /**
   * @inheritdoc
   */
  public async create(): Promise<void> {
    const { BuildXName } = ZDockerOperationsCli;

    try {
      await this._run(["buildx", "use", BuildXName]);
    } catch {
      // Driver container driver does not exist yet and should be created.
      await this._run(["buildx", "create", "--name", BuildXName, "--use"]);
    }
  }

  /**
   * @inheritdoc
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
   * @inheritdoc
   */
  public tag(image: string, tag: string): Promise<void> {
    return this._run(["buildx", "imagetools", "create", "-t", tag, image]);
  }
}
