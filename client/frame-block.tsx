// Renders a block with OpenUI's official web components inside Paseo's sandboxed HtmlFrame.
// The page itself is built from frame/ into client/generated/frame-html.ts.
import type { PluginTheme } from "@getpaseo/plugin";
import { HtmlFrame, type HtmlFrameErrorEvent, type HtmlFrameHandle } from "@getpaseo/plugin/client/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import {
  appearanceOf,
  isFramePageMessage,
  type FrameActionEvent,
  type FrameError,
  type FrameRenderMessage,
} from "../shared/frame-protocol";
import { BlockFooter } from "./block";
import { FRAME_HTML } from "./generated/frame-html";

// Field values survive remounts (timeline virtualization, tab switches) for this app session.
const stateCache = new Map<string, Record<string, unknown>>();

export interface FrameBlockProps {
  code: string;
  complete: boolean;
  stateKey?: string;
  theme: PluginTheme;
  onAction?: (event: FrameActionEvent) => void;
  onRepair?: (errors: FrameError[]) => void;
}

export function FrameBlock({ code, complete, stateKey, theme, onAction, onRepair }: FrameBlockProps) {
  const frame = useRef<HtmlFrameHandle>(null);
  const ready = useRef(false);
  const [errors, setErrors] = useState<FrameError[]>([]);
  const [frameError, setFrameError] = useState<string | null>(null);
  const [height, setHeight] = useState(48);

  const message = useMemo<FrameRenderMessage>(
    () => ({
      type: "render",
      code,
      complete,
      appearance: appearanceOf(theme.colors),
      colors: { ...theme.colors },
      initialState: stateKey ? stateCache.get(stateKey) : undefined,
    }),
    [code, complete, theme, stateKey],
  );
  const latest = useRef(message);
  latest.current = message;

  // Each streaming chunk re-sends the whole program; the page re-parses it, as OpenUI expects.
  useEffect(() => {
    if (ready.current) frame.current?.postMessage(message);
  }, [message]);

  const onMessage = useCallback(
    (value: unknown) => {
      if (!isFramePageMessage(value)) return;
      switch (value.type) {
        case "ready":
          ready.current = true;
          frame.current?.postMessage(latest.current);
          break;
        case "action":
          onAction?.(value.event);
          break;
        case "errors":
          setErrors(value.errors);
          break;
        case "state":
          if (stateKey) stateCache.set(stateKey, value.state);
          break;
        case "height":
          if (Number.isFinite(value.height) && value.height > 0) setHeight(Math.min(Math.ceil(value.height), 4000));
          break;
      }
    },
    [onAction, stateKey],
  );

  const onError = useCallback((event: HtmlFrameErrorEvent) => {
    if (event.type === "script" || event.type === "load") setFrameError(event.message);
  }, []);

  const blocking = complete ? errors.filter((error) => error.severity !== "warning") : [];
  return (
    <View style={{ gap: 6 }}>
      {/* The page measures its own content and reports it, so the frame follows streaming growth. */}
      <HtmlFrame ref={frame} html={FRAME_HTML} autoHeight={false} height={height} scrollEnabled={false} onMessage={onMessage} onError={onError} />
      {frameError ? (
        <Text selectable style={{ color: theme.colors.statusDanger, fontSize: 12 }}>
          The OpenUI page failed: {frameError}
        </Text>
      ) : null}
      <BlockFooter code={code} complete={complete} issues={blocking} theme={theme} onRepair={onRepair} />
    </View>
  );
}
