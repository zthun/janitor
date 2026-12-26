import { spawn } from "node:child_process";

import type {
  IZDockerBuildOptions,
  IZDockerOperations,
} from "./docker-operations.mjs";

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
