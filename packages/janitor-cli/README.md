# Janitor CLI

Run pipeline utilities for zthun scoped projects from the command line. The
`run-circle-pipeline` command triggers a CircleCI pipeline for a GitHub project
and can wait for it to complete.

## Installation

Use Node.js 24 or later.

```sh
# Global installation with npm
npm install --global @zthun/janitor-cli
```

To install it in a project, use `npm install @zthun/janitor-cli`,
`yarn add @zthun/janitor-cli`, or `pnpm add @zthun/janitor-cli`.

## Usage

After a global installation, run `janitor run-circle-pipeline zthun janitor`.
For a local installation, run
`npm exec --package=@zthun/janitor-cli -- janitor run-circle-pipeline zthun janitor`,
`yarn janitor run-circle-pipeline zthun janitor`, or
`pnpm exec janitor run-circle-pipeline zthun janitor`, using the package manager
you installed it with.

The command triggers the CircleCI pipeline for the `zthun/janitor` GitHub
project on the `main` branch, then exits. Provide `--wait` to poll the pipeline
until it succeeds, fails, or the wait duration expires.

Provide a CircleCI token with `--token` or the `CIRCLE_TOKEN` environment
variable. The command needs a token with permission to trigger pipelines.

The command exits with code `0` on success and `1` on failure, such as a missing
token, an API error, a failed workflow, or a wait timeout.

## Commands and Options

### `janitor run-circle-pipeline`

Triggers a CircleCI pipeline for a GitHub project.

| Argument or option      | Description                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `<org>`                 | The organization that owns the project.                                                                                               |
| `<project>`             | The name of the project.                                                                                                              |
| `--wait <duration>`     | How long to wait for the pipeline to complete, like `15m` or `1h`. Omit this option to trigger the pipeline and exit without waiting. |
| `--interval <duration>` | How often to poll while waiting, like `1m`. Defaults to `30s` and is clamped between `10s` and `5m`. Has no effect without `--wait`.  |
| `--token <token>`       | The CircleCI token. Defaults to the `CIRCLE_TOKEN` environment variable.                                                              |
| `--branch <branch>`     | The target branch. Defaults to `main`.                                                                                                |
