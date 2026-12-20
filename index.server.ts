import { defineAgentTool, type AgentToolDefinition, type PluginServerContext } from "@getpaseo/plugin/server";
import { z } from "zod";
import { findExample } from "./shared/examples";
import {
  buildOpenUiIndexInstructions,
  buildOpenUiInstructions,
  lookupOpenUiDocs,
  OPENUI_DOC_TOPICS,
  OPENUI_DOCS_TOOL,
  OPENUI_MARKER,
} from "./shared/prompt";
import { OPENUI_DOCS_TOOL_DESCRIPTION } from "./shared/prompts/tool-description";
import { appendDemoRpc } from "./shared/rpc";
import {
  AGENT_ENABLED_KEY,
  DEFAULT_SETTINGS,
  openUiSettings,
  type OpenUiSettingsValues,
} from "./shared/settings";
import { BLOCK_KIND, type BlockData } from "./shared/timeline";

interface SessionOpenCapabilities {
  tools?: boolean;
  disabledTools?: readonly string[];
  appendSystemPrompt?: boolean;
}

function readEnabledOverride(metadata: Readonly<Record<string, unknown>> | undefined): boolean | undefined {
  const value = metadata?.[AGENT_ENABLED_KEY];
  return typeof value === "boolean" ? value : undefined;
}

function readCapabilities(request: unknown): SessionOpenCapabilities | undefined {
  if (!request || typeof request !== "object") return undefined;
  const caps = (request as { capabilities?: unknown }).capabilities;
  return caps && typeof caps === "object" ? (caps as SessionOpenCapabilities) : undefined;
}

const openUiDocsInput = z.object({
  components: z
    .array(z.string())
    .optional()
    .describe(
      'Exact component names to look up (e.g. ["Metric", "Table", "BarChart"]). Paired child components and group notes are included automatically.',
    ),
  topics: z
    .array(z.enum(OPENUI_DOC_TOPICS))
    .optional()
    .describe(
      "Reference sections or component groups to load: syntax, actions, reactive, examples, content, status, charts, forms, buttons, layout, all.",
    ),
});

function createOpenUiDocsTool(reactiveState: boolean): AgentToolDefinition {
  return defineAgentTool({
    name: OPENUI_DOCS_TOOL,
    title: "OpenUI Lang Docs",
    description: OPENUI_DOCS_TOOL_DESCRIPTION,
    input: openUiDocsInput,
    execute(input) {
      return { text: lookupOpenUiDocs(input, { reactiveState }) };
    },
  });
}

export default function contribute(server: PluginServerContext) {
  // OpenUI's runtime telemetry is off unless enabled; keep it off in this subprocess regardless.
  process.env.OPENUI_TELEMETRY_DISABLED = "1";

  const settings = server.registerSettings(openUiSettings);
  let current: OpenUiSettingsValues = DEFAULT_SETTINGS;
  const apply = (state: { status: string; values?: unknown }) => {
    if (state.status === "ready" && state.values) {
      current = { ...DEFAULT_SETTINGS, ...(state.values as Partial<OpenUiSettingsValues>) };
    }
  };
  // Await initial read in hooks so early agent opens never observe stale defaults.
  const settingsReady = settings.read().then(apply, (error: unknown) => {
    console.error("[openui] settings read failed", error);
  });
  const unsubscribe = settings.subscribe(apply);

  const fullPrompts = new Map<boolean, string>();
  const indexPrompts = new Map<boolean, string>();
  const docsTools = new Map<boolean, AgentToolDefinition>();

  const getFullPrompt = (reactiveState: boolean) => {
    let prompt = fullPrompts.get(reactiveState);
    if (!prompt) {
      prompt = buildOpenUiInstructions({ reactiveState });
      fullPrompts.set(reactiveState, prompt);
    }
    return prompt;
  };

  const getIndexPrompt = (reactiveState: boolean) => {
    let prompt = indexPrompts.get(reactiveState);
    if (!prompt) {
      prompt = buildOpenUiIndexInstructions({ reactiveState });
      indexPrompts.set(reactiveState, prompt);
    }
    return prompt;
  };

  const getDocsTool = (reactiveState: boolean) => {
    let tool = docsTools.get(reactiveState);
    if (!tool) {
      tool = createOpenUiDocsTool(reactiveState);
      docsTools.set(reactiveState, tool);
    }
    return tool;
  };

  server.addHook("agent.open.before", async ({ request }) => {
    await settingsReady;
    if (request.background || request.purpose === "history") return undefined;
    const enabled = readEnabledOverride(request.metadata) ?? current.autoInstructions;
    if (!enabled) return undefined;

    const capabilities = readCapabilities(request);
    if (capabilities?.appendSystemPrompt === false) return undefined;

    const existing = request.appendSystemPrompt ?? [];
    if (existing.some((entry) => entry.includes(OPENUI_MARKER))) return undefined;

    const canAttachTool =
      current.promptMode === "on-demand" &&
      Array.isArray(request.tools) &&
      capabilities?.tools !== false &&
      !(capabilities?.disabledTools?.includes(OPENUI_DOCS_TOOL) ?? false);

    if (canAttachTool) {
      const hasTool = request.tools.some((tool) => tool.name === OPENUI_DOCS_TOOL);
      return {
        ...request,
        appendSystemPrompt: [...existing, getIndexPrompt(current.reactiveState)],
        tools: hasTool ? request.tools : [...request.tools, getDocsTool(current.reactiveState)],
      };
    }

    return {
      ...request,
      appendSystemPrompt: [...existing, getFullPrompt(current.reactiveState)],
    };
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
