// Messages between the app and the sandboxed page (frame/) that renders OpenUI's
// official web components inside Paseo's HtmlFrame. Plain JSON in both directions.

export interface FrameColors {
  surface0: string;
  surface1: string;
  surface2: string;
  border: string;
  foreground: string;
  foregroundMuted: string;
  accent: string;
  accentForeground: string;
  statusSuccess: string;
  statusWarning: string;
  statusDanger: string;
}

export type FrameAppearance = "light" | "dark";

/** App → page. Sent on every change of the program, its streaming state or the theme. */
export interface FrameRenderMessage {
  type: "render";
  code: string;
  complete: boolean;
  appearance: FrameAppearance;
  colors: FrameColors;
  /** Field values remembered from an earlier mount of the same block. */
  initialState?: Record<string, unknown>;
}

export interface FrameActionEvent {
  type: string;
  params?: Record<string, unknown>;
  humanFriendlyMessage: string;
  formName?: string;
  formState?: Record<string, unknown>;
}

export interface FrameError {
  code: string;
  message: string;
  severity?: string;
  statementId?: string;
  component?: string;
}

/** Page → app. */
export type FramePageMessage =
  | { type: "ready" }
  | { type: "action"; event: FrameActionEvent }
  | { type: "errors"; errors: FrameError[] }
  | { type: "state"; state: Record<string, unknown> }
  /** Height of the rendered content in px; the app sizes the frame to it. */
  | { type: "height"; height: number };

export function isFramePageMessage(value: unknown): value is FramePageMessage {
  if (!value || typeof value !== "object") return false;
  const type = (value as { type?: unknown }).type;
  return type === "ready" || type === "action" || type === "errors" || type === "state" || type === "height";
}

/** Relative luminance of a #rgb/#rrggbb color; null for other formats. */
function luminance(color: string): number | null {
  const hex = color.trim().replace(/^#/, "");
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const channel = (i: number) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** Paseo themes carry colors only, so infer light or dark from the background. */
export function appearanceOf(colors: Pick<FrameColors, "surface0" | "foreground">): FrameAppearance {
  const background = luminance(colors.surface0);
  if (background !== null) return background < 0.4 ? "dark" : "light";
  const text = luminance(colors.foreground);
  return text !== null && text > 0.5 ? "dark" : "light";
}
