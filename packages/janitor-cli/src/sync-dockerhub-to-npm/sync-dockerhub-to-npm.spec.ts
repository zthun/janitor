import { describe, expect, it } from "vitest";
import { mock } from "vitest-mock-extended";

import { ZSyncDockerHubToNpm } from "./sync-dockerhub-to-npm.mjs";

describe("ZSyncDockerHubToNpm", () => {
  const pkg = "@zthun/janitor-cli";
  const user = "SomeFakeUser";
  const pass = "S0m3-f@ke-pa$$w0rd";

  const logger = mock<Console>();

  const createTestTarget = () => new ZSyncDockerHubToNpm(logger);

  describe("Success", () => {
    it("should return 0 if the sync was successful", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run({ pkg, user, pass });

      // Assert.
      expect(actual).toEqual(0);
    });
  });
});
