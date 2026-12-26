import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { mock } from "vitest-mock-extended";

import type { IZRunCirclePipeline } from "./run-circle-pipeline.mjs";
import { ZRunCirclePipeline } from "./run-circle-pipeline.mjs";

describe("ZRunCirclePipeline", () => {
  const options: IZRunCirclePipeline = {
    org: "zthun",
    project: "janitor",
    token: "MOCK-CIRCLE-TOKEN",
  };

  const logger: Console = mock<Console>();

  const server = setupServer(
    http.post(
      "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
      () => HttpResponse.json({ id: 42 }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/42/workflow", () =>
      HttpResponse.json({ items: [{ status: "success" }] }),
    ),
  );

  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  const createTestTarget = () => {
    return new ZRunCirclePipeline(logger);
  };

  it("should return 1 if the token is falsy", async () => {
    // Arrange.
    const missing: IZRunCirclePipeline = { ...options, token: "" };
    const target = createTestTarget();

    // Act.
    const actual = await target.run(missing);

    // Assert.
    expect(actual).toEqual(1);
  });

  it("should return 1 if the response to run the pipeline returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();
    const notfound: IZRunCirclePipeline = { ...options, project: "helpful" };

    // Act.
    const actual = await target.run(notfound);

    // Assert.
    expect(actual).toEqual(1);
  });

  it("should return 1 if the server responds with a pipeline that has no id", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.run(options);

    // Assert.
    expect(actual).toEqual(1);
  });

  it("should return 0 if the pipeline waits for a response and succeeds", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.run({
      ...options,
      wait: "15m",
      interval: "1ms",
    });

    // Assert.
    expect(actual).toEqual(0);
  });

  it("should return 0 if the pipeline was created and there is no wait", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.run(options);

    // Assert.
    expect(actual).toEqual(0);
  });
});
