// The page inside Paseo's HtmlFrame: renders one OpenUI Lang block with OpenUI's official
// chat components. The app sends the program (again on every streaming chunk) and the theme;
// the page reports actions, parse errors and field values back.
import "@openuidev/react-ui/components.css";
import { Renderer, type ActionEvent, type OpenUIError } from "@openuidev/react-lang";
import { ThemeProvider, type Theme } from "@openuidev/react-ui";
import { openuiChatLibrary } from "@openuidev/react-ui/genui-lib";
import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { FrameColors, FramePageMessage, FrameRenderMessage } from "../../shared/frame-protocol";

function post(message: FramePageMessage) {
  window.parent.postMessage(message, "*");
}

function isRenderMessage(value: unknown): value is FrameRenderMessage {
  return !!value && typeof value === "object" && (value as { type?: unknown }).type === "render";
}

/** Paseo's palette mapped onto OpenUI's theme keys, so blocks sit in the chat without a seam. */
function paseoTheme(colors: FrameColors): Theme {
  return {
    background: "transparent",
    foreground: colors.surface1,
    popoverBackground: colors.surface1,
    textNeutralPrimary: colors.foreground,
    textNeutralSecondary: colors.foregroundMuted,
    textNeutralLink: colors.accent,
    textBrand: colors.accent,
    interactiveAccentDefault: colors.accent,
    textSuccessPrimary: colors.statusSuccess,
    textAlertPrimary: colors.statusWarning,
    textDangerPrimary: colors.statusDanger,
  };
}

function toFrameErrors(errors: OpenUIError[]) {
  return errors.map((error) => ({
    code: String(error.code ?? "error"),
    message: String(error.message),
    severity: error.severity,
    statementId: error.statementId,
    component: error.component,
  }));
}

function App() {
  const [message, setMessage] = useState<FrameRenderMessage | null>(null);
  // Remembered field values apply to the first mount only.
  const initialState = useRef<Record<string, unknown> | undefined>(undefined);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isRenderMessage(event.data)) return;
      const next = event.data;
      setMessage((previous) => {
        if (!previous) initialState.current = next.initialState;
        return next;
      });
    };
    window.addEventListener("message", onMessage);
    // The app may post before this listener exists; asking for the program avoids a race.
    post({ type: "ready" });
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const theme = useMemo(() => (message ? paseoTheme(message.colors) : undefined), [message?.colors]);

  useEffect(() => {
    if (!message) return;
    document.documentElement.style.colorScheme = message.appearance;
    document.body.style.color = message.colors.foreground;
  }, [message?.appearance, message?.colors]);

  if (!message || !theme) return null;
  return (
    <ThemeProvider mode={message.appearance} lightTheme={theme} darkTheme={theme}>
      <Renderer
        response={message.code}
        library={openuiChatLibrary}
        isStreaming={!message.complete}
        initialState={initialState.current}
        onAction={(event: ActionEvent) =>
          post({
            type: "action",
            event: {
              type: event.type,
              params: event.params as Record<string, unknown> | undefined,
              humanFriendlyMessage: event.humanFriendlyMessage,
              formName: event.formName,
              formState: event.formState as Record<string, unknown> | undefined,
            },
          })
        }
        onError={(errors: OpenUIError[]) => post({ type: "errors", errors: toFrameErrors(errors) })}
        onStateUpdate={(state: Record<string, unknown>) => post({ type: "state", state })}
      />
    </ThemeProvider>
  );
}

const style = document.createElement("style");
style.textContent = "html,body{margin:0;padding:0;background:transparent}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}";
document.head.appendChild(style);

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<App />);
  // Report the content height whenever it changes; the app sizes the frame to it.
  let last = 0;
  new ResizeObserver(() => {
    const height = Math.ceil(container.getBoundingClientRect().height);
    if (height !== last) {
      last = height;
      post({ type: "height", height });
    }
  }).observe(container);
}
