import { useSettings, type PluginSurfaceProps } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSelect, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import { DEFAULT_SETTINGS, openUiSettings, type OpenUiSettingsValues } from "../shared/settings";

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
    <SettingsSection title="Rendering">
      <SettingsCard>
        <SettingsSelect
          label="Components"
          hint="Native: this plugin's own components, light and in Paseo's style. Web: OpenUI's official components in a sandboxed web page per block. Agents opened after a change learn the matching component list."
          value={values.renderer}
          options={[
            { label: "Native", value: "native" },
            { label: "Web (OpenUI official)", value: "web" },
          ]}
          disabled={settings.saving}
          onValueChange={(renderer) => update({ renderer })}
        />
      </SettingsCard>
    </SettingsSection>
    <SettingsSection title="Agents">
      <SettingsCard>
        <SettingsSwitch
          label="Teach agents OpenUI Lang"
          hint="Adds the component list and syntax to each agent's instructions when it opens. Takes effect on the agent's next message."
          value={values.autoInstructions}
          disabled={settings.saving}
          onValueChange={(autoInstructions) => update({ autoInstructions })}
        />
        <SettingsSwitch
          label="Reactive state"
          hint="Also teaches $variables and built-in functions, so sliders and selects can update a block without a new message. Makes the instructions longer."
          value={values.reactiveState}
          disabled={settings.saving || !values.autoInstructions}
          onValueChange={(reactiveState) => update({ reactiveState })}
        />
      </SettingsCard>
    </SettingsSection>
    </View>
  );
}
