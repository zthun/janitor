import type { StringValue } from "ms";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { mock } from "vitest-mock-extended";

import type { IZRunCirclePipelineOptions } from "./run-circle-pipeline.mjs";
import { ZRunCirclePipeline } from "./run-circle-pipeline.mjs";

describe("ZRunCirclePipeline", () => {
  const options: IZRunCirclePipelineOptions = {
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
    http.post(
      "https://circleci.com/api/v2/project/gh/zthun/helpful/pipeline",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/42/workflow", () =>
      HttpResponse.json({ items: [{ status: "success" }] }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/43/workflow", () =>
      HttpResponse.json({
        items: [{ status: "success" }, { status: "failed" }],
      }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/44/workflow", () =>
      HttpResponse.json({
        items: [{ status: "success" }, { status: "not_run" }],
      }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/45/workflow", () =>
      HttpResponse.json({
        items: [{ status: "success" }, { status: "canceled" }],
      }),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/47/workflow",
      () => new HttpResponse(null, { status: 500 }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/48/workflow", () =>
      HttpResponse.json({
        items: [{ status: "running" }],
      }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/49/workflow", () =>
      HttpResponse.json({ items: [] }),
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

  const createTestTarget = () => {
    return new ZRunCirclePipeline(logger);
  };

  describe("Failed to create pipeline run", () => {
    it("should return 1 if the token is falsy", async () => {
      // Arrange.
      const missing: IZRunCirclePipelineOptions = { ...options, token: "" };
      const target = createTestTarget();

      // Act.
      const actual = await target.run(missing);

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the response to run the pipeline returns a non ok status", async () => {
      // Arrange.
      const target = createTestTarget();
      const notfound: IZRunCirclePipelineOptions = {
        ...options,
        project: "helpful",
      };

      // Act.
      const actual = await target.run(notfound);

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the server responds with a pipeline that has no id", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({}),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the server responds with null json", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json(null),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
    });
  });

  describe("Success - fire and forget", () => {
    it("should return 0 if the pipeline was created and there is no wait", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(0);
    });

    it("should return 0 if the pipeline was created and the wait is not a valid ms duration", async () => {
      // Arrange.
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "garbage" as StringValue,
        interval: "garbage" as StringValue,
      });

      // Assert.
      expect(actual).toEqual(0);
    });
  });

  describe("Create pipeline and wait", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should return 0 if all workflows are in the success or not run state", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 44 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });

      // Assert.
      expect(actual).toEqual(0);
    });

    it("should return 1 if any workflow is in the failed state", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 43 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if any workflow is in the canceled state", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 45 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the workflow response does not return a 200 status code", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 47 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the execution does not complete within the given wait time", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 48 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const promise = target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });
      await vi.advanceTimersByTimeAsync(15 * 60 * 1000 + 1000);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 0 if the pipeline does not have any workflow", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 49 }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });

      // Assert.
      expect(actual).toEqual(0);
    });
  });
});
