import type { StringValue } from "ms";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { Agent, setGlobalDispatcher } from "undici";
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
    http.get("https://circleci.com/api/v2/pipeline/49", () =>
      HttpResponse.json({ id: "49", state: "pending" }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/50/workflow", () =>
      HttpResponse.json({ items: [] }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/50", () =>
      HttpResponse.json({ id: "50", state: "errored" }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/52/workflow", () =>
      HttpResponse.json({ items: [] }),
    ),
    http.get(
      "https://circleci.com/api/v2/pipeline/52",
      () => new HttpResponse(null, { status: 500 }),
    ),
    http.get("https://circleci.com/api/v2/pipeline/53/workflow", () =>
      HttpResponse.json(null),
    ),
    http.get("https://circleci.com/api/v2/pipeline/53", () =>
      HttpResponse.json({ id: "53", state: "pending" }),
    ),
  );

  beforeAll(() => {
    server.listen();
  });

  // Note that each test installs a fresh undici dispatcher so that the
  // tests never share a connection pool.  Advancing fake timers while the
  // mocked sockets are alive corrupts the pooled connections that msw
  // established, and a later test that reuses one of those connections
  // hangs forever.
  beforeEach(() => {
    setGlobalDispatcher(new Agent());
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

    it("should keep polling if the workflow response returns a 404 while the pipeline is being created", async () => {
      // Arrange.
      let workflowCalls = 0;
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 57 }),
        ),
        http.get("https://circleci.com/api/v2/pipeline/57/workflow", () => {
          workflowCalls += 1;
          return workflowCalls <= 1
            ? new HttpResponse(null, { status: 404 })
            : HttpResponse.json({ items: [{ status: "success" }] });
        }),
        http.get("https://circleci.com/api/v2/pipeline/57", () =>
          HttpResponse.json({ id: "57", state: "pending" }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const promise = target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });
      await vi.advanceTimersByTimeAsync(10 * 1000 + 1000);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(0);
      expect(workflowCalls).toEqual(2);
    });

    it("should keep polling if the pipeline state response returns a 404 while the pipeline is being created", async () => {
      // Arrange.
      let workflowCalls = 0;
      let pipelineCalls = 0;
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 58 }),
        ),
        http.get("https://circleci.com/api/v2/pipeline/58/workflow", () => {
          workflowCalls += 1;
          return workflowCalls <= 1
            ? HttpResponse.json({ items: [] })
            : HttpResponse.json({ items: [{ status: "success" }] });
        }),
        http.get("https://circleci.com/api/v2/pipeline/58", () => {
          pipelineCalls += 1;
          return pipelineCalls <= 1
            ? new HttpResponse(null, { status: 404 })
            : HttpResponse.json({ id: "58", state: "pending" });
        }),
      );
      const target = createTestTarget();

      // Act.
      const promise = target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });
      await vi.advanceTimersByTimeAsync(10 * 1000 + 1000);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(0);
      expect(pipelineCalls).toEqual(1);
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

    it("should return 1 if the pipeline does not have any workflow within the wait time", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 49 }),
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

    it("should return 1 if the pipeline errors while the workflows are being created", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 50 }),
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

    it("should keep polling while the workflows are being created and return 0 once they all succeed", async () => {
      // Arrange.
      let workflowCalls = 0;
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 51 }),
        ),
        http.get("https://circleci.com/api/v2/pipeline/51/workflow", () => {
          workflowCalls += 1;
          return workflowCalls <= 1
            ? HttpResponse.json({ items: [] })
            : HttpResponse.json({ items: [{ status: "success" }] });
        }),
        http.get("https://circleci.com/api/v2/pipeline/51", () =>
          HttpResponse.json({ id: "51", state: "pending" }),
        ),
      );
      const target = createTestTarget();

      // Act.
      const promise = target.run({
        ...options,
        wait: "15m",
        interval: "10s",
      });
      await vi.advanceTimersByTimeAsync(10 * 1000 + 1000);
      const actual = await promise;

      // Assert.
      expect(actual).toEqual(0);
    });

    it("should return 1 if the pipeline state response does not return a 200 status code", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 52 }),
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

    it("should keep polling if the workflows response does not include any items", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 53 }),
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

    it("should return 1 if a subsequent page contains a failed workflow", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 54 }),
        ),
        http.get(
          "https://circleci.com/api/v2/pipeline/54/workflow",
          ({ request }) => {
            const pageToken = new URL(request.url).searchParams.get(
              "page-token",
            );
            return pageToken
              ? HttpResponse.json({ items: [{ status: "failed" }] })
              : HttpResponse.json({
                  items: [{ status: "success" }],
                  next_page_token: "page-2",
                });
          },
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

    it("should return 0 if all pages of workflows have succeeded", async () => {
      // Arrange.
      let workflowCalls = 0;
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 55 }),
        ),
        http.get(
          "https://circleci.com/api/v2/pipeline/55/workflow",
          ({ request }) => {
            workflowCalls += 1;
            const pageToken = new URL(request.url).searchParams.get(
              "page-token",
            );
            return pageToken
              ? HttpResponse.json({ items: [{ status: "success" }] })
              : HttpResponse.json({
                  items: [{ status: "success" }],
                  next_page_token: "page-2",
                });
          },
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
      expect(workflowCalls).toEqual(2);
    });

    it("should return 1 if a subsequent page does not return a 200 status code", async () => {
      // Arrange.
      server.use(
        http.post(
          "https://circleci.com/api/v2/project/gh/zthun/janitor/pipeline",
          () => HttpResponse.json({ id: 56 }),
        ),
        http.get(
          "https://circleci.com/api/v2/pipeline/56/workflow",
          ({ request }) => {
            const pageToken = new URL(request.url).searchParams.get(
              "page-token",
            );
            return pageToken
              ? new HttpResponse(null, { status: 500 })
              : HttpResponse.json({
                  items: [{ status: "running" }],
                  next_page_token: "page-2",
                });
          },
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
  });
});
