import { Command } from "commander";

const logger = console;
const application = new Command();

application
  .name("janitor")
  .description("Pipeline utilities for zthun scoped projects");

application
  .command("publish-circle-release")
  .description("Publishes a new circle pipeline");
