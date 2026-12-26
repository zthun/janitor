/**
 * Options for syncing dockerhub to npm.
 */
export interface IZSyncDockerHubToNpmOptions {
  /**
   * The name of the package on npm for which an oci container is meant to be built for.
   *
   * This should include the scope.
   */
  pkg: string;

  /**
   * Dockerhub username.
   */
  user: string;

  /**
   * Dockerhub password.
   */
  pass: string;

  /**
   * The format of the container.
   *
   * This defaults to pkg with the @ scope removed.
   *
   * For example, if package is @zthun/janitor-cli, then the
   * resulting container would be zthun/janitor-cli.
   *
   * This argument is required if your npm package is not scoped as
   * docker hub containers must be scoped.
   */
  container?: string;

  /**
   * The path to the dockerfile that is used to build the target application.
   *
   * Note that the case sensitivity is dependant on the OS.  For linux and mac,
   * this is case sensitive; for windows, it is case insensitive.
   *
   * Note that for this dockerfile, this command will pass a VERSION argument
   * which tells which npm tag to use and what the output tag on the oci
   * container will be.
   *
   * Defaults to Dockerfile
   */
  file?: string;

  /**
   * For a multi-stage dockerfile, specify the target to build.
   *
   * If none is specified, then
   */
  target?: string;

  /**
   * A flag to dry run and print to the console what oci containers will be published.
   */
  dryRun?: boolean;
}

/**
 * A utility that syncs npm package releases to oci containers on docker hub.
 *
 * The point of this is to build an oci container from an actual npm installable
 * package that comes from npm.  For example, if you publish janitor-cli.tgz,
 * then a container for janitor-cli should be
 *
 * This command first grabs all tags for the given target package on npmjs.com.
 *
 * Note that given how npm publish operates, you cannot assume when a package is ready
 * after being published on npm, so this command should really be ran as a cron job
 * somewhere in you ci/cd system.  There's no webhook or trigger on npm to say,
 * hey, a new package was published.  
 */
export class ZSyncDockerHubToNpm {
  /**
   * Initializes a new instance of this object.
   *
   * @param _logger -
   *        The logger to write status to.
   */
  public constructor(private _logger: Console) {}

  /**
   * Runs the command.
   *
   * @param options -
   *        The options for the command.
   *
   * @returns
   *        This command outputs 0 for success, and non-zero for failure.
   */
  public run(options: IZSyncDockerHubToNpmOptions): Promise<number> {
    this._logger.error("Not implemented yet");
    return Promise.resolve(1);
  }
}
