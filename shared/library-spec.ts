// Component contracts for the OpenUI Lang library, shared by the daemon (prompt
// generation) and the app (rendering). Names and argument order follow OpenUI's
// built-in chat library so models that know OpenUI Lang write valid programs.
//
// `component` is null here; client/library.tsx attaches the React Native renderers.
import { action, defineComponent, markReactive, tagSchemaId } from "./vendor/lang-core/index.mjs";
import type { ComponentGroup } from "./vendor/lang-core/index.mjs";
import { z } from "zod";

/** Marks a prop as able to bind a `$variable`. */
function bindable<T extends object>(schema: T): T {
  markReactive(schema);
  return schema;
}

function spec<T extends z.ZodObject>(name: string, description: string, props: T) {
  return defineComponent({ name, description, props, component: null });
}

const validationRules = z.object({
  required: z.boolean().optional(),
  email: z.boolean().optional(),
  url: z.boolean().optional(),
  numeric: z.boolean().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.number().optional(),
  maxLength: z.number().optional(),
  pattern: z.string().optional(),
});
// Printed once as a named type instead of in every field signature.
tagSchemaId(validationRules, "ValidationRules");
const rules = validationRules.optional();

const tone = z.enum(["neutral", "info", "success", "warning", "danger"]);

// ── Content ──────────────────────────────────────────────────────────────

export const CardHeader = spec(
  "CardHeader",
  "Title and optional subtitle at the top of a card",
  z.object({ title: z.string().optional(), subtitle: z.string().optional() }),
);

export const TextContent = spec(
  "TextContent",
  "Plain text paragraph",
  z.object({
    text: z.string(),
    size: z.enum(["small", "default", "large", "small-heavy", "large-heavy"]).optional(),
  }),
);

export const MarkDownRenderer = spec(
  "MarkDownRenderer",
  "Markdown text (lists, links, inline code, emphasis)",
  z.object({
    textMarkdown: z.string(),
    variant: z.enum(["clear", "card", "sunk"]).optional(),
  }),
);

export const Callout = spec(
  "Callout",
  "Highlighted notice box",
  z.object({
    variant: z.enum(["info", "warning", "error", "success", "neutral"]),
    title: z.string(),
    description: z.string(),
    visible: bindable(z.boolean().optional()),
  }),
);

export const CodeBlock = spec(
  "CodeBlock",
  "Monospaced code with a copy button",
  z.object({ language: z.string(), codeString: z.string() }),
);

export const Image = spec(
  "Image",
  "Image from an https URL",
  z.object({ alt: z.string(), src: z.string().optional() }),
);

export const Separator = spec("Separator", "Horizontal divider", z.object({}));

export const Tag = spec(
  "Tag",
  "Small colored label",
  z.object({ text: z.string(), variant: tone.optional() }),
);

export const TagBlock = spec(
  "TagBlock",
  "Row of neutral tags",
  z.object({ tags: z.array(z.string()) }),
);

export const Metric = spec(
  "Metric",
  "KPI tile: label, big value, optional change text; tone colors the change (success = good news)",
  z.object({
    label: z.string(),
    value: z.union([z.string(), z.number()]),
    change: z.string().optional(),
    tone: tone.optional(),
  }),
);

export const Progress = spec(
  "Progress",
  "Labelled progress bar; value out of max (default 100)",
  z.object({
    label: z.string(),
    value: z.number(),
    max: z.number().optional(),
    variant: tone.optional(),
  }),
);

export const StepsItem = spec(
  "StepsItem",
  "One step: title and details",
  z.object({
    title: z.string(),
    details: z.string(),
    status: z.enum(["done", "current", "todo", "failed"]).optional(),
  }),
);

export const Steps = spec(
  "Steps",
  "Numbered step-by-step sequence",
  z.object({ items: z.array(StepsItem.ref) }),
);

export const ListItem = spec(
  "ListItem",
  "Item in a ListBlock; clickable only when action is given",
  z.object({
    title: z.string(),
    subtitle: z.string().optional(),
    actionLabel: z.string().optional(),
    action: action().optional(),
  }),
);

