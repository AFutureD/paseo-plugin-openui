import { useComposer, useSettings, type PluginClientContext } from "@getpaseo/plugin/client";
import { Toggle } from "@getpaseo/plugin/client/ui";
import { EXAMPLES } from "./shared/examples";
import { appendDemoRpc } from "./shared/rpc";
import { AGENT_ENABLED_KEY, DEFAULT_SETTINGS, openUiSettings } from "./shared/settings";
import { PlaygroundScreen } from "./client/playground";
import { SettingsScreen } from "./client/settings-screen";
import { registerTimeline } from "./client/timeline";

function OpenUiComposerToggle() {
  const composer = useComposer();
  const settings = useSettings(openUiSettings);
  const globalEnabled =
    settings.status === "ready"
      ? (settings.values?.autoInstructions ?? DEFAULT_SETTINGS.autoInstructions)
      : DEFAULT_SETTINGS.autoInstructions;
  const override = composer.agent.metadata[AGENT_ENABLED_KEY];
  const value = typeof override === "boolean" ? override : globalEnabled;

  return (
    <Toggle
      title="OpenUI"
      icon="LayoutTemplate"
      value={value}
      onValueChange={({ value: next }) => {
        // Clear the per-agent override when it matches the global default.
        void composer.setMetadata({ [AGENT_ENABLED_KEY]: next === globalEnabled ? null : next });
      }}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const removeTimeline = registerTimeline(client);

  client.addComposerItem({ id: "openui-toggle", Component: OpenUiComposerToggle });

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
