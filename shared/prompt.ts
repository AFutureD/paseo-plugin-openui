// Builds the OpenUI Lang instructions appended to each agent's system prompt,
// plus the compact index and on-demand documentation slicer for `openui_docs`.
import { createLibrary } from "./vendor/lang-core/index.mjs";
import { EXAMPLES as PLAYGROUND_EXAMPLES } from "./examples.ts";
import { componentGroups, componentSpecs, ROOT_COMPONENT, type ComponentName } from "./library-spec.ts";
import { ADDITIONAL_RULES_PROMPT } from "./prompts/additional-rules.ts";
import { EXAMPLE_DASHBOARD_PROMPT } from "./prompts/example-dashboard.ts";
import { EXAMPLE_FORM_PROMPT } from "./prompts/example-form.ts";
import { INDEX_REACTIVE_HINT_PROMPT } from "./prompts/index-reactive-hint.ts";
import { INDEX_RULES_PROMPT } from "./prompts/index-rules.ts";
import { PREAMBLE_PROMPT } from "./prompts/preamble.ts";
import { REACTIVE_DISABLED_PROMPT } from "./prompts/reactive-disabled.ts";

/** Fence language the renderer recognises. */
export const OPENUI_FENCE = "openui-lang";

/** Marker that identifies the instructions, so they are never appended twice. */
export const OPENUI_MARKER = "<!-- paseo-openui -->";

/** Name of the plugin-provided agent tool for on-demand documentation lookup. */
export const OPENUI_DOCS_TOOL = "openui_docs";

export const OPENUI_GROUP_TOPICS = ["content", "status", "charts", "forms", "buttons", "layout"] as const;
export type OpenUiGroupTopic = (typeof OPENUI_GROUP_TOPICS)[number];

export const OPENUI_DOC_TOPICS = [
  "syntax",
  ...OPENUI_GROUP_TOPICS,
  "actions",
  "reactive",
  "examples",
  "all",
] as const;
export type OpenUiDocTopic = (typeof OPENUI_DOC_TOPICS)[number];

export interface OpenUiDocsQuery {
  topics?: readonly OpenUiDocTopic[];
  components?: readonly string[];
}

export const specLibrary = createLibrary({
  root: ROOT_COMPONENT,
  components: [...componentSpecs],
  componentGroups,
});

const GROUP_KEY_BY_NAME: Readonly<Record<string, OpenUiGroupTopic>> = {
  "Content & cards": "content",
  Status: "status",
  "Tables & charts": "charts",
  Forms: "forms",
  "Buttons & follow-ups": "buttons",
  Layout: "layout",
};

const COMPANION_COMPONENTS: Readonly<Partial<Record<ComponentName, readonly ComponentName[]>>> = {
  ContextCardBlock: ["ContextCardItem"],
  Steps: ["StepsItem"],
  ListBlock: ["ListItem"],
  Table: ["Col"],
  BarChart: ["Series"],
  HorizontalBarChart: ["Series"],
  LineChart: ["Series"],
  AreaChart: ["Series"],
  ScatterChart: ["ScatterSeries", "Point"],
  ScatterSeries: ["Point"],
  Form: ["FormControl", "Buttons", "Button"],
  Select: ["SelectItem"],
  CheckBoxGroup: ["CheckBoxItem"],
  RadioGroup: ["RadioItem"],
  SwitchGroup: ["SwitchItem"],
  Chips: ["ChipItem"],
  OptionCards: ["OptionCard"],
  Buttons: ["Button", "IconButton"],
  FollowUpBlock: ["FollowUpItem"],
  Tabs: ["TabItem"],
  Accordion: ["AccordionItem"],
  SectionBlock: ["SectionItem"],
};

const ACTION_RELATED_COMPONENTS = new Set<ComponentName>([
  "Button",
  "IconButton",
  "Buttons",
  "ContextCardBlock",
  "ListItem",
  "Form",
]);

const EXAMPLES = [EXAMPLE_DASHBOARD_PROMPT, EXAMPLE_FORM_PROMPT];

const RULES = ADDITIONAL_RULES_PROMPT.trim().split("\n");

export interface PromptSettings {
  /** Teach `$variables`, `@Set`, `@Reset`, and built-in functions for UI that reacts without a new turn. */
  reactiveState: boolean;
}

