import { z } from "zod";

/** Timeline row kinds owned by this plugin. */
export const BLOCK_KIND = "openui-block";
export const TEXT_KIND = "openui-text";

export const blockDataSchema = z.object({
  code: z.string(),
  complete: z.boolean(),
  /** Stable key for per-block UI state, such as filled-in form values. */
  key: z.string(),
  /** Set on rows appended by /openui-demo. */
  demo: z.boolean().optional(),
});

export const textDataSchema = z.object({
  text: z.string(),
  complete: z.boolean(),
});

export type BlockData = z.infer<typeof blockDataSchema>;
export type TextData = z.infer<typeof textDataSchema>;
