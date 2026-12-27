import type { IZContainerTag } from "../container/container-tag.mjs";
import type { IZContainerTagsService } from "../container/container-tags-service.mjs";
import type { IZDockerOperations } from "../docker/docker-operations.mjs";
import type { IZNpmPackage } from "../npm/npm-package.mjs";
import type { IZNpmPackagesService } from "../npm/npm-packages-service.mjs";
import { isPrerelease } from "../version/is-prerelease.mjs";

/**
 * Options for syncing dockerhub to npm.
 */
export interface IZSyncDockerToNpmOptions {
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
   * containers must be scoped.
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
   * If none is specified, then the final stage in the dockerfile is built.
   */
  target?: string;

  /**
   * A flag to dry run and print to the console what oci containers will be published.
   */
  dryRun?: boolean;

  /**
   * A flag to force prerelease versions, like 1.0.0-beta.1, to be synced.
   *
   * By default, prerelease versions and the dist-tags that point at them are
   * ignored so only stable releases are published to dockerhub.
   */
  includePrereleases?: boolean;
}

/**
 * A utility that syncs npm package releases to oci containers to a docker repository.
 *
 * The point of this is to build an oci container from an actual npm installable
 * package that comes from npm.  For example, if you publish @zthun/janitor-cli,
 * then a container for janitor-cli should be zthun/janitor-cli
 *
 * This command first grabs all tags for the given target package on npmjs.com.
 *
 * Note that given how npm publish operates, you cannot assume when a package is ready
 * after being published on npm, so this command should really be ran as a cron job
 * somewhere in you ci/cd system.  There's no webhook or trigger on npm to say,
 * hey, a new package was published.  
 */
export class ZSyncDockerToNpm {
  /**
   * Initializes a new instance of this object.
   *
   * @param _logger -
   *        The logger to write status to.
   * @param _dockerOperations -
   *        The docker operations used to build and publish containers.
   * @param _containerTagsService -
   *        The service used to retrieve tags and existing information about
   *        a container.
   * @param _npmPackagesService -
   *        The service used to retrieve package documents from the npm
   *        registry.
   */
  public constructor(
    private _logger: Console,
    private _dockerOperations: IZDockerOperations,
    private _containerTagsService: IZContainerTagsService,
    private _npmPackagesService: IZNpmPackagesService,
  ) {}

  /**
   * Resolves the container name for a package.
   *
   * @param pkg -
   *        The npm package name, including the @ scope.
   *
   * @param container -
   *        The explicitly provided container name.
   *
   * @returns
   *        The container name with the @ scope removed.
   *
   * @throws
   *        Throws an error if the container is falsy and the package is no
   *        scoped.
   */
  private _resolveContainer(pkg: string, container: string | null | undefined) {
    if (container) {
      return container;
    }

    if (pkg.startsWith("@")) {
      return pkg.slice(1);
    }

    const msg = `Package ${pkg} is not scoped. A container option is required for unscoped packages`;
    throw new Error(msg);
  }

  private _resolveBuildsToCreate(
    repo: string,
    npmPackage: IZNpmPackage,
    tags: IZContainerTag[],
    includePrereleases: boolean,
  ) {
    const versions = Object.keys(npmPackage.versions);
    const tagNames = new Set(tags.map((tag) => tag.name));
    const builds: string[] = [];

    for (const version of versions) {
      if (!includePrereleases && isPrerelease(version)) {
        continue;
      }

      if (!tagNames.has(version)) {
        builds.push(version);
        this._logger.log(`${repo}:${version} will be published to dockerhub`);
      }
    }

    return builds;
  }

  private _resolveUpdatesToMake(
    repo: string,
    npmPackage: IZNpmPackage,
    tags: IZContainerTag[],
    builds: string[],
    includePrereleases: boolean,
  ) {
    const labels = Object.entries(npmPackage["dist-tags"]);

    // Every dist tag that does not already match the version on dockerhub
    // needs to be updated to the matched version.  A dist tag that has not
    // been published to dockerhub yet is created, and a dist tag whose
    // version is being built in this run is updated after the build.
    const updates: { tag: string; version: string }[] = [];

    for (const [tag, version] of labels) {
      if (!includePrereleases && isPrerelease(version)) {
        continue;
      }

      const dockerTag = tags.find((item) => item.name === tag);
      const versionTag = tags.find((item) => item.name === version);

      // The version image either already exists on dockerhub or will be
      // built in this run.
      const willPublish = Boolean(versionTag) || builds.includes(version);

      // The dist tag is out of date when it does not exist on dockerhub or
      // when it points at a different image than the version it maps to.
      const isOutOfDate =
        !dockerTag ||
        dockerTag.images?.[0]?.digest !== versionTag?.images?.[0]?.digest;

      if (willPublish && isOutOfDate) {
        updates.push({ tag, version });
        this._logger.log(`${repo}:${tag} will be updated to ${version}`);
      }
    }

    return updates;
  }

  /**
   * Runs the command.
   *
   * The command performs the following steps:
   *
   * 1. Get the version history for the package from npm.  Prerelease versions
   *    and the dist-tags that point at them are ignored unless the
   *    includePrereleases option is set.
   * 2. Get the tags for the container from dockerhub.
   * 3. For every npm version missing from dockerhub, build a container tagged
   *    with that version for every supported platform and push it to the
   *    registry.  Builds do not happen on a dry run.
   * 4. Get the dist-tags for the package from npm.
   * 5. For each dist tag whose version does not match dockerhub, or that has
   *    not been published yet, create the container tag on the registry to
   *    point at the matched version.  Tag updates do not happen on a dry run.
   * 6. Print all containers that will be published.
   * 7. Publish all pending containers when the dry run flag is not set.
   *
   * @param options -
   *        The options for the command.
   *
   * @returns
   *        This command outputs 0 for success, and non-zero for failure.
   */
  public async run({
    pkg,
    user,
    pass,
    container,
    file = "Dockerfile",
    target,
    dryRun = false,
    includePrereleases = false,
  }: IZSyncDockerToNpmOptions): Promise<number> {
    try {
      const repo = this._resolveContainer(pkg, container);
      const npmPackage = await this._npmPackagesService.get(pkg);
      const tags = await this._containerTagsService.list(repo);
      const builds = this._resolveBuildsToCreate(
        repo,
        npmPackage,
        tags,
        includePrereleases,
      );
      const updates = this._resolveUpdatesToMake(
        repo,
        npmPackage,
        tags,
        builds,
        includePrereleases,
      );

      if (builds.length === 0 && updates.length === 0) {
        this._logger.log(`Container, ${repo}, is in sync with npm.  Hooray!`);
        return 0;
      }

      if (dryRun) {
        return 0;
      }

      await this._dockerOperations.login(user, pass);
      await this._dockerOperations.create();

      for (const version of builds) {
        const to = `${repo}:${version}`;
        this._logger.log(`Building and pushing ${to}`);
        await this._dockerOperations.build(repo, { version, target, file });
      }

      for (const { tag, version } of updates) {
        const from = `${repo}:${version}`;
        const to = `${repo}:${tag}`;
        this._logger.log(`Tagging ${to} from ${from}`);
        await this._dockerOperations.tag(from, to);
      }

      return 0;
    } catch (e) {
      this._logger.error(e);
      return 1;
    }
  }
}
