---
name: write-unit-tests
description: >
  Write or update unit tests for languages and frameworks.
license: Unlicense
---

# Write unit tests

Test one observable behavior per case. Name the case so that a failure tells the
reader what the unit should do and under what conditions.

## Structure each test

Label each section with a comment. All sections should end with an empty newline
between them. Keep all assertions in the Assert section.

| Comment       | Purpose                                               |
| ------------- | ----------------------------------------------------- |
| `// Arrange.` | Set up the inputs, dependencies, and unit under test. |
| `// Act.`     | Perform the action being tested.                      |
| `// Assert.`  | Verify the expected result or observable side effect. |

Prefer a single assertion when it captures the entire behavior. For example,
`expect(actual).toEqual(expected)` checks both the length and contents of an
array. Use multiple assertions when they clarify the same behavior.

## Choose the test setup

- **JavaScript and TypeScript:** See the
  [examples for functions, classes, and injected dependencies](./references/write-unit-tests-for-typescript.md).
- **React:** Use [Circus](https://github.com/zthun/cirque) to model components.
  Interact with the component through its model and verify what the user sees.
  See the [React testing guide](./references/write-unit-tests-for-react.md).
- **NestJS:** Test REST endpoints through the feature module with Supertest.
  Mock external dependencies and exercise the controller and service together.
  See the [NestJS testing guide](./references/write-unit-tests-for-nestjs.md).
