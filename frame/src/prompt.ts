// Agent instructions for OpenUI's official chat components, run by build.mjs at build time.
// The daemon cannot load React components, so the text is generated here and committed.
import { openuiChatAdditionalRules, openuiChatLibrary, openuiChatPromptOptions } from "@openuidev/react-ui/genui-lib";
import { PASEO_RULES, paseoPreamble } from "../../shared/prompt-common.ts";

const PREAMBLE = paseoPreamble(
  "comparisons and metrics (Table, charts, MetricIndicatorInline), plans and progress (Steps), choices you need from the user (Buttons, Form, FollowUpBlock, OptionCards), or several views of one result (Tabs, Accordion, Carousel)",
  String(openuiChatLibrary.root ?? "Card"),
);

export function buildOfficialPrompts(): { reactive: string; plain: string } {
  const build = (bindings: boolean) =>
    openuiChatLibrary.prompt({
      ...openuiChatPromptOptions,
      preamble: PREAMBLE,
      additionalRules: [...(openuiChatPromptOptions.additionalRules ?? openuiChatAdditionalRules), ...PASEO_RULES],
      bindings,
      inlineMode: true,
    });
  return { reactive: build(true), plain: build(false) };
}
