# OpenUI for Paseo

Agents answer with [OpenUI Lang](https://www.openui.com/docs/openui-lang) generative UI rendered inline in the Paseo chat: metrics, tables, charts, plans, tabs and forms that talk back to the agent. Blocks render while the reply streams.

Inspired by [anh-chu/paseo-plugin-genui](https://github.com/anh-chu/paseo-plugin-genui), but built on OpenUI's open language, parser and renderer instead of a custom DSL.

## What an answer looks like

The agent keeps writing Markdown and embeds a block where UI helps:

~~~md
The branch cuts 38 kB, mostly from the editor chunk.

```openui-lang
root = Card([header, kpis, chart, next])
header = CardHeader("Bundle size", "main vs. this branch")
kpis = Stack([m1, m2], "row")
m1 = Metric("Total", "412 kB", "-38 kB", "success")
m2 = Metric("Chunks", 14, "+2", "warning")
chart = HorizontalBarChart(["vendor", "app", "editor"], [Series("main", [190, 120, 80]), Series("branch", [180, 110, 72])])
next = FollowUpBlock([FollowUpItem("Split the editor chunk")])
```
~~~

Paseo shows the sentence as text and the block as a card. Clicking the follow-up sends `[OpenUI] Split the editor chunk` to the agent.

## Two renderers

Settings > Plugins > OpenUI > Components, or `/openui-renderer native|web`, picks how blocks are drawn. The choice also picks the instructions that new agents receive.

| | Native (default) | Web (OpenUI official) |
| --- | --- | --- |
| Components | 47, written for this plugin with React Native views | 84, OpenUI's own chat library (`@openuidev/react-ui`) |
| How a block is drawn | Native views in the chat, on desktop and phone | A sandboxed page in Paseo's `HtmlFrame`, one per block |
| Cost per block | Nothing extra | About 3.5 MB of page to load |
| Instructions added to the system prompt | About 17k characters | About 58k characters |

An agent keeps the instructions it received when it opened. After switching, open a new agent: blocks written for the other component set report unknown components.

## How it maps to OpenUI's agent setup

OpenUI's [build-agents guide](https://www.openui.com/docs/build-agents) asks for two changes, and the plugin makes both inside Paseo:

| OpenUI step | In this plugin |
| --- | --- |
| Backend adds the instructions generated from the component library to the system prompt | An `agent.open.before` hook appends them to every interactive agent (`index.server.ts`). Native instructions come from `shared/prompt.ts`; web instructions are generated from OpenUI's library at build time (`shared/generated/official-prompt.ts`). |
| Chat UI renders the streamed OpenUI Lang | A timeline transformer splits each assistant message into prose and `openui-lang` blocks (`client/timeline.tsx`). Native blocks run OpenUI's `Renderer` with React Native components (`client/block.tsx`); web blocks post the code to the frame page (`client/frame-block.tsx`, `frame/src/main.tsx`). |
| User actions go back to the agent as a new turn, with form values | `@ToAssistant` and follow-ups send the label and the form values as JSON to the agent (`shared/action-message.ts`). |

## Native components

Names and argument order follow OpenUI's built-in chat library, with `Card` as the root.

| Group | Components |
| --- | --- |
| Content | `Card`, `CardHeader`, `TextContent`, `MarkDownRenderer`, `Callout`, `CodeBlock`, `Image`, `Separator`, `Tag`, `TagBlock`, `EntityList` |
| Status | `Metric`, `Progress`, `Steps`/`StepsItem`, `ListBlock`/`ListItem` |
| Tables & charts | `Table`/`Col`, `BarChart`, `HorizontalBarChart`, `LineChart`, `AreaChart`, `PieChart`, `Series` |
| Forms | `Form`, `FormControl`, `Input`, `TextArea`, `Select`/`SelectItem`, `Slider`, `CheckBoxGroup`/`CheckBoxItem`, `RadioGroup`/`RadioItem`, `SwitchGroup`/`SwitchItem` |
| Buttons | `Button`, `Buttons`, `FollowUpBlock`/`FollowUpItem` |
| Layout | `Stack`, `Tabs`/`TabItem`, `Accordion`/`AccordionItem` |

## Commands and settings

- `/openui-demo [dashboard|form|plan|reactive]` inserts an example block without a model call.
- `/openui-playground` opens a live editor.
- `/openui-renderer [native|web]` switches the renderer. Without an argument it toggles.
- The Command Center has entries for the playground, the demo and the settings.
- Settings > Plugins > OpenUI also turns the instructions and reactive state (`$variables` and built-in functions) on or off.

The demos and the playground always use the native components.

## Install

```bash
paseo plugin install git:AFutureD/paseo-plugin-openui
```

Or from a local clone: `paseo plugin install /absolute/path/to/paseo-plugin-openui`. Requires Paseo 0.20.0 or later.

## Project layout

```text
index.client.tsx      App entry: commands, Command Center items, playground, settings screen, timeline
index.server.ts       Daemon entry: system prompt instructions, settings, the demo RPC
client/               Runs in the Paseo app (React Native, desktop and phone)
  components/         The native components
  vendor/             React Native build of @openuidev/react-lang
  generated/          The web renderer's page, built from frame/ (do not edit)
shared/               Runs in both: component spec, prompts, block splitting, settings, frame protocol
  vendor/lang-core/   @openuidev/lang-core, the OpenUI Lang parser
  generated/          OpenUI's official instructions, built from frame/ (do not edit)
frame/                Separate project that builds the web renderer's page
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

### Rebuild the web renderer

The page and the official instructions are committed, so installing the plugin needs no build. After changing `frame/src/` or upgrading OpenUI's web packages, rebuild both files and commit them:

```bash
cd frame
corepack pnpm install
OPENUI_TELEMETRY_DISABLED=1 node build.mjs
```

The build bundles React, `@openuidev/react-ui` and its styles into one HTML string (`client/generated/frame-html.ts`) and writes the instructions generated from OpenUI's chat library (`shared/generated/official-prompt.ts`). `frame/out-meta.json` is esbuild's metafile, for checking what takes space in the page.

### Vendored packages

Three OpenUI packages are vendored, all MIT licensed, so the plugin has no runtime npm dependencies and installs from Git without an npm step:

- `shared/vendor/lang-core/` is `@openuidev/lang-core` 1.3.0. Its imports of `zod/v4` and `zod/v4/core` point at `zod`. Paseo's compiler treats every `zod/*` path as external, and the app gives plugin client code only `zod` itself, so the unchanged package fails to load in the app.
- `client/vendor/react-lang.native.mjs` is the React Native build of `@openuidev/react-lang` 1.3.0, importing the vendored lang-core and observability. The npm package resolves to its web build under Paseo's compiler and depends on DOM-only devtools.
- `client/vendor/observability/` is `@openuidev/observability` 0.0.4, unchanged. It is the event bus react-lang reports to; nothing in the plugin listens to it.

To update them, copy the `dist` files from the new releases and repeat the import changes described in each file's header comment.

None of them is an npm dependency, so OpenUI's install-time telemetry script never runs. The plugin's server process sets `OPENUI_TELEMETRY_DISABLED=1`, and the web renderer's page is allowed no network origins.

## License

MIT. OpenUI is MIT licensed by Thesys Inc.
