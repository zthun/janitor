import type { ChildProcess } from "node:child_process";
import { spawn } from "node:child_process";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IZDockerBuildOptions } from "./docker-operations.mjs";
import { ZDockerOperationsCli } from "./docker-operations-cli.mjs";

vi.mock("node:child_process", () => ({
  spawn: vi.fn(),
}));

const mockedSpawn = vi.mocked(spawn);

describe("ZDockerCli", () => {
  const createTestTarget = () => new ZDockerOperationsCli();

  /**
   * Creates a fake child process that captures the close and error callbacks
   * so that tests can emit them after the command runs.
   */
  const createFakeChild = () => {
    let onClose: ((code: number | null) => void) | undefined = undefined;
    let onError: ((error: Error) => void) | undefined = undefined;

    const stdin = { end: vi.fn() };
    const child = {
      stdin,
      on: vi.fn((event: string, callback: (...args: unknown[]) => void) => {
        if (event === "close") {
          onClose = callback;
        }

        if (event === "error") {
          onError = callback;
        }
      }),
    };

    return {
      child: child as unknown as ChildProcess,
      stdin,
      close: (code: number | null) => onClose?.(code),
      error: (error: Error) => onError?.(error),
    };
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe("build", () => {
    it("should invoke the docker cli with the version build argument and resolve true on success", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();
      const options: IZDockerBuildOptions = {
        version: "12.3.0",
        file: "dockerfile.janitor-cli",
      };

      // Act.
      const promise = target.build("zthun/janitor-cli", options);
      close(0);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(true);
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "build",
          "--build-arg",
          "VERSION=12.3.0",
          "-t",
          "zthun/janitor-cli:12.3.0",
          "-f",
          "dockerfile.janitor-cli",
          ".",
        ],
        { stdio: "inherit" },
      );
    });

    it("should invoke the docker cli with the target stage when one is provided", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();
      const options: IZDockerBuildOptions = {
        version: "12.3.0",
        target: "janitor-cli",
      };

      // Act.
      const promise = target.build("zthun/janitor-cli", options);
      close(0);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(true);
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "build",
          "--build-arg",
          "VERSION=12.3.0",
          "-t",
          "zthun/janitor-cli:12.3.0",
          "--target",
          "janitor-cli",
          "-f",
          "Dockerfile",
          ".",
        ],
        { stdio: "inherit" },
      );
    });

    it("should resolve false when docker exits with a non zero code", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.build("zthun/janitor-cli");
      close(1);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(false);
    });

    it("should resolve false when the docker cli fails to spawn", async () => {
      // Arrange.
      const { child, error } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.build("zthun/janitor-cli");
      error(new Error("docker not found"));
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(false);
    });
  });

  describe("login", () => {
    it("should invoke the docker cli with the credentials on stdin", async () => {
      // Arrange.
      const { child, stdin, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.login("SomeFakeUser", "S0m3-f@ke-pa$$w0rd");
      close(0);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(true);
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        ["login", "--username", "SomeFakeUser", "--password-stdin"],
        { stdio: ["pipe", "inherit", "inherit"] },
      );
      expect(stdin.end).toHaveBeenCalledWith("S0m3-f@ke-pa$$w0rd");
    });

    it("should resolve false when the login fails", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.login("SomeFakeUser", "S0m3-f@ke-pa$$w0rd");
      close(1);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(false);
    });
  });

  describe("tag", () => {
    it("should invoke the docker cli to tag the image", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.tag(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
      close(0);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(true);
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        ["tag", "zthun/janitor-cli:12.3.0", "zthun/janitor-cli:latest"],
        { stdio: "inherit" },
      );
    });
  });

  describe("push", () => {
    it("should invoke the docker cli to push the image", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.push("zthun/janitor-cli:12.3.0");
      close(0);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(true);
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        ["push", "zthun/janitor-cli:12.3.0"],
        { stdio: "inherit" },
      );
    });
  });
});
