import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { ZCirclePageBuilder } from "./circle-ci-page.mjs";
import type { IZCircleWorkflow } from "./circle-ci-workflow.mjs";
import {
  ZCircleWorkflowBuilder,
  ZCircleWorkflowRunning,
  ZCircleWorkflowSuccess,
} from "./circle-ci-workflow.mjs";
import { ZCircleCiWorkflowService } from "./circle-ci-workflow-service.mjs";

describe("ZCircleCiWorkflowService", () => {
  const token = "MOCK-CIRCLE-TOKEN";

  const workflow = new ZCircleWorkflowBuilder()
    .id("workflow-42")
    .name("build")
    .pipelineId("42")
    .status(ZCircleWorkflowSuccess.Success)
    .build();

  const runningWorkflow = new ZCircleWorkflowBuilder()
    .id("workflow-42")
    .name("build")
    .pipelineId("42")
    .status(ZCircleWorkflowRunning.Running)
    .build();

  const workflowPage = new ZCirclePageBuilder<IZCircleWorkflow>()
    .items([workflow])
    .build();

  const pagedWorkflowPage = new ZCirclePageBuilder<IZCircleWorkflow>()
    .items([workflow])
    .nextPageToken("page-2")
    .build();

  const runningWorkflowPage = new ZCirclePageBuilder<IZCircleWorkflow>()
    .items([runningWorkflow])
    .nextPageToken("page-2")
    .build();

  const server = setupServer(
    http.get("https://circleci.com/api/v2/pipeline/42/workflow", () =>
      HttpResponse.json(workflowPage),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/paged/workflow",
      ({ request }) => {
        const pageToken = new URL(request.url).searchParams.get("page-token");

        return pageToken
          ? HttpResponse.json(workflowPage)
          : HttpResponse.json(pagedWorkflowPage);
      },
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/errored-page/workflow",
      ({ request }) => {
        const pageToken = new URL(request.url).searchParams.get("page-token");

        return pageToken
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json(runningWorkflowPage);
      },
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/missing/workflow",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/empty/workflow", () =>
      HttpResponse.json(new ZCirclePageBuilder<IZCircleWorkflow>().build()),
    ),
    http.get("https://circleci.com/api/v2/pipeline/null/workflow", () =>
      HttpResponse.json(null),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/errored/workflow",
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

  const createTestTarget = () => new ZCircleCiWorkflowService();

  it("should retrieve all workflows for the pipeline", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("42", token);

    // Assert.
    expect(actual).toEqual([workflow]);
  });

  it("should aggregate all pages of workflows", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("paged", token);

    // Assert.
    expect(actual).toEqual([workflow, workflow]);
  });

  it("should return an empty list if the pipeline is not available yet", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("missing", token);

    // Assert.
    expect(actual).toEqual([]);
  });

  it("should return an empty list if the pipeline has no workflows", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("empty", token);

    // Assert.
    expect(actual).toEqual([]);
  });

  it("should return an empty list if the response does not include any items", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("null", token);

    // Assert.
    expect(actual).toEqual([]);
  });

  it("should throw if the API returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.get("errored", token);

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });

  it("should throw if a subsequent page returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.get("errored-page", token);

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });
});
