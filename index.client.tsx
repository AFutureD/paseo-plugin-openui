import { settingsRpc } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { EXAMPLES } from "./shared/examples";
import { appendDemoRpc } from "./shared/rpc";
import { DEFAULT_SETTINGS, openUiSettings, type OpenUiSettingsValues } from "./shared/settings";
import { PlaygroundScreen } from "./client/playground";
import { SettingsScreen } from "./client/settings-screen";
import { registerTimeline } from "./client/timeline";

export default function contribute(client: PluginClientContext) {
  const removeTimeline = registerTimeline(client);

  client.addScreen({ id: "playground", title: "OpenUI playground", Component: PlaygroundScreen });

  client.addSettingsScreen({ id: "preferences", title: "OpenUI", icon: "LayoutTemplate", Component: SettingsScreen });

  client.addSlashCommand({
    name: "openui-demo",
    description: "Insert an example OpenUI block into this chat",
    argumentHint: `[${EXAMPLES.map((example) => example.name).join("|")}]`,
    context: "agent",
    async onSubmit({ args, rpc, agent }) {
      await rpc(appendDemoRpc, { agentId: agent.id, example: args.trim() || undefined });
    },
  });

  client.addSlashCommand({
    name: "openui-playground",
    description: "Open the OpenUI playground",
    argumentHint: "",
    context: "workspace",
    onSubmit({ openScreen }) {
      openScreen({ screenId: "playground" });
    },
  });

  const preferences = settingsRpc(openUiSettings.id);
  client.addSlashCommand({
    name: "openui-renderer",
    description: "Render OpenUI blocks with native or web (OpenUI official) components",
    argumentHint: "[native|web]",
    context: "workspace",
    async onSubmit({ args, rpc }) {
      const state = await rpc(preferences.read, {});
      const stored = state.status === "ready" ? (state.values as Partial<OpenUiSettingsValues>) : {};
      const values: OpenUiSettingsValues = { ...DEFAULT_SETTINGS, ...stored };
      const wanted = args.trim().toLowerCase();
      const renderer = wanted === "native" || wanted === "web" ? wanted : values.renderer === "web" ? "native" : "web";
      const result = await rpc(preferences.write, { revision: state.revision, values: { ...values, renderer } });
      if (result.status !== "saved") throw new Error(`Could not switch the OpenUI renderer: ${result.error}`);
    },
  });

  client.addCommandCenterItem({
    id: "open-playground",
    title: "OpenUI: Open playground",
    icon: "LayoutTemplate",
    keywords: ["openui", "generative ui", "playground"],
    context: "global",
    onSelect({ openScreen }) {
      openScreen({ screenId: "playground" });
    },
  });

  client.addCommandCenterItem({
    id: "insert-demo",
    title: "OpenUI: Insert example block",
    icon: "Sparkles",
    keywords: ["openui", "demo", "example"],
    context: "agent",
    async onSelect({ rpc, agent }) {
      await rpc(appendDemoRpc, { agentId: agent.id });
    },
  });

  client.addCommandCenterItem({
    id: "open-settings",
    title: "OpenUI: Open settings",
    icon: "Settings",
    keywords: ["openui", "settings", "instructions"],
    context: "global",
    onSelect({ openSettings }) {
      openSettings("preferences");
    },
  });

  return () => {
    removeTimeline();
  };
}
