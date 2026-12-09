OpenUI lets agents answer with interactive UI inside the Paseo chat. Alongside their normal Markdown, agents can write a small [OpenUI Lang](https://www.openui.com/docs/openui-lang) program in a fenced `openui-lang` block, and Paseo renders it in place: metrics, tables, bar, line, area and pie charts, step-by-step plans, tabs, callouts, and forms.

## How it works

When an agent opens, the plugin appends the OpenUI Lang instructions (syntax, component signatures and examples) to its system prompt. While the reply streams, the plugin splits it into prose and `openui-lang` blocks and renders each block in place. Blocks fill in progressively as lines arrive, and follow your Paseo theme.

Buttons, follow-up suggestions and forms send a message back to the agent, prefixed with `[OpenUI]` and including the form values as JSON. Links open in your browser. With reactive state on, sliders and selects can update a block without sending anything.

## Settings

- Components: how blocks are drawn.
  - Native (default): 47 components drawn with native views, on desktop and phone.
  - Web (OpenUI official): OpenUI's own 84 components, drawn in a sandboxed web page for each block.
- Teach agents OpenUI Lang: adds the instructions to every interactive agent when it opens. Turn it off to stop sending the instructions; blocks that agents already wrote still render.
- Reactive state: also teaches `$variables` and built-in functions. This makes the instructions longer.

## Tools

- `/openui-demo [dashboard|form|plan|reactive]` inserts an example block into the current chat without calling the model.
- `/openui-playground` and the Command Center item "OpenUI: Open playground" open an editor that renders OpenUI Lang as you type.
- `/openui-renderer [native|web]` switches the Components setting from the chat.

## Limits

- The plugin reads nothing from your workspace and makes no network requests.
- An agent keeps the instructions it received when it opened. After switching Components, open a new agent; blocks written for the other component set report unknown components.
- Web blocks each load about 3.5 MB of page, and their instructions are about 3.5 times longer than the native ones. The web page may not load outside resources, so remote images do not show there. Native blocks load images only from `https` URLs.
- The demos and the playground always use the native components.
- Native charts favour readability over precision.
- The ACP adapter does not pass system instructions to its providers, so agents on ACP providers do not learn OpenUI Lang automatically.
- Requires Paseo 0.20.0 or later.
