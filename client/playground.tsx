import type { PluginScreenProps } from "@getpaseo/plugin/client";
import { ScrollView, TextInput } from "@getpaseo/plugin/client/ui";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { actionToMessage, type ActionLike } from "../shared/action-message";
import { EXAMPLES } from "../shared/examples";
import { OpenUiBlock } from "./block";
import { MONOSPACE } from "./theme";

const EDIT_DEBOUNCE_MS = 120;

/** Edit OpenUI Lang and see it render live. Actions are shown instead of sent. */
export function PlaygroundScreen({ theme, layout }: PluginScreenProps) {
  const [code, setCode] = useState(EXAMPLES[0].code);
  const [debouncedCode, setDebouncedCode] = useState(EXAMPLES[0].code);
  const [lastAction, setLastAction] = useState<string | null>(null);

  // Debounce rapid edits so large OpenUI programs stay smooth while typing.
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedCode(code), EDIT_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [code]);

  const onAction = useCallback((event: ActionLike) => {
    setLastAction(event.type === "open_url" ? `Open URL: ${String(event.params?.url ?? "")}` : actionToMessage(event));
  }, []);

  const editor = (
    <View style={{ gap: 8, flex: layout.compact ? undefined : 1 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {EXAMPLES.map((example) => {
          const active = example.code === code;
          return (
            <Pressable
              key={example.name}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setCode(example.code);
                setDebouncedCode(example.code);
                setLastAction(null);
              }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? theme.colors.accent : theme.colors.border,
                backgroundColor: active ? theme.colors.surface2 : "transparent",
              }}
            >
              <Text style={{ color: theme.colors.foreground, fontSize: 12 }}>{example.title}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel="OpenUI Lang source"
        value={code}
        onChangeText={setCode}
        multiline
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        style={{
          minHeight: layout.compact ? 220 : 420,
          flex: layout.compact ? undefined : 1,
          color: theme.colors.foreground,
          backgroundColor: theme.colors.surface1,
          borderColor: theme.colors.border,
          borderWidth: 1,
          borderRadius: 8,
          padding: 10,
          fontFamily: MONOSPACE,
          fontSize: 12,
          lineHeight: 18,
          textAlignVertical: "top",
        }}
      />
    </View>
  );
  const preview = (
    <View style={{ gap: 10, flex: layout.compact ? undefined : 1 }}>
      <OpenUiBlock code={debouncedCode} complete theme={theme} compact={layout.compact} onAction={onAction} />
      {lastAction ? (
        <View style={{ padding: 10, borderRadius: 8, backgroundColor: theme.colors.surface2, gap: 4 }}>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>An agent would receive:</Text>
          <Text selectable style={{ color: theme.colors.foreground, fontFamily: MONOSPACE, fontSize: 12 }}>
            {lastAction}
          </Text>
        </View>
      ) : null}
    </View>
  );
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 12 : 24, gap: 16 }}
    >
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: 13 }}>
        Agents write these programs in ```openui-lang blocks. Edit one to see how it renders.
      </Text>
      <View style={{ flexDirection: layout.compact ? "column" : "row", gap: 16, alignItems: "stretch" }}>
        {editor}
        {preview}
      </View>
    </ScrollView>
  );
}