export const ListBlock = spec(
  "ListBlock",
  "Numbered list of ListItem",
  z.object({ items: z.array(ListItem.ref) }),
);

export const EntityList = spec(
  "EntityList",
  "Compact two-column key/value rows",
  z.object({
    rows: z.array(z.object({ left: z.string(), right: z.string() })),
  }),
);

// ── Tables & charts ──────────────────────────────────────────────────────

export const Col = spec(
  "Col",
  "Table column: header label and one value per row",
  z.object({
    label: z.string(),
    data: z.any(),
    type: z.enum(["string", "number"]).optional(),
  }),
);

export const Table = spec(
  "Table",
  "Column-oriented data table",
  z.object({ columns: z.array(Col.ref) }),
);

export const Series = spec(
  "Series",
  "One named data series; use null for a missing value",
  z.object({ category: z.string(), values: z.array(z.number().nullable()) }),
);

const chart2D = {
  labels: z.array(z.string()),
  series: z.array(Series.ref),
};

export const BarChart = spec(
  "BarChart",
  "Vertical bars; compare values across categories, one or more series",
  z.object({
    ...chart2D,
    variant: z.enum(["grouped", "stacked"]).optional(),
    xLabel: z.string().optional(),
    yLabel: z.string().optional(),
  }),
);

export const HorizontalBarChart = spec(
  "HorizontalBarChart",
  "Horizontal bars; prefer for long labels or ranked lists",
  z.object({
    ...chart2D,
    variant: z.enum(["grouped", "stacked"]).optional(),
  }),
);

export const LineChart = spec(
  "LineChart",
  "Lines over ordered categories; trends over time",
  z.object({ ...chart2D, xLabel: z.string().optional(), yLabel: z.string().optional() }),
);

export const AreaChart = spec(
  "AreaChart",
  "Filled lines; volume or cumulative trends over time",
  z.object({ ...chart2D, xLabel: z.string().optional(), yLabel: z.string().optional() }),
);

export const PieChart = spec(
  "PieChart",
  "Parts of a whole: PieChart(labels, values)",
  z.object({
    labels: z.array(z.string()),
    values: z.array(z.number()),
    variant: z.enum(["pie", "donut"]).optional(),
  }),
);

// ── Forms ────────────────────────────────────────────────────────────────

export const Input = spec(
  "Input",
  "Single-line text field",
  z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    type: z.enum(["text", "email", "password", "number", "url"]).optional(),
    rules,
    value: bindable(z.string().optional()),
  }),
);

export const TextArea = spec(
  "TextArea",
  "Multi-line text field",
  z.object({
    name: z.string(),
    placeholder: z.string().optional(),
    rows: z.number().optional(),
    rules,
    value: bindable(z.string().optional()),
  }),
);

export const SelectItem = spec(
  "SelectItem",
  "Option in a Select",
  z.object({ value: z.string(), label: z.string() }),
);

export const Select = spec(
  "Select",
  "Dropdown choosing one SelectItem",
  z.object({
    name: z.string(),
    items: z.array(SelectItem.ref),
    placeholder: z.string().optional(),
    rules,
    value: bindable(z.string().optional()),
  }),
);

export const Slider = spec(
  "Slider",
  "Numeric slider; value is a one-element array",
  z.object({
    name: z.string(),
    variant: z.enum(["continuous", "discrete"]),
    min: z.number(),
    max: z.number(),
    step: z.number().optional(),
    defaultValue: z.array(z.number()).optional(),
    label: z.string().optional(),
    rules,
    value: bindable(z.array(z.number()).optional()),
  }),
);

export const CheckBoxItem = spec(
  "CheckBoxItem",
  "Checkbox in a CheckBoxGroup",
  z.object({
    label: z.string(),
    description: z.string(),
    name: z.string(),
    defaultChecked: z.boolean().optional(),
  }),
);

export const CheckBoxGroup = spec(
  "CheckBoxGroup",
  "Several independent checkboxes",
  z.object({
    name: z.string(),
    items: z.array(CheckBoxItem.ref),
    rules,
    value: bindable(z.record(z.string(), z.boolean()).optional()),
  }),
);