export function buildOpenUiInstructions(settings: PromptSettings): string {
  return specLibrary.prompt({
    preamble: PREAMBLE_PROMPT,
    examples: EXAMPLES,
    additionalRules: RULES,
    bindings: settings.reactiveState,
  });
}

function catalogLines(): string[] {
  return componentGroups.map((group) => {
    const key = GROUP_KEY_BY_NAME[group.name] ?? group.name.toLowerCase();
    return `- \`${key}\` (${group.name}): ${group.components.join(", ")}`;
  });
}

/**
 * Compact system prompt index paired with the `openui_docs` tool.
 * Keeps startup prompt overhead minimal while preserving trigger guidance and hard syntax rules.
 */
export function buildOpenUiIndexInstructions(settings: PromptSettings): string {
  return [
    PREAMBLE_PROMPT,
    "",
    INDEX_RULES_PROMPT,
    ...(settings.reactiveState ? [INDEX_REACTIVE_HINT_PROMPT] : []),
    "",
    "## Available Component Catalog",
    ...catalogLines(),
  ].join("\n");
}

interface ComponentEntry {
  name: ComponentName;
  line: string;
  group: OpenUiGroupTopic;
}

interface ParsedDocs {
  full: string;
  sections: Map<string, string>;
  signaturePreamble: string;
  groups: Map<OpenUiGroupTopic, string>;
  groupNotes: Map<OpenUiGroupTopic, string[]>;
  componentsByLower: Map<string, ComponentEntry>;
}

const docsCache = new Map<boolean, ParsedDocs>();

