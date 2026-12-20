# OpenUI for Paseo

Agents answer with [OpenUI Lang](https://www.openui.com/docs/openui-lang) generative UI rendered **natively** inline in the Paseo chat across desktop, web, iOS, and Android: KPIs, tables, charts, plans, sections, carousels, and interactive forms that talk back to the agent. Blocks stream and fill in progressively as the reply arrives.

Inspired by [anh-chu/paseo-plugin-genui](https://github.com/anh-chu/paseo-plugin-genui), built on OpenUI's open language, parser, and React Native runtime instead of a custom DSL.

## What an answer looks like

The agent keeps writing Markdown and embeds a block where UI helps:

~~~md
The branch cuts 38 kB, mostly from the editor chunk.

```openui-lang
root = Card([header, kpis, share, chart, next])
header = CardHeader("Bundle size", "main vs. this branch")
kpis = Stack([m1, m2], "row")
m1 = Metric("Total", "412 kB", "-38 kB", "success")
m2 = Metric("Chunks", 14, "+2", "warning")
share = SingleStackedBarChart(["vendor", "app", "editor"], [180, 110, 72])
chart = HorizontalBarChart(["vendor", "app", "editor"], [Series("delta (kB)", [-10, -10, -8])])
next = FollowUpBlock([FollowUpItem("Split the editor chunk")])
```
~~~

Paseo shows the sentence as text and the block as a native card. Clicking the follow-up sends `[OpenUI] Split the editor chunk` back to the agent.

## How it maps to OpenUI's agent setup

OpenUI's [build-agents guide](https://www.openui.com/docs/build-agents) asks for two changes, and the plugin wires both directly into Paseo:

| OpenUI step | In this plugin |
| --- | --- |
| Backend adds the instructions generated from the component library to the system prompt | An `agent.open.before` hook injects a compact catalog index plus the on-demand `openui_docs` agent tool (`index.server.ts`, falling back to the full prompt when tools are disabled), respecting both global settings and the per-conversation composer toggle. |
| Chat UI renders the streamed OpenUI Lang | A timeline transformer splits assistant replies into prose and `openui-lang` blocks (`client/timeline.tsx`), rendered natively with OpenUI's React Native `Renderer` (`client/block.tsx`). |
| User actions go back to the agent as a new turn, with form values | `@ToAssistant` and follow-ups send the label and form values as JSON to the agent (`shared/action-message.ts`). `@OpenUrl` opens `https:`/`http:`/`mailto:` links safely. |

## Components (63 total)

All components are built with pure React Native primitives and Paseo theme tokens, so they run identically on desktop, browser, iOS, and Android with zero iframe/WebView overhead.

| Group | Components |
| --- | --- |
| Content & cards | `Card` (with optional `sources`), `CardHeader`, `InlineHeader`, `TextContent`, `MarkDownRenderer`, `Callout`, `CodeBlock`, `Image`, `Separator`, `Tag`, `TagBlock`, `ContextCardBlock`/`ContextCardItem`, `EntityList` (with optional `header`/`footer`) |
| Status | `Metric`, `Progress`, `Steps`/`StepsItem`, `ListBlock`/`ListItem` |
| Tables & charts | `Table` (with optional `sortable`) / `Col`, `BarChart` (+/- baseline), `HorizontalBarChart` (+/- baseline), `LineChart`, `AreaChart`, `PieChart`, `SingleStackedBarChart`, `ScatterChart`/`ScatterSeries`/`Point`, `Series` |
| Forms | `Form`, `FormControl`, `Input`, `TextArea`, `Select`/`SelectItem`, `DatePicker` (single & range), `Slider`, `CheckBoxGroup`/`CheckBoxItem`, `RadioGroup`/`RadioItem`, `SwitchGroup`/`SwitchItem`, `Chips`/`ChipItem`, `OptionCards`/`OptionCard` |
| Buttons | `Button`, `IconButton`, `Buttons`, `FollowUpBlock`/`FollowUpItem` |
| Layout | `Stack`, `Tabs`/`TabItem`, `Accordion`/`AccordionItem`, `SectionBlock`/`SectionItem`, `Carousel` |

## Commands and settings

- `/openui-demo [dashboard|form|plan|reactive]` inserts an example block without a model call.
- `/openui-playground` opens a live editor with instant preview.
- The composer includes an **OpenUI** toggle to enable or disable OpenUI instructions per conversation.
- The Command Center has entries for the playground, the demo, and the settings.
- Settings > Plugins > OpenUI controls default instruction injection, **Prompt delivery** (`On-demand (index + tool)` vs `Full prompt`), and reactive state (`$variables` and built-in functions).

## Install

```bash
paseo plugin install git:AFutureD/paseo-plugin-openui
```

Or from a local clone: `paseo plugin install /absolute/path/to/paseo-plugin-openui`. Requires Paseo 0.20.0 or later.

## Project layout

```text
index.client.tsx      App entry: composer toggle, commands, Command Center items, playground, settings, timeline
index.server.ts       Daemon entry: system prompt index/full hook, `openui_docs` tool, settings, demo RPC
client/               Runs in the Paseo app (React Native, desktop and mobile)
  components/         Native UI components (content, data, inputs, layout, safe-icon)
  state-cache.ts      Bounded LRU cache for per-block form and reactive state
  vendor/             React Native build of @openuidev/react-lang + observability
shared/               Runs in both: component spec, prompt builder & doc slicer, block splitting, action formatting, settings
  prompts/            Single-purpose prompt text modules (preamble, index rules, examples, tool description)
  vendor/lang-core/   @openuidev/lang-core, the OpenUI Lang parser
```

## Develop

```bash
npm install
npm run typecheck
npm test
paseo plugin install "$PWD"
paseo plugin reload openui
```

`npm test` runs the tests in `shared/` with Node's built-in TypeScript support (Node 22.18 or later).

### Vendored packages

Three OpenUI packages are vendored, all MIT licensed, so the plugin has no runtime npm dependencies and installs from Git without an npm step:

- `shared/vendor/lang-core/` is `@openuidev/lang-core` 1.3.0. Its imports of `zod/v4` and `zod/v4/core` point at `zod`. Paseo's compiler treats every `zod/*` path as external, and the app gives plugin client code only `zod` itself, so the unchanged package fails to load in the app.
- `client/vendor/react-lang.native.mjs` is the React Native build of `@openuidev/react-lang` 1.3.0, importing the vendored lang-core and observability.
- `client/vendor/observability/` is `@openuidev/observability` 0.0.4, unchanged.

None of them is an npm dependency, so OpenUI's install-time telemetry script never runs. The plugin's server process also sets `OPENUI_TELEMETRY_DISABLED=1`.

## License

MIT. OpenUI is MIT licensed by Thesys Inc.
