// Builds the OpenUI Lang instructions appended to each agent's system prompt.
import { createLibrary } from "./vendor/lang-core/index.mjs";
import { componentGroups, componentSpecs, ROOT_COMPONENT } from "./library-spec.ts";
import { OPENUI_FENCE, PASEO_RULES, paseoPreamble } from "./prompt-common.ts";

export { OPENUI_FENCE, OPENUI_MARKER } from "./prompt-common.ts";

export const specLibrary = createLibrary({
  root: ROOT_COMPONENT,
  components: [...componentSpecs],
  componentGroups,
});

const PREAMBLE = paseoPreamble(
  "comparisons and metrics (Table, charts, Metric), plans and progress (Steps, Progress), choices you need from the user (Buttons, Form, FollowUpBlock), or several views of one result (Tabs, Accordion)",
  ROOT_COMPONENT,
);

const EXAMPLES = [
  `\`\`\`${OPENUI_FENCE}
root = Card([header, kpis, chart, next])
header = CardHeader("Bundle size", "main vs. this branch")
kpis = Stack([m1, m2, m3], "row")
m1 = Metric("Total", "412 kB", "-38 kB", "success")
m2 = Metric("Largest chunk", "vendor.js", "180 kB")
m3 = Metric("Chunks", 14, "+2", "warning")
chart = HorizontalBarChart(["vendor", "app", "editor", "charts"], [Series("main", [190, 120, 80, 60]), Series("branch", [180, 110, 72, 50])])
next = FollowUpBlock([FollowUpItem("Split the editor chunk"), FollowUpItem("Show the largest modules")])
\`\`\``,
  `\`\`\`${OPENUI_FENCE}
root = Card([header, form])
header = CardHeader("Create the migration", "Pick the options before I write it")
form = Form("migration", buttons, [nameField, dbField, flagsField])
nameField = FormControl("Table name", Input("table", "orders", "text", {required: true}))
dbField = FormControl("Database", Select("db", [SelectItem("pg", "PostgreSQL"), SelectItem("sqlite", "SQLite")], "Choose one", {required: true}))
flagsField = FormControl("Options", SwitchGroup("flags", [SwitchItem("Timestamps", "Add created_at and updated_at", "timestamps", true), SwitchItem("Soft delete", "Add deleted_at", "softDelete")]))
buttons = Buttons([Button("Write migration", @ToAssistant("Write the migration with these options"), "primary"), Button("Cancel", @ToAssistant("Never mind"), "secondary")])
\`\`\``,
];

const RULES = [
  "Every program starts with root = Card([...]). Only Card may be root.",
  "Use only the components and signatures listed above. Arguments are positional; pass null to skip an optional argument before a later one.",
  ...PASEO_RULES,
];

export interface PromptSettings {
  /** Teach `$variables`, `@Set`, `@Reset`, and built-in functions for UI that reacts without a new turn. */
  reactiveState: boolean;
}

export function buildOpenUiInstructions(settings: PromptSettings): string {
  return specLibrary.prompt({
    preamble: PREAMBLE,
    examples: EXAMPLES,
    additionalRules: RULES,
    bindings: settings.reactiveState,
  });
}
