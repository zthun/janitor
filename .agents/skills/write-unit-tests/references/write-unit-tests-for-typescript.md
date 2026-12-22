# Write unit tests for JavaScript and TypeScript

Use [Vitest](https://vitest.dev/) for both JavaScript and TypeScript.

## Test a function

Call the function directly in the Act section.

```ts
import { describe, expect, it } from "vitest";
import { formatName } from "./format-name.mjs";

describe("formatName", () => {
  it("should omit the separator when the last name is empty", () => {
    // Arrange.
    const firstName = "Ada";
    const lastName = "";

    // Act.
    const actual = formatName(firstName, lastName);

    // Assert.
    expect(actual).toBe("Ada");
  });
});
```

## Test a class

Define a `createTestTarget` helper inside `describe` so each test gets a fresh
instance. If the constructor changes, update the helper in one place.

```ts
import { describe, expect, it } from "vitest";
import { Counter } from "./counter.mjs";

describe("Counter", () => {
  const createTestTarget = () => new Counter(5);

  it("should increment the initial count by one", () => {
    // Arrange.
    const target = createTestTarget();

    // Act.
    target.increment();

    // Assert.
    expect(target.count).toBe(6);
  });
});
```

### Mock injected dependencies

Use `vitest-mock-extended` to mock external services. Create fresh mocks in
`beforeEach` and configure them for the success case. Override those defaults in
individual tests as needed. This keeps call history and return values from
leaking between tests.

Share only immutable fixtures between tests. If a test writes files, give it its
own temporary directory and remove it during cleanup.

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { mock, type MockProxy } from "vitest-mock-extended";
import { ZPokemonApi } from "./pokemon-api.mjs";
import type { IZPokemonDb } from "./pokemon-db.mjs";
import { ZPokemonBuilder } from "./pokemon.mjs";

describe("ZPokemonApi", () => {
  const pikachu = new ZPokemonBuilder().pikachu().build();
  const squirtle = new ZPokemonBuilder().squirtle().build();

  let pokemonDb: MockProxy<IZPokemonDb>;

  beforeEach(() => {
    pokemonDb = mock<IZPokemonDb>();
    pokemonDb.find.mockResolvedValue([pikachu, squirtle]);
  });

  const createTestTarget = () => {
    return new ZPokemonApi(pokemonDb);
  };

  describe("list", () => {
    it("should return all Pokémon from the database", async () => {
      // Arrange.
      const target = createTestTarget();
      const expected = [pikachu, squirtle];

      // Act.
      const actual = await target.list();

      // Assert.
      expect(actual).toEqual(expected);
    });
  });
});
```

## Expectations

Favor toEqual over toBe when possible to compare equivalence over references.
