import type { PluginTimelineItem } from "@getpaseo/plugin";
import {
  openExternalUrl,
  usePaseo,
  type PluginClientContext,
  type PluginTimelineItemProps,
} from "@getpaseo/plugin/client";
import { Markdown, useToast } from "@getpaseo/plugin/client/ui";
import { useCallback, useRef } from "react";
import { actionToMessage, isAllowedExternalUrl, repairMessage, type ActionLike } from "../shared/action-message";
import { hasOpenUiFence, splitOpenUi } from "../shared/segment";
import { BLOCK_KIND, blockDataSchema, TEXT_KIND, textDataSchema, type BlockData, type TextData } from "../shared/timeline";
import { OpenUiBlock } from "./block";

const OPENUI_FENCE_START = /(^|\r?\n) {0,3}(`{3,}|~{3,})\s*openui(-lang)?\b/;

/** Short, stable fingerprint of text before the first OpenUI fence, so streaming chunks do not churn the key. */
function stablePrefixFingerprint(text: string): string {
  const match = OPENUI_FENCE_START.exec(text);
  const prefix = match ? text.slice(0, match.index).trim() : text;
  const head = (prefix || "openui").slice(0, 200);
  let hash = 5381;
  for (let i = 0; i < head.length; i++) hash = ((hash << 5) + hash + head.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

export function transformAssistantText(
  text: string,
  streaming: boolean,
  messageKey?: string,
): PluginTimelineItem[] | undefined {
  if (!hasOpenUiFence(text)) return undefined;
  const segments = splitOpenUi(text, streaming);
  // Only take over rendering when there is an actual OpenUI block (ignore fences nested in ```md examples).
  if (!segments.some((segment) => segment.kind === "block")) return undefined;
  const base = messageKey ?? stablePrefixFingerprint(text);
  let blockIndex = 0;
  return segments.map((segment, index): PluginTimelineItem => {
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
  const sendingRef = useRef(false);
  return useCallback(
    async (message: string) => {
      // Guard against accidental double-taps while a send is in flight.
      if (sendingRef.current) return;
      sendingRef.current = true;
      const agent = paseo.agents.ref(agentId);
      try {
        try {
          await agent.send(message, { activeTurnBehavior: "queue" });
        } catch {
          // Hosts without non-agent queue support reject the option; send normally and surface its error.
          try {
            await agent.send(message);
          } catch (fallbackError) {
            toast.show(
              `Could not send to the agent: ${fallbackError instanceof Error ? fallbackError.message : String(fallbackError)}`,
              { variant: "error" },
            );
          }
        }
      } finally {
        sendingRef.current = false;
      }
    },
    [agentId, paseo, toast],
  );
}

function BlockItem({ agentId, item, timestamp, theme, layout }: PluginTimelineItemProps<BlockData>) {
  const send = useSendToAgent(agentId);
  const toast = useToast();

  const onAction = useCallback(
    (event: ActionLike) => {
      if (event.type === "open_url") {
        const url = event.params?.url;
        if (typeof url === "string") {
          if (isAllowedExternalUrl(url)) void openExternalUrl(url);
          else toast.show("Blocked unsupported link protocol", { variant: "warning" });
        }
        return;
      }
      if (event.type === "continue_conversation") void send(actionToMessage(event));
    },
    [send, toast],
  );
  const onRepair = useCallback(
    (errors: { code: string; message: string }[]) => void send(repairMessage(item.data.code, errors)),
    [item.data.code, send],
  );

  // Namespace per-block state by agent and timestamp so identical opening text in
  // separate turns or chats never collides.
  const stateKey = `${agentId}:${timestamp.getTime()}:${item.data.key}`;

  return (
    <OpenUiBlock
      code={item.data.code}
      complete={item.data.complete}
      stateKey={stateKey}
      theme={theme}
      compact={layout.compact}
      onAction={onAction}
      onRepair={item.data.demo ? undefined : onRepair}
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
        const items = transformAssistantText(item.text, phase === "streaming", item.messageId);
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
