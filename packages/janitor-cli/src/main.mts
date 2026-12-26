#!/usr/bin/env node
import { Command } from "commander";

import { ZRunCirclePipeline } from "./run-circle-pipeline/run-circle-pipeline.mjs";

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
    const target = new ZRunCirclePipeline(logger);
    const token = options.token ?? process.env.CIRCLE_TOKEN ?? "";

    process.exitCode = await target.run({
      org,
      project,
      ...options,
      token,
    });
  });

await application.parseAsync();
