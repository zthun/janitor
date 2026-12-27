import type { StringValue } from "ms";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mock, type MockProxy } from "vitest-mock-extended";

import {
  ZCirclePipelineBuilder,
  ZCirclePipelineState,
} from "../circle-ci/circle-ci-pipeline.mjs";
import type { IZCircleCiPipelineService } from "../circle-ci/circle-ci-pipeline-service.mjs";
import type { ZCircleWorkflowStatus } from "../circle-ci/circle-ci-workflow.mjs";
import {
  ZCircleWorkflowBuilder,
  ZCircleWorkflowFailed,
  ZCircleWorkflowRunning,
  ZCircleWorkflowSuccess,
} from "../circle-ci/circle-ci-workflow.mjs";
import type { IZCircleCiWorkflowService } from "../circle-ci/circle-ci-workflow-service.mjs";
import type { IZRunCirclePipelineOptions } from "./run-circle-pipeline.mjs";
import { ZRunCirclePipeline } from "./run-circle-pipeline.mjs";

describe("ZRunCirclePipeline", () => {
  const options: IZRunCirclePipelineOptions = {
    org: "zthun",
    project: "janitor",
    token: "MOCK-CIRCLE-TOKEN",
  };

  const pipeline = new ZCirclePipelineBuilder()
    .id("42")
    .state(ZCirclePipelineState.Pending)
    .build();

  const workflow = (status: ZCircleWorkflowStatus) =>
    new ZCircleWorkflowBuilder()
      .id("workflow-42")
      .name("build")
      .pipelineId("42")
      .status(status)
      .build();

  let logger: MockProxy<Console>;
  let pipelines: MockProxy<IZCircleCiPipelineService>;
  let workflows: MockProxy<IZCircleCiWorkflowService>;

  beforeEach(() => {
    logger = mock<Console>();

    pipelines = mock<IZCircleCiPipelineService>();
    pipelines.create.mockResolvedValue(pipeline);
    pipelines.get.mockResolvedValue(pipeline);

    workflows = mock<IZCircleCiWorkflowService>();
    workflows.get.mockResolvedValue([]);
  });

  const createTestTarget = () =>
    new ZRunCirclePipeline(logger, pipelines, workflows);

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

    it("should return 1 if the pipeline service fails to trigger the pipeline", async () => {
      // Arrange.
      const error = new Error("failed to trigger the CircleCI pipeline");
      pipelines.create.mockRejectedValue(error);
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the pipeline service responds with a pipeline that has no id", async () => {
      // Arrange.
      pipelines.create.mockResolvedValue(
        new ZCirclePipelineBuilder()
          .id("")
          .state(ZCirclePipelineState.Created)
          .build(),
      );
      const target = createTestTarget();

      // Act.
      const actual = await target.run(options);

      // Assert.
      expect(actual).toEqual(1);
    });

    it("should return 1 if the pipeline service responds with null", async () => {
      // Arrange.
      pipelines.create.mockResolvedValue(null);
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
      expect(workflows.get).not.toHaveBeenCalled();
      expect(pipelines.get).not.toHaveBeenCalled();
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
      workflows.get.mockResolvedValue([
        workflow(ZCircleWorkflowSuccess.Success),
        workflow(ZCircleWorkflowSuccess.NotRun),
      ]);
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
      workflows.get.mockResolvedValue([
        workflow(ZCircleWorkflowSuccess.Success),
        workflow(ZCircleWorkflowFailed.Failed),
      ]);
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
      workflows.get.mockResolvedValue([
        workflow(ZCircleWorkflowSuccess.Success),
        workflow(ZCircleWorkflowFailed.Canceled),
      ]);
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

    it("should return 1 if the workflow service fails", async () => {
      // Arrange.
      const error = new Error("failed to query the CircleCI workflows");
      workflows.get.mockRejectedValue(error);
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

    it("should return 1 if the pipeline service fails while the workflows are being created", async () => {
      // Arrange.
      const error = new Error("failed to query the CircleCI pipeline");
      pipelines.get.mockRejectedValue(error);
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
      workflows.get
        .mockResolvedValueOnce([])
        .mockResolvedValue([workflow(ZCircleWorkflowSuccess.Success)]);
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
      expect(workflows.get).toHaveBeenCalledTimes(2);
    });

    it("should keep polling if the pipeline is not available yet", async () => {
      // Arrange.
      workflows.get
        .mockResolvedValueOnce([])
        .mockResolvedValue([workflow(ZCircleWorkflowSuccess.Success)]);
      pipelines.get.mockResolvedValueOnce(null);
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
      expect(pipelines.get).toHaveBeenCalledTimes(1);
    });

    it("should return 1 if the execution does not complete within the given wait time", async () => {
      // Arrange.
      workflows.get.mockResolvedValue([
        workflow(ZCircleWorkflowRunning.Running),
      ]);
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
      pipelines.get.mockResolvedValue(
        new ZCirclePipelineBuilder()
          .id("42")
          .state(ZCirclePipelineState.Errored)
          .build(),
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
