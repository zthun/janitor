import type { ChildProcess } from "node:child_process";
import { spawn } from "node:child_process";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IZDockerBuildOptions } from "./docker-operations.mjs";
import { ZDockerOperationsCli } from "./docker-operations-cli.mjs";

vi.mock("node:child_process", () => ({
  spawn: vi.fn(),
}));

const mockedSpawn = vi.mocked(spawn);

describe("ZDockerOperationsCli", () => {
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

  describe("create", () => {
    it("should switch to the existing build context when one with the name already exists", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.create();
      close(0);
      await promise;

      // Assert.
      expect(mockedSpawn).toHaveBeenCalledExactlyOnceWith(
        "docker",
        ["buildx", "use", ZDockerOperationsCli.BuildXName],
        { stdio: "inherit" },
      );
    });

    it("should create the named build context when it does not exist yet", async () => {
      // Arrange.
      const use = createFakeChild();
      const create = createFakeChild();
      mockedSpawn
        .mockReturnValueOnce(use.child)
        .mockReturnValueOnce(create.child);
      const target = createTestTarget();

      // Act.
      const promise = target.create();
      use.close(1);
      await new Promise((r) => setTimeout(r, 500));
      create.close(0);
      await promise;

      // Assert.
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "buildx",
          "create",
          "--name",
          ZDockerOperationsCli.BuildXName,
          "--use",
        ],
        { stdio: "inherit" },
      );
    });

    it("should reject when the build context fails to create", async () => {
      // Arrange.
      const use = createFakeChild();
      const create = createFakeChild();
      mockedSpawn
        .mockReturnValueOnce(use.child)
        .mockReturnValueOnce(create.child);
      const target = createTestTarget();

      // Act.
      const promise = target.create();
      use.close(1);
      await new Promise((r) => setTimeout(r, 500));
      create.close(1);

      // Assert.
      await expect(promise).rejects.toThrow(Error);
    });
  });

  describe("build", () => {
    it("should invoke buildx to build the container for every platform and resolve on success", async () => {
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

      // Assert.
      await expect(promise).resolves.toBeUndefined();
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "buildx",
          "build",
          "--platform",
          "linux/amd64,linux/arm64",
          "--push",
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

    it("should invoke buildx with the target stage when one is provided", async () => {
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

      // Assert.
      await expect(promise).resolves.toBeUndefined();
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "buildx",
          "build",
          "--platform",
          "linux/amd64,linux/arm64",
          "--push",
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

    it("should reject when docker exits with a non zero code", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.build("zthun/janitor-cli");
      close(1);

      // Assert.
      await expect(promise).rejects.toThrow(
        "docker buildx build --platform linux/amd64,linux/arm64 --push --build-arg VERSION=latest -t zthun/janitor-cli:latest -f Dockerfile . exited with code 1.",
      );
    });

    it("should reject when the docker cli fails to spawn", async () => {
      // Arrange.
      const { child, error } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.build("zthun/janitor-cli");
      error(new Error("docker not found"));

      // Assert.
      await expect(promise).rejects.toThrow("docker not found");
    });
  });

  describe("login", () => {
    it("should invoke the docker cli with the credentials on stdin and resolve on success", async () => {
      // Arrange.
      const { child, stdin, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.login("SomeFakeUser", "S0m3-f@ke-pa$$w0rd");
      close(0);

      // Assert.
      await expect(promise).resolves.toBeUndefined();
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        ["login", "--username", "SomeFakeUser", "--password-stdin"],
        { stdio: ["pipe", "inherit", "inherit"] },
      );
      expect(stdin.end).toHaveBeenCalledWith("S0m3-f@ke-pa$$w0rd");
    });

    it("should reject when the login fails", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.login("SomeFakeUser", "S0m3-f@ke-pa$$w0rd");
      close(1);

      // Assert.
      await expect(promise).rejects.toThrow(
        "docker login --username SomeFakeUser --password-stdin exited with code 1.",
      );
    });
  });

  describe("tag", () => {
    it("should invoke buildx imagetools to tag the image and resolve on success", async () => {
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

      // Assert.
      await expect(promise).resolves.toBeUndefined();
      expect(mockedSpawn).toHaveBeenCalledWith(
        "docker",
        [
          "buildx",
          "imagetools",
          "create",
          "-t",
          "zthun/janitor-cli:latest",
          "zthun/janitor-cli:12.3.0",
        ],
        { stdio: "inherit" },
      );
    });

    it("should reject when the tag fails", async () => {
      // Arrange.
      const { child, close } = createFakeChild();
      mockedSpawn.mockReturnValue(child);
      const target = createTestTarget();

      // Act.
      const promise = target.tag(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
      close(1);

      // Assert.
      await expect(promise).rejects.toThrow(
        "docker buildx imagetools create -t zthun/janitor-cli:latest zthun/janitor-cli:12.3.0 exited with code 1.",
      );
    });
  });
});