function parseFullPrompt(reactiveState: boolean): ParsedDocs {
  const cached = docsCache.get(reactiveState);
  if (cached) return cached;

  const full = buildOpenUiInstructions({ reactiveState });
  const sections = new Map<string, string>();
  const rawSections = full.split(/\n(?=## )/);
  for (const section of rawSections) {
    const firstLine = section.split("\n", 1)[0];
    if (firstLine.startsWith("## ")) {
      sections.set(firstLine.slice(3).trim(), section.trim());
    }
  }

  const compSection = sections.get("Component Signatures") ?? "";
  const compParts = compSection.split(/\n(?=### )/);
  const signaturePreamble = compParts[0]
    .split("\n")
    .slice(1) // drop "## Component Signatures"
    .join("\n")
    .trim();

  const groups = new Map<OpenUiGroupTopic, string>();
  const groupNotes = new Map<OpenUiGroupTopic, string[]>();
  const componentsByLower = new Map<string, ComponentEntry>();

  for (const part of compParts.slice(1)) {
    const lines = part.trim().split("\n");
    const heading = lines[0].replace(/^###\s+/, "").trim();
    const key = GROUP_KEY_BY_NAME[heading];
    if (!key) continue;

    groups.set(key, part.trim());
    const notes: string[] = [];
    for (const line of lines.slice(1)) {
      if (line.startsWith("- ")) {
        notes.push(line);
        continue;
      }
      const match = /^([A-Z][A-Za-z0-9]*)\(/.exec(line);
      if (match) {
        const name = match[1] as ComponentName;
        componentsByLower.set(name.toLowerCase(), { name, line, group: key });
      }
    }
    groupNotes.set(key, notes);
  }

  const parsed: ParsedDocs = {
    full,
    sections,
    signaturePreamble,
    groups,
    groupNotes,
    componentsByLower,
  };
  docsCache.set(reactiveState, parsed);
  return parsed;
}

function reactiveExampleBlock(): string | null {
  const reactive = PLAYGROUND_EXAMPLES.find((example) => example.name === "reactive");
  if (!reactive) return null;
  return `### Reactive State Example\n\n\`\`\`${OPENUI_FENCE}\n${reactive.code}\n\`\`\``;
}

function expandComponents(
  requested: readonly string[],
  byLower: Map<string, ComponentEntry>,
): { resolved: ComponentEntry[]; unknown: string[] } {
  const seen = new Set<ComponentName>();
  const resolved: ComponentEntry[] = [];
  const unknown: string[] = [];

  const addWithCompanions = (entry: ComponentEntry) => {
    if (seen.has(entry.name)) return;
    seen.add(entry.name);
    resolved.push(entry);
    const companions = COMPANION_COMPONENTS[entry.name];
    if (!companions) return;
    for (const companion of companions) {
      const companionEntry = byLower.get(companion.toLowerCase());
      if (companionEntry) addWithCompanions(companionEntry);
    }
  };

  for (const raw of requested) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const entry = byLower.get(trimmed.toLowerCase());
    if (!entry) {
      unknown.push(trimmed);
      continue;
    }
    addWithCompanions(entry);
  }

  return { resolved, unknown };
}

/**
 * Slices exact OpenUI Lang documentation on demand from the live library spec.
 */
export function lookupOpenUiDocs(query: OpenUiDocsQuery, settings: PromptSettings): string {
  const parsed = parseFullPrompt(settings.reactiveState);
  const rawTopics = query.topics ?? [];
  const rawComponents = query.components ?? [];

  if (rawTopics.length === 0 && rawComponents.length === 0) {
    return lookupOpenUiDocs({ topics: ["syntax", "actions", "examples"] }, settings);
  }

  const topicSet = new Set<OpenUiDocTopic>(rawTopics);

  if (topicSet.has("all")) {
    const reactiveEx = settings.reactiveState ? reactiveExampleBlock() : null;
    return reactiveEx ? `${parsed.full}\n\n${reactiveEx}` : parsed.full;
  }

  const blocks: string[] = [];
  const coveredGroups = new Set<OpenUiGroupTopic>();

  if (topicSet.has("syntax")) {
    for (const heading of ["Syntax Rules", "Hoisting & Streaming (CRITICAL)", "Final Verification"]) {
      const sec = parsed.sections.get(heading);
      if (sec) blocks.push(sec);
    }
  }

  if (topicSet.has("reactive")) {
    if (settings.reactiveState) {
      const builtins = parsed.sections.get("Built-in Functions");
      if (builtins) blocks.push(builtins);
      const reactiveEx = reactiveExampleBlock();
      if (reactiveEx) blocks.push(reactiveEx);
    } else {
      blocks.push(REACTIVE_DISABLED_PROMPT);
    }
  }

  const requestedGroups = OPENUI_GROUP_TOPICS.filter((group) => topicSet.has(group));
  if (requestedGroups.length > 0) {
    const groupChunks = requestedGroups
      .map((group) => {
        coveredGroups.add(group);
        return parsed.groups.get(group);
      })
      .filter((chunk): chunk is string => Boolean(chunk));
    if (groupChunks.length > 0) {
      blocks.push(["## Component Signatures", parsed.signaturePreamble, ...groupChunks].join("\n\n"));
    }
  }

  let needsActionDocs = topicSet.has("actions") || topicSet.has("buttons") || topicSet.has("forms");

  if (rawComponents.length > 0) {
    const { resolved, unknown } = expandComponents(rawComponents, parsed.componentsByLower);
    const uncovered = resolved.filter((entry) => !coveredGroups.has(entry.group));

    if (resolved.some((entry) => ACTION_RELATED_COMPONENTS.has(entry.name))) {
      needsActionDocs = true;
    }

    if (uncovered.length > 0) {
      const noteGroups = new Set(uncovered.map((entry) => entry.group));
      const notes = [...noteGroups].flatMap((group) => parsed.groupNotes.get(group) ?? []);
      const lines = [
        "## Requested Component Signatures",
        ...(requestedGroups.length === 0 && parsed.signaturePreamble ? ["", parsed.signaturePreamble] : []),
        "",
        ...uncovered.map((entry) => entry.line),
        ...(notes.length > 0 ? ["", ...notes] : []),
      ];
      blocks.push(lines.join("\n"));
    }

    if (unknown.length > 0) {
      blocks.push(
        `Unknown component(s): ${unknown.join(", ")}. Available catalog:\n${catalogLines().join("\n")}`,
      );
    }
  }

  if (needsActionDocs) {
    const actionSec = parsed.sections.get("Action — Button Behavior");
    if (actionSec) blocks.push(actionSec);
  }

  if (topicSet.has("examples")) {
    const examplesSec = parsed.sections.get("Examples");
    if (examplesSec) blocks.push(examplesSec);
    if (settings.reactiveState && !topicSet.has("reactive")) {
      const reactiveEx = reactiveExampleBlock();
      if (reactiveEx) blocks.push(reactiveEx);
    }
  }

  return blocks.join("\n\n");
}
