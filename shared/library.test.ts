import assert from "node:assert/strict";
import { test } from "node:test";
import { createParser } from "./vendor/lang-core/index.mjs";
import { EXAMPLES } from "./examples.ts";
import { buildOpenUiInstructions, specLibrary } from "./prompt.ts";
import { ROOT_COMPONENT } from "./library-spec.ts";
import { splitOpenUi } from "./segment.ts";

const parser = createParser(specLibrary.toJSONSchema(), ROOT_COMPONENT);

function blockingErrors(code: string) {
  const result = parser.parse(code);
  return { result, errors: result.meta.errors.filter((error) => error.severity !== "warning") };
}

for (const example of EXAMPLES) {
  test(`example "${example.name}" parses without errors`, () => {
    const { result, errors } = blockingErrors(example.code);
    assert.deepEqual(errors, []);
    assert.equal(result.root?.typeName, "Card");
  });
}

test("examples in the prompt parse without errors", () => {
  const prompt = buildOpenUiInstructions({ reactiveState: true });
  const blocks = splitOpenUi(prompt, false).filter((segment) => segment.kind === "block");
  assert.ok(blocks.length >= 2);
  for (const block of blocks) {
    if (block.kind !== "block" || block.code.includes("RootComp")) continue;
    assert.deepEqual(blockingErrors(block.code).errors, [], block.code);
  }
});

test("unknown components are reported", () => {
  const { errors } = blockingErrors('root = Card([x])\nx = Bogus("a")');
  assert.ok(errors.some((error) => error.code === "unknown-component"));
});

test("prompt size stays reasonable", () => {
  const withState = buildOpenUiInstructions({ reactiveState: true });
  const without = buildOpenUiInstructions({ reactiveState: false });
  assert.ok(without.length < withState.length);
  // Roughly 4 characters per token.
  assert.ok(withState.length < 40_000, `prompt is ${withState.length} characters`);
});
