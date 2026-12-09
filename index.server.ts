import type { PluginServerContext } from "@getpaseo/plugin/server";
import { findExample } from "./shared/examples";
import { OFFICIAL_PROMPTS } from "./shared/generated/official-prompt";
import { buildOpenUiInstructions, OPENUI_MARKER } from "./shared/prompt";
import { appendDemoRpc } from "./shared/rpc";
import { DEFAULT_SETTINGS, openUiSettings, type OpenUiSettingsValues } from "./shared/settings";
import { BLOCK_KIND, type BlockData } from "./shared/timeline";

export default function contribute(server: PluginServerContext) {
  // OpenUI's runtime telemetry is off unless enabled; keep it off in this subprocess regardless.
  process.env.OPENUI_TELEMETRY_DISABLED = "1";

  const settings = server.registerSettings(openUiSettings);
  let current: OpenUiSettingsValues = DEFAULT_SETTINGS;
  const apply = (state: { status: string; values?: unknown }) => {
    if (state.status === "ready" && state.values) current = { ...DEFAULT_SETTINGS, ...(state.values as Partial<OpenUiSettingsValues>) };
  };
  void settings.read().then(apply, (error: unknown) => console.error("[openui] settings read failed", error));
  const unsubscribe = settings.subscribe(apply);

  const prompts = new Map<boolean, string>();
  const instructions = ({ reactiveState, renderer }: OpenUiSettingsValues) => {
    // The web renderer uses OpenUI's own component list, generated when the page is built.
    if (renderer === "web" && OFFICIAL_PROMPTS) return reactiveState ? OFFICIAL_PROMPTS.reactive : OFFICIAL_PROMPTS.plain;
    let prompt = prompts.get(reactiveState);
    if (!prompt) {
      prompt = buildOpenUiInstructions({ reactiveState });
      prompts.set(reactiveState, prompt);
    }
    return prompt;
  };

  server.addHook("agent.open.before", async ({ request }) => {
    if (!current.autoInstructions || request.background || request.purpose === "history") return undefined;
    const existing = request.appendSystemPrompt ?? [];
    if (existing.some((entry) => entry.includes(OPENUI_MARKER))) return undefined;
    return { ...request, appendSystemPrompt: [...existing, instructions(current)] };
  });

  let demoSeq = 0;
  server.handle(appendDemoRpc, async ({ agentId, example }, { paseo }) => {
    const found = findExample(example);
    const id = `openui-demo-${Date.now().toString(36)}-${++demoSeq}`;
    const data: BlockData = { code: found.code, complete: true, key: id, demo: true };
    await paseo.agents.ref(agentId).timeline.append({ type: "plugin", id, kind: BLOCK_KIND, version: 1, data });
    return { appended: true, name: found.name };
  });

  return () => {
    unsubscribe();
  };
}
