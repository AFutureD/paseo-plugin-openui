import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

/** Appends an example OpenUI block to an agent's timeline, without a model call. */
export const appendDemoRpc = defineRpc({
  name: "openui.demo.append",
  input: z.object({
    agentId: z.string(),
    example: z.string().optional(),
  }),
  output: z.object({ appended: z.boolean(), name: z.string() }),
});
