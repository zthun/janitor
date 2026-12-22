# Write unit tests for React

Use [Vitest](https://vitest.dev/) to run tests and
[Circus](https://github.com/zthun/cirque) to render React components and hooks.

## Dependencies

- [update-typedoc-comments](../../update-typedoc-comments/SKILL.md)

## Declare a component model

Reuse the component model for the page or component under test. If none exists,
create one. Keep selectors in the model so tests can refer to controls and
displayed values by name. Document the model and its public members with TypeDoc
so other projects can use it when the library exports it.

```ts
import { ZCircusBy, ZCircusComponentModel } from "@zthun/cirque";
import {
  ZBooleanComponentModel,
  ZBubbleComponentModel,
} from "@zthun/fashion-boutique";

/**
 * Locates controls and rendered output on the bubble demo page.
 */
export class ZBubblePageComponentModel extends ZCircusComponentModel {
  /**
   * The CSS selector for the root element.
   */
  public static readonly Selector = ".ZBubblePage-root";

  /**
   * Finds the demo bubble.
   */
  public bubble(): Promise<ZBubbleComponentModel> {
    return ZCircusBy.first(this.driver, ZBubbleComponentModel);
  }

  /**
   * Finds the clickable setting.
   */
  public clickable(): Promise<ZBooleanComponentModel> {
    return ZCircusBy.first(this.driver, ZBooleanComponentModel, "clickable");
  }

  /**
   * Reads the displayed click count.
   */
  public async clicks(): Promise<number> {
    const clicks = await this.driver.select(".ZBubblePage-click-count");
    const text = await clicks.text();
    return +text;
  }
}
```

## Use the component model in unit tests

Declare the renderer and driver in the outer `describe` block so `afterEach` can
destroy the driver first, then the renderer. In `createTestTarget`, wrap the
component in any providers it needs, create a fresh renderer and driver, and
return the component model.

```tsx
import type { IZCircusDriver, IZCircusSetup } from "@zthun/cirque";
import { ZCircusBy, ZCircusDestroy } from "@zthun/cirque";
import { ZCircusSetupRenderer } from "@zthun/cirque-du-react";
import { afterEach, describe, expect, it } from "vitest";

import { ZBubblePageComponentModel } from "./bubble-page.cm.mjs";
import { ZBubblePage } from "./bubble-page.js";

describe("ZBubblePage", () => {
  let _renderer: IZCircusSetup<IZCircusDriver>;
  let _driver: IZCircusDriver;

  const createTestTarget = async () => {
    const element = <ZBubblePage />;

    _renderer = new ZCircusSetupRenderer(element);
    _driver = await _renderer.setup();

    return ZCircusBy.first(_driver, ZBubblePageComponentModel);
  };

  afterEach(() => ZCircusDestroy.sequential(_driver, _renderer));

  describe("Click", () => {
    it("should ignore clicks when clicking is disabled", async () => {
      // Arrange.
      const target = await createTestTarget();
      const clickable = await target.clickable();
      await clickable.toggle(false);
      const expected = await target.clicks();
      const bubble = await target.bubble();

      // Act.
      await bubble.click();
      const actual = await target.clicks();

      // Assert.
      expect(actual).toEqual(expected);
    });

    it("should count each click when clicking is enabled", async () => {
      // Arrange.
      const target = await createTestTarget();
      const clickable = await target.clickable();
      await clickable.toggle(true);
      const current = await target.clicks();
      const bubble = await target.bubble();

      // Act.
      await bubble.click();
      const actual = await target.clicks();

      // Assert.
      expect(actual).toEqual(current + 1);
    });
  });
});
```

## Test hooks

Use `ZCircusSetupHook` in `createTestTarget` and return the hook driver
directly. Hooks do not need a component model.

Use `hook.current()` to read the current result and `hook.rerender(props)` to
render the same hook with the same or different inputs. In this example,
`useSyncState` preserves edits until its initial value changes.

```ts
import { type IZCircusSetup, ZCircusDestroy } from "@zthun/cirque";
import type { IZCircusReactHook } from "@zthun/cirque-du-react";
import { ZCircusSetupHook } from "@zthun/cirque-du-react";
import { afterEach, describe, expect, it } from "vitest";

import { useSyncState } from "./use-sync-state.mjs";

type StateHook = IZCircusReactHook<
  ReturnType<typeof useSyncState<string>>,
  string
>;

describe("useSyncState", () => {
  let _factory: IZCircusSetup<StateHook>;
  let _hook: StateHook;

  const createTestTarget = async (initial: string) => {
    _factory = new ZCircusSetupHook(() => useSyncState(initial));
    _hook = await _factory.setup();

    return _hook;
  };

  afterEach(() => ZCircusDestroy.sequential(_hook, _factory));

  it("should reset edits when the initial value changes", async () => {
    // Arrange.
    const initial = "first";
    const next = "second";
    const hook = await createTestTarget(initial);
    const [, setValue] = await hook.current();
    setValue("edited");
    await hook.rerender(initial);

    // Act.
    const [actual] = await hook.rerender(next);

    // Assert.
    expect(actual).toEqual(next);
  });

  it("should preserve edits when the initial value stays the same", async () => {
    // Arrange.
    const initial = "first";
    const next = "edited";
    const hook = await createTestTarget(initial);
    const [, setValue] = await hook.current();
    setValue(next);

    // Act.
    const [actual] = await hook.rerender();

    // Assert.
    expect(actual).toEqual(next);
  });
});
```
