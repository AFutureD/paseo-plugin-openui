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

test("extended native components parse cleanly", () => {
  const code = `root = Card([ih, ctx, stacked, scatter, carousel, form, ib], [src])
ih = InlineHeader("Overview", "Extended component smoke test")
ctx = ContextCardBlock([ContextCardItem("a", "Card A", "Summary", "info", "rocket"), ContextCardItem("b", "Card B", "Details", "success", "shield-check")], @ToAssistant("Explore"))
stacked = SingleStackedBarChart(["A", "B"], [60, 40])
scatter = ScatterChart([ScatterSeries("S1", [Point(1, 2, 5, "p1"), Point(3, 4)])], "X", "Y")
carousel = Carousel([[TextContent("Slide 1")], [TextContent("Slide 2")]], "card")
form = Form("ext", btns, [fc1, fc2, fc3])
fc1 = FormControl("Tags", Chips("tags", "multiple", [ChipItem("a", "Alpha", "tag"), ChipItem("b", "Beta")], null, ["a"]))
fc2 = FormControl("Choice", OptionCards("choice", "single", [OptionCard("x", "X", "Desc", "cpu")], {required: true}, "x"))
fc3 = FormControl("Dates", DatePicker("dates", "range"))
btns = Buttons([Button("Go", @ToAssistant("Go"), "primary"), IconButton("Refresh", "refresh-cw", @ToAssistant("Refresh"), "secondary", "circle")])
ib = IconButton("Docs", "book-open", @OpenUrl("https://example.com"), "tertiary", "square")
src = { title: "Spec", sourceName: "Docs", url: "https://example.com" }`;
  const { result, errors } = blockingErrors(code);
  assert.deepEqual(errors, []);
  assert.equal(result.root?.typeName, "Card");
});
