# Write unit tests for NestJS

Use [Vitest](https://vitest.dev/) to run tests, the
[NestJS testing utilities](https://docs.nestjs.com/fundamentals/testing) to
create the application, and
[Supertest](https://github.com/forwardemail/supertest) to send HTTP requests.

## Test REST APIs

For REST endpoints, prefer testing the controller and service together through
HTTP. These are module-level integration tests: they exercise routing,
dependency injection, and the response clients receive.

Name the outer `describe` block after the API under test. Group cases by
operation and describe the expected response in each test name.

1. Create fresh mocks for external dependencies in `beforeEach`.
2. In `createTestTarget`, import the feature module so NestJS resolves its
   providers. Replace external dependencies with
   `overrideProvider(token).useValue(mock)` before calling `compile()`.
3. Create the application and apply any global configuration the endpoint relies
   on, such as validation pipes or a route prefix, before calling `init()`. The
   test application does not run the production bootstrap code.
4. Send a request to `target.getHttpServer()` and verify the HTTP status and
   response body. Close the application in `afterEach`.

The example assumes `GET /pokemon` returns the list in a `data` field.

```ts
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mock, type MockProxy } from "vitest-mock-extended";

import { ZDatabaseToken, type IZPokemonDatabase } from "../database.mjs";
import { ZPokemonBuilder } from "./pokemon.mjs";
import { ZPokemonModule } from "./pokemon-module.mjs";

describe("ZPokemonApi", () => {
  const squirtle = new ZPokemonBuilder().squirtle().build();
  const charmander = new ZPokemonBuilder().charmander().build();
  const bulbasaur = new ZPokemonBuilder().bulbasaur().build();
  const pokemon = [squirtle, charmander, bulbasaur];

  let database: MockProxy<IZPokemonDatabase>;
  let _target: INestApplication | undefined;

  const createTestTarget = async () => {
    const module = await Test.createTestingModule({ imports: [ZPokemonModule] })
      .overrideProvider(ZDatabaseToken)
      .useValue(database)
      .compile();

    _target = module.createNestApplication();
    await _target.init();
    return _target;
  };

  beforeEach(() => {
    database = mock<IZPokemonDatabase>();
    database.find.mockResolvedValue(pokemon);
  });

  afterEach(async () => {
    await _target?.close();
    _target = undefined;
  });

  describe("GET /pokemon", () => {
    it("should return all Pokémon in the data field", async () => {
      // Arrange.
      const target = await createTestTarget();

      // Act.
      const actual = await request(target.getHttpServer()).get("/pokemon");

      // Assert.
      expect(actual.status).toEqual(200);
      expect(actual.body.data).toEqual(pokemon);
    });
  });
});
```
