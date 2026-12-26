import { beforeEach, describe, expect, it } from "vitest";
import { mock, type MockProxy } from "vitest-mock-extended";

import type { IZDockerOperations } from "../ docker/docker-operations.mjs";
import type { IZContainerTag } from "../container/container-tag.mjs";
import type { IZContainerTagsService } from "../container/container-tags-service.mjs";
import type { IZNpmPackage } from "../npm/npm-package.mjs";
import type { IZNpmPackagesService } from "../npm/npm-packages-service.mjs";
import type { IZSyncDockerHubToNpmOptions } from "./sync-dockerhub-to-npm.mjs";
import { ZSyncDockerHubToNpm } from "./sync-dockerhub-to-npm.mjs";

describe("ZSyncDockerHubToNpm", () => {
  const pkg = "@zthun/janitor-cli";
  const user = "SomeFakeUser";
  const pass = "S0m3-f@ke-pa$$w0rd";
  const container = "zthun/janitor-cli";

  const options: IZSyncDockerHubToNpmOptions = { pkg, user, pass };

  const npmPackage: IZNpmPackage = {
    "dist-tags": { latest: "12.3.0" },
    versions: { "12.2.5": {}, "12.3.0": {} },
  };

  /**
   * Tags where the latest version, 12.3.0, has already been published but
   * the latest dist tag still points at the old 12.2.5 image.
   */
  const outdatedTags: IZContainerTag[] = [
    { name: "12.2.5", images: [{ digest: "sha256:aaa111" }] },
    { name: "12.3.0", images: [{ digest: "sha256:ccc333" }] },
    { name: "latest", images: [{ digest: "sha256:aaa111" }] },
  ];

  /**
   * Tags where every npm version and dist tag already matches dockerhub.
   */
  const matchingTags: IZContainerTag[] = [
    { name: "12.2.5", images: [{ digest: "sha256:aaa111" }] },
    { name: "12.3.0", images: [{ digest: "sha256:bbb222" }] },
    { name: "latest", images: [{ digest: "sha256:bbb222" }] },
  ];

  let logger: MockProxy<Console>;
  let docker: MockProxy<IZDockerOperations>;
  let tags: MockProxy<IZContainerTagsService>;
  let npm: MockProxy<IZNpmPackagesService>;

  beforeEach(() => {
    logger = mock<Console>();
    docker = mock<IZDockerOperations>();
    docker.login.mockResolvedValue();
    docker.build.mockResolvedValue();
    docker.tag.mockResolvedValue();
    docker.push.mockResolvedValue();
    tags = mock<IZContainerTagsService>();
    tags.list.mockResolvedValue([]);
    npm = mock<IZNpmPackagesService>();
    npm.get.mockResolvedValue(npmPackage);
  });

  const createTestTarget = () =>
    new ZSyncDockerHubToNpm(logger, docker, tags, npm);

  describe("Failed to sync", () => {
    it("should return 1 if the package is not scoped and no container is provided", async () => {
      // Arrange.
      const unscoped: IZSyncDockerHubToNpmOptions = {
        ...options,
        pkg: "janitor-cli",
      };
      const target = createTestTarget();

      // Act.
      const actual = await target.run(unscoped);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalled();
    });

    it("should return 1 if the npm packages service fails", async () => {
      // Arrange.
      const error = new Error("npm registry request failed");
      npm.get.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });

    it("should return 1 if the container tags service fails", async () => {
      // Arrange.
      const error = new Error("dockerhub request failed");
      tags.list.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });

    it("should return 1 if the docker login fails", async () => {
      // Arrange.
      const error = new Error("docker login failed");
      docker.login.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });

    it("should return 1 if the container build fails", async () => {
      // Arrange.
      const error = new Error("docker build failed");
      docker.build.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });

    it("should return 1 if the container push fails", async () => {
      // Arrange.
      const error = new Error("docker push failed");
      docker.push.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });

    it("should return 1 if the container tag update fails", async () => {
      // Arrange.
      const error = new Error("docker tag failed");
      tags.list.mockResolvedValue(outdatedTags);
      docker.tag.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(logger.error).toHaveBeenCalledWith(error);
    });
  });

  describe("Success", () => {
    it("should publish every npm version to dockerhub when there are no existing containers", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(0);
      expect(docker.login).toHaveBeenCalledWith(user, pass);
      expect(docker.build).toHaveBeenCalledWith(container, {
        version: "12.2.5",
        target: undefined,
        file: "Dockerfile",
      });
      expect(docker.build).toHaveBeenCalledWith(container, {
        version: "12.3.0",
        target: undefined,
        file: "Dockerfile",
      });
      expect(docker.push).toHaveBeenCalledWith("zthun/janitor-cli:12.2.5");
      expect(docker.push).toHaveBeenCalledWith("zthun/janitor-cli:12.3.0");
    });

    it("should print every pending container and not touch docker on a dry run", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run({ ...options, dryRun: true });

      // Assert.
      expect(actual).toEqual(0);
      expect(logger.log).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.2.5 will be published to dockerhub",
      );
      expect(logger.log).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0 will be published to dockerhub",
      );
      expect(docker.login).not.toHaveBeenCalled();
      expect(docker.build).not.toHaveBeenCalled();
      expect(docker.tag).not.toHaveBeenCalled();
      expect(docker.push).not.toHaveBeenCalled();
    });

    it("should only publish the versions missing from dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue([
        { name: "12.2.5", images: [{ digest: "sha256:aaa111" }] },
      ]);
      const target = createTestTarget();

      // Act.
      const actual = await target.run({ ...options, dryRun: true });

      // Assert.
      expect(actual).toEqual(0);
      expect(logger.log).toHaveBeenCalledTimes(1);
      expect(logger.log).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0 will be published to dockerhub",
      );
      expect(docker.login).not.toHaveBeenCalled();
      expect(docker.build).not.toHaveBeenCalled();
      expect(docker.tag).not.toHaveBeenCalled();
      expect(docker.push).not.toHaveBeenCalled();
    });

    it("should not publish anything when every version and dist tag already matches dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue(matchingTags);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(0);
      expect(logger.log).not.toHaveBeenCalled();
      expect(docker.login).not.toHaveBeenCalled();
      expect(docker.build).not.toHaveBeenCalled();
      expect(docker.tag).not.toHaveBeenCalled();
      expect(docker.push).not.toHaveBeenCalled();
    });

    it("should re-tag the dist tag when its version does not match dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue(outdatedTags);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(0);
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
      expect(docker.push).toHaveBeenCalledWith("zthun/janitor-cli:latest");
    });

    it("should use the container option when the package is not scoped", async () => {
      // Arrange.
      const unscoped: IZSyncDockerHubToNpmOptions = {
        ...options,
        pkg: "janitor-cli",
        container,
      };
      const target = createTestTarget();

      // Act.
      const actual = await target.run({ ...unscoped, dryRun: true });

      // Assert.
      expect(actual).toEqual(0);
      expect(logger.log).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.2.5 will be published to dockerhub",
      );
      expect(logger.log).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0 will be published to dockerhub",
      );
    });
  });
});
