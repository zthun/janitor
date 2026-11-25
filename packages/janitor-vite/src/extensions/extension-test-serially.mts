import type { Plugin } from "vite";

/**
 * Configures Vitest to run test files serially with a concurrency limit of one.
 *
 * Use this extension when tests need exclusive access to a shared resource.
 * Vitest still isolates test files.
 *
 * @returns
 *        The plugins to add to a Vite or Vitest configuration.
 */
export function extensionTestSerially(): Plugin[] {
  return [
    {
      name: "janitor:extension-test-serially",
      config: () => {
        return {
          test: {
            fileParallelism: false,
            maxConcurrency: 1,
            isolate: true,
          },
        };
      },
    },
  ];
}
