import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

/** Per-agent metadata key set via the composer control. */
export const AGENT_ENABLED_KEY = "openui.enabled";

export const promptModeSchema = z.enum(["on-demand", "full"]);
export type PromptMode = z.infer<typeof promptModeSchema>;

export const openUiSettingsSchema = z.object({
  /** Append the OpenUI Lang instructions to every interactive agent's system prompt. */
  autoInstructions: z.boolean().default(true),
  /** Inject only a compact index + `openui_docs` tool when the provider supports tools; falls back to full prompt. */
  promptMode: promptModeSchema.default("on-demand"),
  /** Teach `$variables` and built-in functions, for UI that reacts without a new turn. */
  reactiveState: z.boolean().default(true),
});

export type OpenUiSettingsValues = z.infer<typeof openUiSettingsSchema>;

export const DEFAULT_SETTINGS: OpenUiSettingsValues = {
  autoInstructions: true,
  promptMode: "on-demand",
  reactiveState: true,
};

export const openUiSettings = defineSettings({
  id: "preferences",
  scope: "host",
  version: 1,
  schema: openUiSettingsSchema,
});
