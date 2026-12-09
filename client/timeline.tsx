import type { PluginTimelineItem } from "@getpaseo/plugin";
import {
  openExternalUrl,
  usePaseo,
  useSettings,
  type PluginClientContext,
  type PluginTimelineItemProps,
} from "@getpaseo/plugin/client";
import { Markdown, useToast } from "@getpaseo/plugin/client/ui";
import { useCallback } from "react";
import { actionToMessage, repairMessage, type ActionLike } from "../shared/action-message";
import { hasOpenUiFence, splitOpenUi } from "../shared/segment";
import { DEFAULT_SETTINGS, openUiSettings } from "../shared/settings";
import { BLOCK_KIND, blockDataSchema, TEXT_KIND, textDataSchema, type BlockData, type TextData } from "../shared/timeline";
import { OpenUiBlock } from "./block";
import { FrameBlock } from "./frame-block";

/** Short, stable fingerprint of a message's opening text, for per-block state keys. */
function fingerprint(text: string): string {
  let hash = 5381;
  const head = text.slice(0, 200);
  for (let i = 0; i < head.length; i++) hash = ((hash << 5) + hash + head.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

export function transformAssistantText(text: string, streaming: boolean, messageKey?: string): PluginTimelineItem[] | undefined {
  if (!hasOpenUiFence(text)) return undefined;
  const base = messageKey ?? fingerprint(text);
  let blockIndex = 0;
  return splitOpenUi(text, streaming).map((segment, index): PluginTimelineItem => {
    if (segment.kind === "text") {
      const data: TextData = { text: segment.text, complete: !streaming };
      return { type: "plugin", id: `t${index}`, kind: TEXT_KIND, version: 1, data };
    }
    const data: BlockData = { code: segment.code, complete: segment.complete, key: `${base}:${blockIndex++}` };
    return { type: "plugin", id: `b${index}`, kind: BLOCK_KIND, version: 1, data };
  });
}

function useSendToAgent(agentId: string) {
  const paseo = usePaseo();
  const toast = useToast();
  return useCallback(
    async (message: string) => {
      const agent = paseo.agents.ref(agentId);
      try {
        await agent.send(message, { activeTurnBehavior: "queue" });
      } catch (error) {
        // Hosts without non-agent queue support reject the option; send normally instead.
        try {
          await agent.send(message);
        } catch {
          toast.show(`Could not send to the agent: ${error instanceof Error ? error.message : String(error)}`, {
            variant: "error",
          });
        }
      }
    },
    [agentId, paseo, toast],
  );
}

function BlockItem({ agentId, item, theme, layout }: PluginTimelineItemProps<BlockData>) {
  const send = useSendToAgent(agentId);
  const settings = useSettings(openUiSettings);
  const onAction = useCallback(
    (event: ActionLike) => {
      if (event.type === "open_url") {
        const url = event.params?.url;
        if (typeof url === "string") void openExternalUrl(url);
        return;
      }
      if (event.type === "continue_conversation") void send(actionToMessage(event));
    },
    [send],
  );
  const onRepair = useCallback(
    (errors: { code: string; message: string }[]) => void send(repairMessage(item.data.code, errors)),
    [item.data.code, send],
  );
  // Wait for the setting so a block does not mount one renderer and then swap to the other.
  if (settings.status === "loading") return null;
  const renderer = settings.status === "ready" ? (settings.values?.renderer ?? DEFAULT_SETTINGS.renderer) : DEFAULT_SETTINGS.renderer;
  const repair = item.data.demo ? undefined : onRepair;
  // The demos are written for the native component set, which the web renderer does not have.
  if (renderer === "web" && !item.data.demo) {
    return (
      <FrameBlock
        code={item.data.code}
        complete={item.data.complete}
        stateKey={item.data.key}
        theme={theme}
        onAction={onAction}
        onRepair={repair}
      />
    );
  }
  return (
    <OpenUiBlock
      code={item.data.code}
      complete={item.data.complete}
      stateKey={item.data.key}
      theme={theme}
      compact={layout.compact}
      onAction={onAction}
      onRepair={repair}
    />
  );
}

function TextItem({ item }: PluginTimelineItemProps<TextData>) {
  return <Markdown>{item.data.text}</Markdown>;
}

export function registerTimeline(client: PluginClientContext): () => void {
  const removers = [
    client.addTimelineTransformer({
      id: "openui-assistant",
      query: { itemType: "assistant_message" },
      transform({ item, phase }) {
        const items = transformAssistantText(item.text, phase === "streaming");
        return items ? { items } : undefined;
      },
    }),
    client.addTimelineRenderer({ kind: BLOCK_KIND, version: 1, schema: blockDataSchema, Component: BlockItem }),
    client.addTimelineRenderer({ kind: TEXT_KIND, version: 1, schema: textDataSchema, Component: TextItem }),
  ];
  return () => {
    for (const remove of removers) void remove();
  };
}
