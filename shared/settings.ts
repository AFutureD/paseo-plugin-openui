import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const openUiSettingsSchema = z.object({
  /** Append the OpenUI Lang instructions to every interactive agent's system prompt. */
  autoInstructions: z.boolean().default(true),
  /** Teach `$variables` and built-in functions, for UI that reacts without a new turn. */
  reactiveState: z.boolean().default(true),
  /**
   * "native": this plugin's React Native components. "web": OpenUI's official web components in a
   * sandboxed HtmlFrame, with OpenUI's own component list in the instructions.
   */
  renderer: z.enum(["native", "web"]).default("native"),
});

export type OpenUiSettingsValues = z.infer<typeof openUiSettingsSchema>;

export const DEFAULT_SETTINGS: OpenUiSettingsValues = { autoInstructions: true, reactiveState: true, renderer: "native" };

export const openUiSettings = defineSettings({
  id: "preferences",
  scope: "host",
  version: 1,
  schema: openUiSettingsSchema,
});
