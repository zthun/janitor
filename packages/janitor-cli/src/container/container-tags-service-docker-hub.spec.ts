import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { ZContainerTagsServiceDockerHub } from "./container-tags-service-docker-hub.mjs";

describe("ZContainerTagServiceDockerHub", () => {
  const container = "zthun/janitor-cli";
  const url = `https://hub.docker.com/v2/repositories/${container}/tags`;

  const server = setupServer(
    http.get(url, ({ request }) => {
      const page = new URL(request.url).searchParams.get("page");

      return page
        ? HttpResponse.json({
            count: 2,
            next: null,
            previous: `${url}?page_size=100&page=1`,
            results: [{ tag: "latest", images: [{ digest: "sha256:bbb222" }] }],
          })
        : HttpResponse.json({
            count: 2,
            next: `${url}?page_size=100&page=2`,
            previous: null,
            results: [{ tag: "12.3.0", images: [{ digest: "sha256:aaa111" }] }],
          });
    }),
    http.get(
      "https://hub.docker.com/v2/repositories/zthun/helpful/tags",
      () => new HttpResponse(null, { status: 404 }),
    ),
    http.get(
      "https://hub.docker.com/v2/repositories/zthun/errored/tags",
      () => new HttpResponse(null, { status: 500 }),
    ),
    http.get("https://hub.docker.com/v2/repositories/zthun/empty/tags", () =>
      HttpResponse.json({ count: 0, next: null, previous: null }),
    ),
    http.get("https://hub.docker.com/v2/repositories/zthun/single/tags", () =>
      HttpResponse.json({
        count: 1,
        results: [{ tag: "12.3.0", images: [{ digest: "sha256:aaa111" }] }],
      }),
    ),
    http.get(
      "https://hub.docker.com/v2/repositories/zthun/paged/tags",
      ({ request }) => {
        const page = new URL(request.url).searchParams.get("page");

        return page
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json({
              count: 2,
              next: `https://hub.docker.com/v2/repositories/zthun/paged/tags?page_size=100&page=2`,
              previous: null,
              results: [
                { tag: "12.3.0", images: [{ digest: "sha256:aaa111" }] },
              ],
            });
      },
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

  const createTestTarget = () => new ZContainerTagsServiceDockerHub();

  it("should retrieve all pages of tags for the given container", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.list(container);

    // Assert.
    expect(actual).toEqual([
      { tag: "12.3.0", images: [{ digest: "sha256:aaa111" }] },
      { tag: "latest", images: [{ digest: "sha256:bbb222" }] },
    ]);
  });

  it("should return an empty list if the container does not exist", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.list("zthun/helpful");

    // Assert.
    expect(actual).toEqual([]);
  });

  it("should return an empty list if the container has no tags", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.list("zthun/empty");

    // Assert.
    expect(actual).toEqual([]);
  });

  it("should stop paginating when the page does not include a next url", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const actual = await target.list("zthun/single");

    // Assert.
    expect(actual).toEqual([
      { tag: "12.3.0", images: [{ digest: "sha256:aaa111" }] },
    ]);
  });

  it("should throw if the response returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.list("zthun/errored");

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });

  it("should throw if a subsequent page returns a non ok status", async () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    const promise = target.list("zthun/paged");

    // Assert.
    await expect(promise).rejects.toThrow(Error);
  });
});
