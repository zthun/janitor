import { describe, expect, it } from "vitest";
import { mock } from "vitest-mock-extended";

import type { IZRunCirclePipeline } from "./run-circle-pipeline.mjs";
import { ZRunCirclePipeline } from "./run-circle-pipeline.mjs";

describe("ZPublishCircleRelease", () => {
  const options: IZRunCirclePipeline = {
    org: "zthun",
    project: "janitor",
    token: "MOCK-CIRCLE-TOKEN",
  };

  const logger: Console = mock<Console>();

  const createTestTarget = () => {
    return new ZRunCirclePipeline(logger);
  };

  it("should return 0 if the release was successfully published", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.run(options);

    // Assert.
    expect(actual).toEqual(0);
  });
});
