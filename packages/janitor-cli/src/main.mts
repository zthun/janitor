#!/usr/bin/env node
import { Command } from "commander";

import { ZCircleCiPipelineService } from "./circle-ci/circle-ci-pipeline-service.mjs";
import { ZCircleCiWorkflowService } from "./circle-ci/circle-ci-workflow-service.mjs";
import { ZContainerTagsServiceDockerHub } from "./container/container-tags-service-docker-hub.mjs";
import { ZDockerOperationsCli } from "./docker/docker-operations-cli.mjs";
import { ZNpmPackagesServiceNpmjs } from "./npm/npm-packages-service-npmjs.mjs";
import { ZRunCirclePipeline } from "./run-circle-pipeline/run-circle-pipeline.mjs";
import { ZSyncDockerToNpm } from "./sync-docker-to-npm/sync-docker-to-npm.mjs";

const logger = console;
const application = new Command();

application
  .name("janitor")
  .description("Pipeline utilities for zthun scoped projects");

application
  .command("run-circle-pipeline")
  .description("Run a circle-ci pipeline for a project")
  .argument("<org>", "The organization that owns the project")
  .argument("<project>", "The name of the project")
  .option(
    "--wait <duration>",
    "How long to wait for the pipeline to complete, like 15m or 1h",
  )
  .option("--interval <duration>", "How often to poll while waiting, like 30s")
  .option(
    "--token <token>",
    "The CircleCI token, defaults to the CIRCLE_TOKEN environment variable",
  )
  .option("--branch <branch>", "The target branch.  Defaults to main")
  .action(async (org, project, options) => {
    const pipelines = new ZCircleCiPipelineService();
    const workflows = new ZCircleCiWorkflowService();
    const target = new ZRunCirclePipeline(logger, pipelines, workflows);
    const token = options.token ?? process.env.CIRCLE_TOKEN ?? "";

    process.exitCode = await target.run({
      org,
      project,
      ...options,
      token,
    });
  });

application
  .command("sync-docker-to-npm")
  .description("Syncs an npm package to construct tagged oci containers")
  .argument(
    "<pkg>",
    "The package on npm that represents an application to build as an oci container",
  )
  .option(
    "--container <container>",
    "The format of the container.  Defaults to pkg with the @ scope removed.",
  )
  .option("--file <file>", "The target dockerfile.  Defaults to Dockerfile.")
  .option(
    "--user <user>",
    "Your dockerhub username.  Defaults to DOCKERHUB_USERNAME environment variable",
  )
  .option(
    "--pass <pass>",
    "Your dockerhub password.  Defaults to DOCKERHUB_PASSWORD environment variable",
  )
  .option(
    "--target <target>",
    "The dockerfile stage to execute if using multi stage builds",
  )
  .option(
    "--dry-run",
    "Flag that stops any publishing and just prints what oci containers will be published",
  )
  .option(
    "--include-prereleases",
    "Flag that forces prerelease versions, like 1.0.0-beta.1, to be published",
  )
  .action(async (pkg, options) => {
    const operations = new ZDockerOperationsCli();
    const tags = new ZContainerTagsServiceDockerHub();
    const packages = new ZNpmPackagesServiceNpmjs();
    const target = new ZSyncDockerToNpm(logger, operations, tags, packages);
    const user = options.user ?? process.env.DOCKERHUB_USERNAME ?? "";
    const pass = options.pass ?? process.env.DOCKERHUB_PASSWORD ?? "";

    process.exitCode = await target.run({
      pkg,
      ...options,
      user,
      pass,
    });
  });

await application.parseAsync();
