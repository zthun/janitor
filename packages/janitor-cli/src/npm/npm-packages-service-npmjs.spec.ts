import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { ZNpmPackagesServiceNpmjs } from "./npm-packages-service-npmjs.mjs";

describe("ZNpmPackagesServiceNpmjs", () => {
  const pkg = "@zthun/janitor-cli";
  const url = "https://registry.npmjs.org/%40zthun%2Fjanitor-cli";

  const server = setupServer(
    http.get(url, () =>
      HttpResponse.json({
        "dist-tags": { latest: "12.3.0" },
        versions: { "12.2.5": {}, "12.3.0": {} },
      }),
    ),
    http.get("https://registry.npmjs.org/janitor-cli", () =>
      HttpResponse.json({
        "dist-tags": { latest: "12.3.0" },
        versions: { "12.3.0": {} },
      }),
    ),
    http.get(
      "https://registry.npmjs.org/@zthun%2Fmissing",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get(
      "https://registry.npmjs.org/@zthun%2Ferrored",
      () => new HttpResponse(null, { status: 500 }),
    ),
  );

  beforeAll(() => {
    server.listen();
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  const createTestTarget = () => new ZNpmPackagesServiceNpmjs();

  it("should url encode the scoped package name", () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = target.url(pkg);

    // Assert.
    expect(actual).toEqual(url);
  });

  it("should retrieve the package document from the npm registry", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get(pkg);

    // Assert.
    expect(actual).toEqual({
      "dist-tags": { latest: "12.3.0" },
      versions: { "12.2.5": {}, "12.3.0": {} },
    });
  });

  it("should retrieve the package document for an unscoped package", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.get("janitor-cli");

    // Assert.
    expect(actual).toEqual({
      "dist-tags": { latest: "12.3.0" },
      versions: { "12.3.0": {} },
    });
  });

  it("should throw if the package is not found", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.get("@zthun/missing");

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });

  it("should throw if the registry returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.get("@zthun/errored");

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });
});
