import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSelect, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import {
  DEFAULT_SETTINGS,
  openUiSettings,
  type OpenUiSettingsValues,
  type PromptMode,
} from "../shared/settings";

const PROMPT_MODE_OPTIONS: readonly { label: string; value: PromptMode }[] = [
  { label: "On-demand (index + tool)", value: "on-demand" },
  { label: "Full prompt", value: "full" },
];

export function SettingsScreen({ theme }: PluginSurfaceProps) {
  const settings = useSettings(openUiSettings);
  if (settings.status === "loading") return null;
  if (settings.status !== "ready") {
    return <Text style={{ color: theme.colors.statusDanger }}>Settings could not be loaded: {String(settings.error)}</Text>;
  }
  const values: OpenUiSettingsValues = { ...DEFAULT_SETTINGS, ...settings.values };
  const update = (patch: Partial<OpenUiSettingsValues>) => void settings.save({ ...values, ...patch }, settings.revision);
  return (
    <View style={{ gap: 24 }}>
      <SettingsSection title="Agents">
        <SettingsCard>
          <SettingsSwitch
            label="Teach agents OpenUI Lang by default"
            hint="Adds OpenUI Lang instructions when an agent opens. You can also toggle OpenUI per conversation from the composer."
            value={values.autoInstructions}
            disabled={settings.saving}
            onValueChange={(autoInstructions) => update({ autoInstructions })}
          />
          <SettingsSelect
            label="Prompt delivery"
            hint="On-demand injects a short catalog index plus the openui_docs tool and falls back to the full prompt when tools are disabled."
            value={values.promptMode}
            options={PROMPT_MODE_OPTIONS}
            disabled={settings.saving || !values.autoInstructions}
            onValueChange={(promptMode) => update({ promptMode })}
          />
          <SettingsSwitch
            label="Reactive state"
            hint="Also enables $variables and built-in functions so sliders and selects can update a block without a new message."
            value={values.reactiveState}
            disabled={settings.saving || !values.autoInstructions}
            onValueChange={(reactiveState) => update({ reactiveState })}
          />
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}
