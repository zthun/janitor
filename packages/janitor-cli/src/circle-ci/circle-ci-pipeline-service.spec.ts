import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  ZCirclePipelineBuilder,
  ZCirclePipelineState,
} from "./circle-ci-pipeline.mjs";
import { ZCircleCiPipelineService } from "./circle-ci-pipeline-service.mjs";

describe("ZCircleCiPipelineService", () => {
  const token = "MOCK-CIRCLE-TOKEN";

  const createdPipeline = new ZCirclePipelineBuilder()
    .id("42")
    .state(ZCirclePipelineState.Created)
    .build();

  const pendingPipeline = new ZCirclePipelineBuilder()
    .id("42")
    .state(ZCirclePipelineState.Pending)
    .build();

  const server = setupServer(
    http.post(
      "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
      () => HttpResponse.json(createdPipeline),
    ),
    http.post(
      "https://circleci.com/api/v2/project/gh/zthun/helpful/pipeline",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.post(
      "https://circleci.com/api/v2/project/gh/zthun/empty/pipeline",
      () => HttpResponse.json(null),
    ),
    http.get("https://circleci.com/api/v2/pipeline/42", () =>
      HttpResponse.json(pendingPipeline),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/missing",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/errored",
      () => new HttpResponse(null, { status: 500 }),
    ),
  );

  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  const createTestTarget = () => new ZCircleCiPipelineService();

  it("should trigger a pipeline for the project on the branch", async () => {
    // Arrange.
    let body: { branch?: string } | undefined = undefined;
    server.use(
      http.post(
        "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
        async ({ request }) => {
          body = (await request.json()) as { branch?: string };
          return HttpResponse.json(createdPipeline);
        },
      ),
    );
    const target = createTestTarget();

    // Act.
    const actual = await target.create("zthun", "janitor", token, "latest");

    // Assert.
    expect(actual).toEqual(createdPipeline);
    expect(body).toEqual({ branch: "latest" });
  });

  it("should throw if the pipeline could not be triggered", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.create("zthun", "helpful", token, "main");

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });

  it("should resolve with null if the API does not return a pipeline document", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.create("zthun", "empty", token, "main");

    // Assert.
    expect(actual).toBeNull();
  });

  it("should retrieve the pipeline by id", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("42", token);

    // Assert.
    expect(actual).toEqual(pendingPipeline);
  });

  it("should return null if the pipeline is not available yet", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("missing", token);

    // Assert.
    expect(actual).toBeNull();
  });

  it("should throw if the API returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.get("errored", token);

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });
});