export const RadioItem = spec(
  "RadioItem",
  "Option in a RadioGroup",
  z.object({ label: z.string(), description: z.string(), value: z.string() }),
);

export const RadioGroup = spec(
  "RadioGroup",
  "Pick exactly one RadioItem",
  z.object({
    name: z.string(),
    items: z.array(RadioItem.ref),
    defaultValue: z.string().optional(),
    rules,
    value: bindable(z.string().optional()),
  }),
);

export const SwitchItem = spec(
  "SwitchItem",
  "On/off switch in a SwitchGroup",
  z.object({
    label: z.string().optional(),
    description: z.string().optional(),
    name: z.string(),
    defaultChecked: z.boolean().optional(),
  }),
);

export const SwitchGroup = spec(
  "SwitchGroup",
  "Group of on/off switches",
  z.object({
    name: z.string(),
    items: z.array(SwitchItem.ref),
    value: bindable(z.record(z.string(), z.boolean()).optional()),
  }),
);

export const FormControl = spec(
  "FormControl",
  "Labelled form field",
  z.object({
    label: z.string(),
    input: z.union([
      Input.ref,
      TextArea.ref,
      Select.ref,
      Slider.ref,
      CheckBoxGroup.ref,
      RadioGroup.ref,
      SwitchGroup.ref,
    ]),
    hint: z.string().optional(),
  }),
);

// ── Buttons & follow-ups ─────────────────────────────────────────────────

export const Button = spec(
  "Button",
  "Clickable button",
  z.object({
    label: z.string(),
    action: action().optional(),
    variant: z.enum(["primary", "secondary", "tertiary"]).optional(),
    type: z.enum(["normal", "destructive"]).optional(),
  }),
);

export const Buttons = spec(
  "Buttons",
  "Group of buttons",
  z.object({
    buttons: z.array(Button.ref),
    direction: z.enum(["row", "column"]).optional(),
  }),
);

export const Form = spec(
  "Form",
  "Form with fields and explicit buttons",
  z.object({
    name: z.string(),
    buttons: Buttons.ref,
    fields: z.array(FormControl.ref).default([]),
  }),
);

export const FollowUpItem = spec(
  "FollowUpItem",
  "Suggestion; clicking sends its text as the user's next message",
  z.object({ text: z.string() }),
);

export const FollowUpBlock = spec(
  "FollowUpBlock",
  "Clickable follow-up suggestions at the end of a response",
  z.object({ items: z.array(FollowUpItem.ref) }),
);

// ── Layout ───────────────────────────────────────────────────────────────

const leafContent = [
  CardHeader.ref,
  TextContent.ref,
  MarkDownRenderer.ref,
  Callout.ref,
  CodeBlock.ref,
  Image.ref,
  Separator.ref,
  Tag.ref,
  TagBlock.ref,
  Metric.ref,
  Progress.ref,
  Steps.ref,
  ListBlock.ref,
  EntityList.ref,
  Table.ref,
  BarChart.ref,
  HorizontalBarChart.ref,
  LineChart.ref,
  AreaChart.ref,
  PieChart.ref,
  Form.ref,
  Buttons.ref,
  Button.ref,
  FollowUpBlock.ref,
] as const;

export const Stack = spec(
  "Stack",
  "Lays children out in a row or column; rows wrap on narrow screens",
  z.object({
    children: z.array(z.union(leafContent)),
    direction: z.enum(["row", "column"]).optional(),
    gap: z.enum(["none", "small", "medium", "large"]).optional(),
  }),
);

const sectionContent = z.union([...leafContent, Stack.ref]);

export const TabItem = spec(
  "TabItem",
  "value is a unique id, trigger is the tab label",
  z.object({ value: z.string(), trigger: z.string(), content: z.array(sectionContent) }),
);

export const Tabs = spec(
  "Tabs",
  "Alternative views, one visible at a time",
  z.object({ items: z.array(TabItem.ref) }),
);

