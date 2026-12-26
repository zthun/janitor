/**
 * Checks if a version is a prerelease.
 *
 * @param version -
 *        The semantic version to check.
 *
 * @returns
 *        True when the version carries a prerelease suffix, such as
 *        1.0.0-beta.1 or 1.0.0-rc.2.
 */
export function isPrerelease(version: string) {
  return /^\d+\.\d+\.\d+-/.test(version);
}
