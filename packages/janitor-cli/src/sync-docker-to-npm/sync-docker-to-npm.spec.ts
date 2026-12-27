import { beforeEach, describe, expect, it } from "vitest";
import { mock, type MockProxy } from "vitest-mock-extended";

import type { IZContainerTag } from "../container/container-tag.mjs";
import { ZContainerTagBuilder } from "../container/container-tag.mjs";
import type { IZContainerTagsService } from "../container/container-tags-service.mjs";
import type { IZDockerOperations } from "../docker/docker-operations.mjs";
import { ZNpmPackageBuilder } from "../npm/npm-package.mjs";
import type { IZNpmPackagesService } from "../npm/npm-packages-service.mjs";
import type { IZSyncDockerToNpmOptions } from "./sync-docker-to-npm.mjs";
import { ZSyncDockerToNpm } from "./sync-docker-to-npm.mjs";

describe("ZSyncDockerToNpm", () => {
  const pkg = "@zthun/janitor-cli";
  const user = "SomeFakeUser";
  const pass = "S0m3-f@ke-pa$$w0rd";
  const container = "zthun/janitor-cli";

  const options: IZSyncDockerToNpmOptions = { pkg, user, pass };

  const npmPackage = new ZNpmPackageBuilder()
    .distTag("latest", "12.3.0")
    .version("12.2.5")
    .version("12.3.0")
    .build();

  /**
   * Tags where the latest version, 12.3.0, has already been published but
   * the latest dist tag still points at the old 12.2.5 image.
   */
  const outdatedTags: IZContainerTag[] = [
    new ZContainerTagBuilder().name("12.2.5").image("sha256:aaa111").build(),
    new ZContainerTagBuilder().name("12.3.0").image("sha256:ccc333").build(),
    new ZContainerTagBuilder().name("latest").image("sha256:aaa111").build(),
  ];

  /**
   * Tags where every npm version and dist tag already matches dockerhub.
   */
  const matchingTags: IZContainerTag[] = [
    new ZContainerTagBuilder().name("12.2.5").image("sha256:aaa111").build(),
    new ZContainerTagBuilder().name("12.3.0").image("sha256:bbb222").build(),
    new ZContainerTagBuilder().name("latest").image("sha256:bbb222").build(),
  ];

  let logger: MockProxy<Console>;
  let docker: MockProxy<IZDockerOperations>;
  let tags: MockProxy<IZContainerTagsService>;
  let npm: MockProxy<IZNpmPackagesService>;

  beforeEach(() => {
    logger = mock<Console>();

    docker = mock<IZDockerOperations>();
    docker.login.mockResolvedValue();
    docker.create.mockResolvedValue();
    docker.build.mockResolvedValue();
    docker.tag.mockResolvedValue();

    tags = mock<IZContainerTagsService>();
    tags.list.mockResolvedValue([]);

    npm = mock<IZNpmPackagesService>();
    npm.get.mockResolvedValue(npmPackage);
  });

  const createTestTarget = () =>
    new ZSyncDockerToNpm(logger, docker, tags, npm);

  describe("Failed to sync", () => {
    it("should return 1 if the package is not scoped and no container is provided", async () => {
      // Arrange.
      const pkg = "janitor-cli";
      const unscoped: IZSyncDockerToNpmOptions = { ...options, pkg };
      const target = createTestTarget();

      // Act.
      const actual = await target.run(unscoped);

      // Assert.
      expect(actual).toEqual(1);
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
    });

    it("should return 1 if the build context fails to create", async () => {
      // Arrange.
      const error = new Error("docker buildx create failed");
      docker.create.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
      expect(docker.build).not.toHaveBeenCalled();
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
    });
  });

  describe("Success", () => {
    it("should login to docker with the given user and pass values", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.login).toHaveBeenCalledWith(user, pass);
    });

    it("should create the build context before any builds happen", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.create.mock.invocationCallOrder[0]).toBeLessThan(
        docker.build.mock.invocationCallOrder[0],
      );
    });

    it("should return 0 upon success", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(0);
    });

    it("should publish every npm version to dockerhub when there are no existing containers", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.2.5" }),
      );
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.3.0" }),
      );
    });

    it("should not touch docker on a dry run", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      await target.run({ ...options, dryRun: true });

      // Assert.
      expect(docker.login).not.toHaveBeenCalled();
      expect(docker.create).not.toHaveBeenCalled();
      expect(docker.build).not.toHaveBeenCalled();
      expect(docker.tag).not.toHaveBeenCalled();
    });

    it("should only publish the versions missing from dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue([
        new ZContainerTagBuilder()
          .name("12.2.5")
          .image("sha256:aaa111")
          .build(),
      ]);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.build).toHaveBeenCalledTimes(1);
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.3.0" }),
      );
      expect(docker.build).not.toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.2.5" }),
      );
    });

    it("should create the latest dist tag when it is missing from dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue([
        new ZContainerTagBuilder()
          .name("12.2.5")
          .image("sha256:aaa111")
          .build(),
      ]);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
    });

    it("should update the latest dist tag when its version is being built in this run", async () => {
      // Arrange.
      tags.list.mockResolvedValue([
        new ZContainerTagBuilder()
          .name("12.2.5")
          .image("sha256:aaa111")
          .build(),
        new ZContainerTagBuilder()
          .name("latest")
          .image("sha256:aaa111")
          .build(),
      ]);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.build).toHaveBeenCalledTimes(1);
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
    });

    it("should not publish anything when every version and dist tag already matches dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue(matchingTags);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.build).not.toHaveBeenCalled();
      expect(docker.tag).not.toHaveBeenCalled();
    });

    it("should re-tag the dist tag when its version does not match dockerhub", async () => {
      // Arrange.
      tags.list.mockResolvedValue(outdatedTags);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
    });

    it("should use the container option when the package is not scoped", async () => {
      // Arrange.
      const unscoped: IZSyncDockerToNpmOptions = {
        ...options,
        pkg: "janitor-cli",
        container,
      };
      const target = createTestTarget();

      // Act.
      await target.run(unscoped);

      // Assert.
      expect(docker.build).toHaveBeenCalledTimes(2);
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.2.5" }),
      );
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.3.0" }),
      );
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
    });
  });

  describe("Prereleases", () => {
    /**
     * A package with a stable 12.3.0 release, a prerelease 12.4.0-beta.1,
     * and a beta dist-tag pointing at the prerelease.
     */
    const npmPackageWithPrerelease = new ZNpmPackageBuilder()
      .distTag("latest", "12.3.0")
      .distTag("beta", "12.4.0-beta.1")
      .version("12.3.0")
      .version("12.4.0-beta.1")
      .build();

    /**
     * Tags where 12.3.0 matches the latest dist tag target, but the latest
     * dist tag is out of date and the beta dist tag points at a prerelease.
     */
    const mixedTags: IZContainerTag[] = [
      new ZContainerTagBuilder().name("12.3.0").image("sha256:bbb222").build(),
      new ZContainerTagBuilder().name("latest").image("sha256:ccc444").build(),
      new ZContainerTagBuilder().name("beta").image("sha256:aaa111").build(),
      new ZContainerTagBuilder()
        .name("12.4.0-beta.1")
        .image("sha256:bbb222")
        .build(),
    ];

    it("should not publish prerelease versions by default", async () => {
      // Arrange.
      npm.get.mockResolvedValue(npmPackageWithPrerelease);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.3.0" }),
      );
      expect(docker.build).not.toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.4.0-beta.1" }),
      );
    });

    it("should publish prerelease versions when includePrereleases is set", async () => {
      // Arrange.
      npm.get.mockResolvedValue(npmPackageWithPrerelease);
      const target = createTestTarget();

      // Act.
      await target.run({ ...options, includePrereleases: true });

      // Assert.
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.3.0" }),
      );
      expect(docker.build).toHaveBeenCalledWith(
        "zthun/janitor-cli",
        expect.objectContaining({ version: "12.4.0-beta.1" }),
      );
    });

    it("should not re-tag a dist-tag that points at a prerelease version", async () => {
      // Arrange.
      npm.get.mockResolvedValue(npmPackageWithPrerelease);
      tags.list.mockResolvedValue(mixedTags);
      const target = createTestTarget();

      // Act.
      await target.run(options);

      // Assert.
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.3.0",
        "zthun/janitor-cli:latest",
      );
      expect(docker.tag).not.toHaveBeenCalledWith(
        "zthun/janitor-cli:12.4.0-beta.1",
        "zthun/janitor-cli:beta",
      );
    });

    it("should re-tag a dist-tag that points at a prerelease version when includePrereleases is set", async () => {
      // Arrange.
      npm.get.mockResolvedValue(npmPackageWithPrerelease);
      tags.list.mockResolvedValue(mixedTags);
      const target = createTestTarget();

      // Act.
      await target.run({ ...options, includePrereleases: true });

      // Assert.
      expect(docker.tag).toHaveBeenCalledWith(
        "zthun/janitor-cli:12.4.0-beta.1",
        "zthun/janitor-cli:beta",
      );
    });
  });
});
