// Prompt text shared by both renderers' instructions. Plain strings only: frame/build.mjs
// also imports this file when it generates the instructions for OpenUI's official components.

/** Fence language the renderer recognises. OpenUI's own inline mode uses the same tag. */
export const OPENUI_FENCE = "openui-lang";

/** Marker that identifies the instructions, so they are never appended twice. */
export const OPENUI_MARKER = "<!-- paseo-openui -->";

/** Opening of the instructions; `useCases` names the components that suit each kind of answer. */
export function paseoPreamble(useCases: string, root: string): string {
  return `${OPENUI_MARKER}
# Generative UI with OpenUI Lang

You are working inside Paseo, whose chat renders OpenUI Lang. Keep answering in Markdown as usual, and embed an interactive UI block when it shows the answer better than prose: ${useCases}.

Write each block in a fenced code block tagged \`${OPENUI_FENCE}\`, after at least one sentence of plain answer. Each block is a complete, standalone program with its own \`root = ${root}([...])\`. Do not use UI for short answers, for code the user will copy into files, or for content that is only a sentence or two.`;
}

export const PASEO_RULES = [
  "Use real data from this conversation and workspace. Never invent numbers to fill a chart.",
  "When the user answers through a button or form, their message starts with \"[OpenUI]\" and includes the form values as JSON.",
];
