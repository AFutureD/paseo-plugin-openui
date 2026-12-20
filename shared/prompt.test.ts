import assert from "node:assert/strict";
import { test } from "node:test";
import { createParser } from "./vendor/lang-core/index.mjs";
import { componentSpecs, ROOT_COMPONENT } from "./library-spec.ts";
import {
  buildOpenUiIndexInstructions,
  buildOpenUiInstructions,
  lookupOpenUiDocs,
  OPENUI_DOCS_TOOL,
  OPENUI_MARKER,
  specLibrary,
} from "./prompt.ts";
import { splitOpenUi } from "./segment.ts";

const parser = createParser(specLibrary.toJSONSchema(), ROOT_COMPONENT);

test("compact index prompt is much smaller than full prompt and lists every component", () => {
  const full = buildOpenUiInstructions({ reactiveState: true });
  const index = buildOpenUiIndexInstructions({ reactiveState: true });
  const indexStatic = buildOpenUiIndexInstructions({ reactiveState: false });

  assert.ok(index.startsWith(OPENUI_MARKER));
  assert.ok(index.includes(OPENUI_DOCS_TOOL));
  assert.ok(index.length < 4_000, `index is ${index.length} characters`);
  assert.ok(index.length < full.length * 0.2, `index (${index.length}) should be <20% of full (${full.length})`);
  assert.ok(indexStatic.length < index.length);
  assert.ok(!indexStatic.includes('topics: ["reactive"]'));

  for (const spec of componentSpecs) {
    assert.ok(index.includes(spec.name), `index is missing component ${spec.name}`);
  }
});

test("lookupOpenUiDocs expands paired child components case-insensitively", () => {
  const doc = lookupOpenUiDocs({ components: ["table", "optioncards"] }, { reactiveState: true });
  assert.ok(doc.includes("Table(columns: Col[]"));
  assert.ok(doc.includes("Col(label: string"));
  assert.ok(doc.includes("OptionCards(name: string"));
  assert.ok(doc.includes("OptionCard(value: string"));
  assert.ok(doc.includes("ValidationRules"));
});

test("lookupOpenUiDocs includes Action rules for interactive components", () => {
  const doc = lookupOpenUiDocs({ components: ["Form"] }, { reactiveState: true });
  assert.ok(doc.includes("Form(name: string"));
  assert.ok(doc.includes("FormControl(label: string"));
  assert.ok(doc.includes("Buttons(buttons:"));
  assert.ok(doc.includes("## Action — Button Behavior"));
  assert.ok(doc.includes("@ToAssistant"));
});

test("lookupOpenUiDocs handles reactive topic according to settings", () => {
  const enabled = lookupOpenUiDocs({ topics: ["reactive"] }, { reactiveState: true });
  assert.ok(enabled.includes("## Built-in Functions"));
  assert.ok(enabled.includes("$seats"));

  const disabled = lookupOpenUiDocs({ topics: ["reactive"] }, { reactiveState: false });
  assert.ok(!disabled.includes("## Built-in Functions"));
  assert.ok(disabled.includes("disabled"));
});

test("lookupOpenUiDocs deduplicates components already covered by a group topic", () => {
  const doc = lookupOpenUiDocs({ topics: ["charts"], components: ["Table", "Metric"] }, { reactiveState: true });
  assert.ok(doc.includes("### Tables & charts"));
  assert.ok(doc.includes("## Requested Component Signatures"));
  assert.ok(doc.includes("Metric(label: string"));
  // Table was already returned in the charts group, so it should not be repeated under Requested Component Signatures.
  const requestedSlice = doc.split("## Requested Component Signatures")[1] ?? "";
  assert.ok(!requestedSlice.includes("Table(columns:"));
});

test("lookupOpenUiDocs reports unknown components and defaults cleanly on empty query", () => {
  const unknownDoc = lookupOpenUiDocs({ components: ["DoesNotExist"] }, { reactiveState: true });
  assert.ok(unknownDoc.includes("Unknown component(s): DoesNotExist"));
  assert.ok(unknownDoc.includes("`charts`"));

  const defaultDoc = lookupOpenUiDocs({}, { reactiveState: true });
  assert.ok(defaultDoc.includes("## Syntax Rules"));
  assert.ok(defaultDoc.includes("## Action — Button Behavior"));
  assert.ok(defaultDoc.includes("## Examples"));
});

test("all examples returned by lookupOpenUiDocs parse cleanly", () => {
  const allDoc = lookupOpenUiDocs({ topics: ["all"] }, { reactiveState: true });
  const blocks = splitOpenUi(allDoc, false).filter((segment) => segment.kind === "block");
  assert.ok(blocks.length >= 3, `expected at least 3 example blocks, got ${blocks.length}`);
  for (const block of blocks) {
    if (block.kind !== "block") continue;
    const errors = parser.parse(block.code).meta.errors.filter((error) => error.severity !== "warning");
    assert.deepEqual(errors, [], block.code);
  }
});
