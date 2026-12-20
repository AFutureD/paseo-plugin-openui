OpenUI lets agents answer with interactive native UI inside the Paseo chat on desktop, browser, iOS, and Android. Alongside normal Markdown, agents can write an [OpenUI Lang](https://www.openui.com/docs/openui-lang) program in a fenced `openui-lang` block, and Paseo renders it inline: metrics, sortable tables, bar, horizontal bar, line, area, pie, stacked share, and scatter charts, step-by-step plans, collapsible sections, carousels, summary cards, callouts, and interactive forms.

## How it works

When an interactive agent opens, the plugin appends a compact OpenUI Lang catalog index to its system prompt and attaches the `openui_docs` tool so the agent fetches exact component signatures, syntax rules, actions, or examples only when needed. When tools are disabled on a session (or when Full prompt mode is selected), it falls back to appending the full instructions directly. While the reply streams, the plugin splits it into prose and `openui-lang` blocks and renders each block natively in place. Blocks fill in progressively as lines arrive and follow your Paseo theme.

Buttons, icon buttons, follow-up suggestions, clickable summary cards, and forms (including `OptionCards`, `Chips`, and `DatePicker`) send a message back to the agent prefixed with `[OpenUI]` and carrying form values as JSON. External links open only for `https:`, `http:`, and `mailto:` URLs. With reactive state enabled, sliders, chips, and selects can update a block without a new turn.

## Settings and controls

- Composer **OpenUI** toggle: enable or disable OpenUI instructions for a single conversation without changing the global default.
- Teach agents OpenUI Lang by default: adds instructions when an agent opens. Turning it off keeps already-written blocks rendering normally.
- Prompt delivery: choose between on-demand loading (short catalog index plus the `openui_docs` tool, with automatic fallback to the full prompt when tools are unavailable) and always injecting the full prompt.
- Reactive state: also enables `$variables` and built-in functions for client-side reactivity.

## Tools

- `/openui-demo [dashboard|form|plan|reactive]` inserts an example block into the current chat without calling the model.
- `/openui-playground` and the Command Center item "OpenUI: Open playground" open a live editor that renders OpenUI Lang as you type.

## Limits

- The plugin reads nothing from your workspace and makes no network requests of its own (images load only from `https` URLs when rendered).
- Native charts are drawn with React Native views rather than SVG, favouring speed, cross-platform support, and readability over publication-grade plotting.
- The ACP adapter does not pass system instructions to its providers, so agents on ACP providers do not learn OpenUI Lang automatically.
- Requires Paseo 0.20.0 or later.
