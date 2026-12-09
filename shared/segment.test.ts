import assert from "node:assert/strict";
import { test } from "node:test";
import { hasOpenUiFence, splitOpenUi } from "./segment.ts";

const block = "root = Card([t])\nt = TextContent(\"hi\")";

test("plain markdown is left alone", () => {
  assert.equal(hasOpenUiFence("Hello\n\n```ts\nconst a = 1\n```"), false);
});

test("splits prose and a closed block", () => {
  const text = `Here it is:\n\n\`\`\`openui-lang\n${block}\n\`\`\`\n\nDone.`;
  assert.equal(hasOpenUiFence(text), true);
  assert.deepEqual(splitOpenUi(text, false), [
    { kind: "text", text: "Here it is:" },
    { kind: "block", code: block, complete: true },
    { kind: "text", text: "Done." },
  ]);
});

test("an unclosed block is incomplete while streaming and complete afterwards", () => {
  const text = `Intro\n\`\`\`openui-lang\n${block}`;
  assert.deepEqual(splitOpenUi(text, true).at(-1), { kind: "block", code: block, complete: false });
  assert.deepEqual(splitOpenUi(text, false).at(-1), { kind: "block", code: block, complete: true });
});

test("openui fences inside other code blocks stay prose", () => {
  const text = "````md\n```openui-lang\nroot = Card([])\n```\n````";
  assert.deepEqual(splitOpenUi(text, false), [{ kind: "text", text }]);
});

test("accepts the short openui tag and tilde fences", () => {
  const segments = splitOpenUi(`~~~openui\n${block}\n~~~`, false);
  assert.deepEqual(segments, [{ kind: "block", code: block, complete: true }]);
});

test("keeps multiple blocks in order", () => {
  const text = `A\n\`\`\`openui-lang\n${block}\n\`\`\`\nB\n\`\`\`openui-lang\n${block}\n\`\`\``;
  assert.deepEqual(
    splitOpenUi(text, false).map((s) => s.kind),
    ["text", "block", "text", "block"],
  );
});

test("normalizes CRLF line endings inside blocks", () => {
  const text = `Intro\r\n\`\`\`openui-lang\r\nroot = Card([t])\r\nt = TextContent("hi")\r\n\`\`\`\r\nOutro`;
  assert.equal(hasOpenUiFence(text), true);
  assert.deepEqual(splitOpenUi(text, false), [
    { kind: "text", text: "Intro" },
    { kind: "block", code: 'root = Card([t])\nt = TextContent("hi")', complete: true },
    { kind: "text", text: "Outro" },
  ]);
});