export const AccordionItem = spec(
  "AccordionItem",
  "value is a unique id, trigger is the section title",
  z.object({ value: z.string(), trigger: z.string(), content: z.array(sectionContent) }),
);

export const Accordion = spec(
  "Accordion",
  "Collapsible sections",
  z.object({ items: z.array(AccordionItem.ref) }),
);

export const Card = spec(
  "Card",
  "Root container of every program; children stack top to bottom",
  z.object({
    children: z.array(z.union([...leafContent, Stack.ref, Tabs.ref, Accordion.ref])),
  }),
);

export const componentSpecs = [
  Card,
  CardHeader,
  TextContent,
  MarkDownRenderer,
  Callout,
  CodeBlock,
  Image,
  Separator,
  Tag,
  TagBlock,
  Metric,
  Progress,
  Steps,
  StepsItem,
  ListBlock,
  ListItem,
  EntityList,
  Table,
  Col,
  BarChart,
  HorizontalBarChart,
  LineChart,
  AreaChart,
  PieChart,
  Series,
  Form,
  FormControl,
  Input,
  TextArea,
  Select,
  SelectItem,
  Slider,
  CheckBoxGroup,
  CheckBoxItem,
  RadioGroup,
  RadioItem,
  SwitchGroup,
  SwitchItem,
  Button,
  Buttons,
  FollowUpBlock,
  FollowUpItem,
  Stack,
  Tabs,
  TabItem,
  Accordion,
  AccordionItem,
] as const;

export type ComponentName = (typeof componentSpecs)[number]["name"];

export const ROOT_COMPONENT = "Card";

export const componentGroups: ComponentGroup[] = [
  {
    name: "Content",
    components: [
      "Card",
      "CardHeader",
      "TextContent",
      "MarkDownRenderer",
      "Callout",
      "CodeBlock",
      "Image",
      "Separator",
      "Tag",
      "TagBlock",
      "EntityList",
    ],
  },
  {
    name: "Status",
    components: ["Metric", "Progress", "Steps", "StepsItem", "ListBlock", "ListItem"],
    notes: [
      "- Put several Metric tiles in Stack([...], \"row\") for a KPI strip.",
      "- StepsItem status marks done / current / todo / failed steps, e.g. a migration plan.",
    ],
  },
  {
    name: "Tables & charts",
    components: [
      "Table",
      "Col",
      "BarChart",
      "HorizontalBarChart",
      "LineChart",
      "AreaChart",
      "PieChart",
      "Series",
    ],
    notes: [
      "- Table is column-oriented: Table([Col(\"Name\", names), Col(\"Size\", sizes, \"number\")]).",
      "- Chart series: BarChart(labels, [Series(\"2025\", [1, 2, 3]), Series(\"2026\", [2, 3, 4])]).",
    ],
  },
  {
    name: "Forms",
    components: [
      "Form",
      "FormControl",
      "Input",
      "TextArea",
      "Select",
      "SelectItem",
      "Slider",
      "CheckBoxGroup",
      "CheckBoxItem",
      "RadioGroup",
      "RadioItem",
      "SwitchGroup",
      "SwitchItem",
    ],
    notes: [
      "- Form(name, buttons, fields): buttons is a Buttons(...) reference; define EACH FormControl as its own statement.",
      "- NEVER nest Form inside Form.",
      "- ValidationRules is an object with any of: required, email, url, numeric (booleans); min, max, minLength, maxLength (numbers); pattern (regex string). Example: {required: true, minLength: 3}.",
      "- A primary Button with @ToAssistant inside a Form validates the fields and sends their values to you.",
    ],
  },
  {
    name: "Buttons & follow-ups",
    components: ["Button", "Buttons", "FollowUpBlock", "FollowUpItem"],
    notes: [
      "- @ToAssistant(\"text\") sends text to you as the user's next message; @OpenUrl(url) opens a link.",
      "- End a response that offers next steps with a FollowUpBlock of 2-4 short FollowUpItem.",
    ],
  },
  {
    name: "Layout",
    components: ["Stack", "Tabs", "TabItem", "Accordion", "AccordionItem"],
  },
];
