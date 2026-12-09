import assert from "node:assert/strict";
import { test } from "node:test";
import { actionToMessage, summarizeFormState } from "./action-message.ts";

test("button without a form sends its label", () => {
  assert.equal(actionToMessage({ type: "continue_conversation", humanFriendlyMessage: "Show details" }), "[OpenUI] Show details");
});

test("form values are flattened for the scoped form", () => {
  const formState = {
    migration: { table: { value: "orders", componentType: "Input" }, db: { value: "pg", componentType: "Select" } },
    other: { x: { value: 1, componentType: "Input" } },
  };
  assert.deepEqual(summarizeFormState(formState, "migration"), { table: "orders", db: "pg" });
  assert.equal(
    actionToMessage({ type: "continue_conversation", humanFriendlyMessage: "Write migration", formState, formName: "migration" }),
    '[OpenUI] Write migration\nForm values: {"table":"orders","db":"pg"}',
  );
});

test("context and $variables are included", () => {
  const message = actionToMessage({
    type: "continue_conversation",
    humanFriendlyMessage: "Approve",
    params: { context: { id: 42 } },
    formState: { $plan: "team" },
  });
  assert.equal(message, '[OpenUI] Approve\nContext: {"id":42}\nForm values: {"$plan":"team"}');
});
