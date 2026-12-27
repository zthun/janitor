# Janitor CLI

Run pipeline utilities for zthun scoped projects from the command line. The
`run-circle-pipeline` command triggers a CircleCI pipeline for a GitHub project
and can wait for it to complete. The `sync-docker-to-npm` command builds an oci
container from each npm release of a package and publishes it to a docker
repository.

## Installation

Use Node.js 24 or later.

```sh
# Global installation with npm
npm install --global @zthun/janitor-cli
```

To install it in a project, use `npm install @zthun/janitor-cli`,
`yarn add @zthun/janitor-cli`, or `pnpm add @zthun/janitor-cli`.

The `sync-docker-to-npm` command also requires the docker cli with a buildx
builder that supports multiple platforms, such as one with the
`docker-container` driver, and a docker hub account.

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

### `janitor sync-docker-to-npm`

Syncs an npm package to construct tagged oci containers on docker hub.

For every npm version that has no matching container tag, the command builds a
multi-platform container and pushes it to the registry. It then updates each
dist-tag, such as `latest`, to point at the matched version. Prerelease versions
are skipped unless `--include-prereleases` is set.

Because npm has no webhook or trigger for new publishes, run this command as a
cron job or a scheduled pipeline somewhere in your ci/cd system.

Provide docker hub credentials with `--user` and `--pass`, or the
`DOCKERHUB_USER` and `DOCKERHUB_PASSWORD` environment variables. Use `--dry-run`
to print the containers that will be published without building or tagging
anything.

The command exits with code `0` on success and `1` on failure, such as missing
credentials, an unscoped package without `--container`, or a build error.

| Argument or option        | Description                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `<pkg>`                   | The package on npm that represents an application to build as an oci container. Include the `@` scope when present.                     |
| `--container <container>` | The format of the container. Defaults to `pkg` with the `@` scope removed, such as `zthun/janitor-cli`. Required for unscoped packages. |
| `--file <file>`           | The target dockerfile. Defaults to `Dockerfile`. The dockerfile receives a `VERSION` build argument.                                    |
| `--user <user>`           | Your docker hub username. Defaults to the `DOCKERHUB_USER` environment variable.                                                        |
| `--pass <pass>`           | Your docker hub password. Defaults to the `DOCKERHUB_PASSWORD` environment variable.                                                    |
| `--target <target>`       | The dockerfile stage to execute if using multi stage builds. Builds the final stage when omitted.                                       |
| `--dry-run`               | Stops any publishing and just prints what oci containers will be published.                                                             |
| `--include-prereleases`   | Forces prerelease versions, like `1.0.0-beta.1`, and the dist-tags that point at them to be published.                                  |
