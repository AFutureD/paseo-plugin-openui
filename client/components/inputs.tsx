import { Icon, TextInput } from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View, type GestureResponderEvent } from "react-native";
import {
  FormNameContext,
  FormValidationContext,
  parseStructuredRules,
  useCreateFormValidation,
  useFormName,
  useFormValidation,
  useIsStreaming,
  useSetFieldValue,
  useStateField,
  useTriggerAction,
  type ActionPlan,
} from "../openui";
import { toneColor, useOpenUiTheme } from "../theme";
import { childProps, isElement, num, str, type RenderProps } from "./helpers";

type Rules = Record<string, unknown> | undefined;

/** Registers a field's rules with the enclosing Form so a primary button validates it. */
function useFieldRules(name: string, rules: Rules, getValue: () => unknown) {
  const isStreaming = useIsStreaming();
  const validation = useFormValidation();
  const parsed = useMemo(() => parseStructuredRules(rules), [rules]);
  const getter = useRef(getValue);
  getter.current = getValue;
  useEffect(() => {
    if (isStreaming || !validation || parsed.length === 0) return undefined;
    validation.registerField(name, parsed, () => getter.current());
    return () => validation.unregisterField(name);
  }, [isStreaming, name, parsed, validation]);
  return { parsed, validation };
}

/** Writes a default into form state once streaming ends, so it is submitted untouched. */
function useDefaultValue(componentType: string, name: string, current: unknown, fallback: unknown) {
  const isStreaming = useIsStreaming();
  const formName = useFormName();
  const setFieldValue = useSetFieldValue();
  useEffect(() => {
    if (isStreaming || current !== undefined || fallback === undefined) return;
    setFieldValue(formName, componentType, name, fallback, false);
  }, [componentType, current, fallback, formName, isStreaming, name, setFieldValue]);
}

// ── Form structure ───────────────────────────────────────────────────────

export function FormView({ props, renderNode }: RenderProps<{ name: string; buttons: unknown; fields: unknown[] }>) {
  const validation = useCreateFormValidation();
  return (
    <FormValidationContext.Provider value={validation}>
      <FormNameContext.Provider value={str(props.name, "form")}>
        <View style={{ gap: 14 }}>
          {renderNode(props.fields)}
          {renderNode(props.buttons)}
        </View>
      </FormNameContext.Provider>
    </FormValidationContext.Provider>
  );
}

export function FormControlView({ props, renderNode }: RenderProps<{ label: string; input: unknown; hint: string }>) {
  const { theme } = useOpenUiTheme();
  const validation = useFormValidation();
  const input = isElement(props.input) ? props.input.props : undefined;
  const fieldName = typeof input?.name === "string" ? input.name : undefined;
  const required = (input?.rules as Rules)?.required === true;
  const error = fieldName ? validation?.errors[fieldName] : undefined;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: theme.colors.foreground, fontSize: 13, fontWeight: "600" }}>
        {str(props.label)}
        {required ? <Text style={{ color: theme.colors.statusDanger }}> *</Text> : null}
      </Text>
      {renderNode(props.input)}
      {error ? (
        <Text style={{ color: theme.colors.statusDanger, fontSize: 12 }}>{error}</Text>
      ) : props.hint ? (
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{props.hint}</Text>
      ) : null}
    </View>
  );
}

// ── Text fields ──────────────────────────────────────────────────────────

const KEYBOARDS = { email: "email-address", number: "numeric", url: "url" } as const;

function TextField({
  name,
  placeholder,
  rules,
  value,
  multiline,
  rows,
  type,
}: {
  name: string;
  placeholder?: string;
  rules: Rules;
  value: unknown;
  multiline?: boolean;
  rows?: number;
  type?: string;
}) {
  const { theme } = useOpenUiTheme();
  const isStreaming = useIsStreaming();
  const field = useStateField(name, value);
  const current = typeof field.value === "string" ? field.value : field.value == null ? "" : String(field.value);
  const { parsed, validation } = useFieldRules(field.name, rules, () => field.value);
  const error = validation?.errors[field.name];
  return (
    <TextInput
      accessibilityLabel={placeholder || name}
      value={current}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.foregroundMuted}
      editable={!isStreaming}
      multiline={multiline}
      numberOfLines={multiline ? rows ?? 3 : 1}
      secureTextEntry={type === "password"}
      keyboardType={KEYBOARDS[type as keyof typeof KEYBOARDS] ?? "default"}
      autoCapitalize={type === "email" || type === "url" ? "none" : undefined}
      onFocus={() => validation?.clearFieldError(field.name)}
      onChangeText={(text: string) => {
        field.setValue(text);
        if (parsed.length) validation?.clearFieldError(field.name);
      }}
      onBlur={() => {
        if (parsed.length) validation?.validateField(field.name, field.value, parsed);
      }}
      style={{
        color: theme.colors.foreground,
        backgroundColor: theme.colors.surface2,
        borderColor: error ? theme.colors.statusDanger : theme.colors.border,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 14,
        minHeight: multiline ? (rows ?? 3) * 20 + 16 : undefined,
        textAlignVertical: multiline ? "top" : "center",
      }}
    />
  );
}

export function InputView({
  props,
}: RenderProps<{ name: string; placeholder: string; type: string; rules: Rules; value: unknown }>) {
  return <TextField name={str(props.name, "input")} placeholder={props.placeholder} rules={props.rules} value={props.value} type={props.type} />;
}

export function TextAreaView({
  props,
}: RenderProps<{ name: string; placeholder: string; rows: number; rules: Rules; value: unknown }>) {
  return (
    <TextField
      name={str(props.name, "text")}
      placeholder={props.placeholder}
      rules={props.rules}
      value={props.value}
      multiline
      rows={num(props.rows) ?? 3}
    />
  );
}

// ── Choices ──────────────────────────────────────────────────────────────

export function SelectView({
  props,
}: RenderProps<{ name: string; items: unknown[]; placeholder: string; rules: Rules; value: unknown }>) {
  const { theme } = useOpenUiTheme();
  const isStreaming = useIsStreaming();
  const field = useStateField(str(props.name, "select"), props.value);
  const { parsed, validation } = useFieldRules(field.name, props.rules, () => field.value);
  const [open, setOpen] = useState(false);
  const items = childProps(props.items).map((item) => ({ value: str(item.value), label: str(item.label, str(item.value)) }));
  const selected = items.find((item) => item.value === field.value);
  const error = validation?.errors[field.name];
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: error ? theme.colors.statusDanger : theme.colors.border,
        borderRadius: 8,
        backgroundColor: theme.colors.surface2,
        overflow: "hidden",
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: isStreaming }}
        disabled={isStreaming}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 9, gap: 8 }}
      >
        <Text style={{ flex: 1, color: selected ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: 14 }}>
          {selected?.label ?? str(props.placeholder, "Choose…")}
        </Text>
        <Icon name={open ? "ChevronUp" : "ChevronDown"} size={14} color={theme.colors.foregroundMuted} />
      </Pressable>
      {open
        ? items.map((item) => {
            const active = item.value === field.value;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  field.setValue(item.value);
                  setOpen(false);
                  if (parsed.length) validation?.validateField(field.name, item.value, parsed);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderTopColor: theme.colors.border,
                  backgroundColor: pressed ? theme.colors.surface1 : "transparent",
                })}
              >
                <View style={{ width: 14 }}>{active ? <Icon name="Check" size={14} color={theme.colors.accent} /> : null}</View>
                <Text style={{ color: theme.colors.foreground, fontSize: 14 }}>{item.label}</Text>
              </Pressable>
            );
          })
        : null}
    </View>
  );
}

function Mark({ checked, round }: { checked: boolean; round?: boolean }) {
  const { theme } = useOpenUiTheme();
  return (
    <View
      style={{
        width: 18,
        height: 18,
        borderRadius: round ? 9 : 4,
        borderWidth: 1.5,
        borderColor: checked ? theme.colors.accent : theme.colors.foregroundMuted,
        backgroundColor: checked && !round ? theme.colors.accent : "transparent",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 1,
      }}
    >
      {checked ? (
        round ? (
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.accent }} />
        ) : (
          <Icon name="Check" size={12} color={theme.colors.accentForeground} />
        )
      ) : null}
    </View>
  );
}

function OptionRow({
  label,
  description,
  checked,
  round,
  disabled,
  onPress,
}: {
  label: string;
  description?: string;
  checked: boolean;
  round?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { theme } = useOpenUiTheme();
  return (
    <Pressable
      accessibilityRole={round ? "radio" : "checkbox"}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ flexDirection: "row", gap: 10, paddingVertical: 4 }}
    >
      <Mark checked={checked} round={round} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ color: theme.colors.foreground, fontSize: 14 }}>{label}</Text>
        {description ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{description}</Text> : null}
      </View>
    </Pressable>
  );
}

function booleanMap(value: unknown): Record<string, boolean> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  return value as Record<string, boolean>;
}

export function CheckBoxGroupView({
  props,
}: RenderProps<{ name: string; items: unknown[]; rules: Rules; value: unknown }>) {
  const isStreaming = useIsStreaming();
  const field = useStateField(str(props.name, "checkboxes"), props.value);
  useFieldRules(field.name, props.rules, () => field.value);
  const items = childProps(props.items);
  const defaults = useMemo(() => {
    const out: Record<string, boolean> = {};
    for (const item of items) out[str(item.name)] = item.defaultChecked === true;
    return out;
    // Items only change while streaming, and the default is written after it ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(items)]);
  useDefaultValue("CheckBoxGroup", field.name, field.value, items.length ? defaults : undefined);
  const current = booleanMap(field.value) ?? defaults;
  return (
    <View style={{ gap: 4 }}>
      {items.map((item) => {
        const key = str(item.name);
        return (
          <OptionRow
            key={key}
            label={str(item.label, key)}
            description={str(item.description)}
            checked={current[key] === true}
            disabled={isStreaming}
            onPress={() => field.setValue({ ...current, [key]: !current[key] })}
          />
        );
      })}
    </View>
  );
}

export function SwitchGroupView({ props }: RenderProps<{ name: string; items: unknown[]; value: unknown }>) {
  const { theme } = useOpenUiTheme();
  const isStreaming = useIsStreaming();
  const field = useStateField(str(props.name, "switches"), props.value);
  const items = childProps(props.items);
  const defaults = useMemo(() => {
    const out: Record<string, boolean> = {};
    for (const item of items) out[str(item.name)] = item.defaultChecked === true;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(items)]);
  useDefaultValue("SwitchGroup", field.name, field.value, items.length ? defaults : undefined);
  const current = booleanMap(field.value) ?? defaults;
  return (
    <View style={{ gap: 8 }}>
      {items.map((item) => {
        const key = str(item.name);
        const on = current[key] === true;
        return (
          <Pressable
            key={key}
            accessibilityRole="switch"
            accessibilityState={{ checked: on, disabled: isStreaming }}
            disabled={isStreaming}
            onPress={() => field.setValue({ ...current, [key]: !on })}
            style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
          >
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={{ color: theme.colors.foreground, fontSize: 14 }}>{str(item.label, key)}</Text>
              {item.description ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{str(item.description)}</Text> : null}
            </View>
            <View
              style={{
                width: 36,
                height: 20,
                borderRadius: 10,
                padding: 2,
                backgroundColor: on ? theme.colors.accent : theme.colors.surface2,
                borderWidth: 1,
                borderColor: on ? theme.colors.accent : theme.colors.border,
                alignItems: on ? "flex-end" : "flex-start",
              }}
            >
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: on ? theme.colors.accentForeground : theme.colors.foregroundMuted }} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RadioGroupView({
  props,
}: RenderProps<{ name: string; items: unknown[]; defaultValue: string; rules: Rules; value: unknown }>) {
  const isStreaming = useIsStreaming();
  const field = useStateField(str(props.name, "choice"), props.value);
  const { parsed, validation } = useFieldRules(field.name, props.rules, () => field.value);
  useDefaultValue("RadioGroup", field.name, field.value, props.defaultValue);
  const current = typeof field.value === "string" ? field.value : props.defaultValue;
  return (
    <View style={{ gap: 4 }}>
      {childProps(props.items).map((item) => {
        const value = str(item.value);
        return (
          <OptionRow
            key={value}
            round
            label={str(item.label, value)}
            description={str(item.description)}
            checked={current === value}
            disabled={isStreaming}
            onPress={() => {
              field.setValue(value);
              if (parsed.length) validation?.validateField(field.name, value, parsed);
            }}
          />
        );
      })}
    </View>
  );
}

// ── Slider ───────────────────────────────────────────────────────────────

export function SliderView({
  props,
}: RenderProps<{
  name: string;
  variant: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number[];
  label: string;
  rules: Rules;
  value: unknown;
}>) {
  const { theme } = useOpenUiTheme();
  const isStreaming = useIsStreaming();
  const field = useStateField(str(props.name, "slider"), props.value);
  useFieldRules(field.name, props.rules, () => field.value);
  const min = num(props.min) ?? 0;
  const max = Math.max(num(props.max) ?? 100, min + 1e-9);
  const step = num(props.step) ?? (props.variant === "discrete" ? 1 : (max - min) / 100);
  const fallback = Array.isArray(props.defaultValue) ? num(props.defaultValue[0]) : null;
  useDefaultValue("Slider", field.name, field.value, fallback === null ? undefined : [fallback]);
  const stored = Array.isArray(field.value) ? num(field.value[0]) : num(field.value);
  const value = Math.min(max, Math.max(min, stored ?? fallback ?? min));
  const [width, setWidth] = useState(0);
  const snap = (raw: number) => {
    const snapped = Math.round((raw - min) / step) * step + min;
    return Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
  };
  const setFromX = (event: GestureResponderEvent) => {
    if (width <= 0) return;
    const ratio = Math.min(1, Math.max(0, event.nativeEvent.locationX / width));
    const next = snap(min + ratio * (max - min));
    if (next !== value) field.setValue([next]);
  };
  const ratio = (value - min) / (max - min);
  const nudge = (direction: 1 | -1) => field.setValue([snap(value + direction * step)]);
  const label = str(props.label);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {label ? <Text style={{ color: theme.colors.foreground, fontSize: 13 }}>{label}</Text> : <View />}
        <Text style={{ color: theme.colors.foreground, fontSize: 13, fontWeight: "600" }}>{Number(value.toFixed(4))}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Decrease" disabled={isStreaming} hitSlop={8} onPress={() => nudge(-1)}>
          <Icon name="Minus" size={14} color={theme.colors.foregroundMuted} />
        </Pressable>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel={label || field.name}
          accessibilityValue={{ min, max, now: value }}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => !isStreaming}
          onMoveShouldSetResponder={() => !isStreaming}
          onResponderGrant={setFromX}
          onResponderMove={setFromX}
          style={{ flex: 1, height: 24, justifyContent: "center" }}
        >
          {/* Children ignore touches so locationX stays relative to the track. */}
          <View pointerEvents="none" style={{ height: 4, borderRadius: 2, backgroundColor: theme.colors.surface2 }}>
            <View style={{ width: `${ratio * 100}%`, height: 4, borderRadius: 2, backgroundColor: theme.colors.accent }} />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: Math.max(0, ratio * width - 8),
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: theme.colors.accent,
              borderWidth: 2,
              borderColor: theme.colors.surface1,
            }}
          />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Increase" disabled={isStreaming} hitSlop={8} onPress={() => nudge(1)}>
          <Icon name="Plus" size={14} color={theme.colors.foregroundMuted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24 }}>
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>{min}</Text>
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>{max}</Text>
      </View>
    </View>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────

function needsValidation(action: ActionPlan | undefined): boolean {
  if (!action?.steps) return true;
  return action.steps.some(
    (step) =>
      step.type === "continue_conversation" ||
      step.type === "custom_action" ||
      (step.type === "run" && (step as { refType?: string }).refType === "mutation"),
  );
}

export function ButtonView({ props }: RenderProps<{ label: string; action: unknown; variant: string; type: string }>) {
  const { theme } = useOpenUiTheme();
  const triggerAction = useTriggerAction();
  const formName = useFormName();
  const validation = useFormValidation();
  const isStreaming = useIsStreaming();
  const label = str(props.label, "Continue");
  const variant = props.variant ?? "primary";
  const destructive = props.type === "destructive";
  const action = props.action as ActionPlan | undefined;
  const fill = destructive ? theme.colors.statusDanger : theme.colors.accent;
  const press = () => {
    if (validation && variant === "primary" && needsValidation(action) && !validation.validateForm()) return;
    void triggerAction(label, formName, action);
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isStreaming }}
      disabled={isStreaming}
      onPress={press}
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        opacity: isStreaming ? 0.5 : pressed ? 0.75 : 1,
        backgroundColor: variant === "primary" ? fill : variant === "secondary" ? theme.colors.surface2 : "transparent",
        borderWidth: variant === "secondary" ? 1 : 0,
        borderColor: theme.colors.border,
      })}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: "600",
          color:
            variant === "primary"
              ? theme.colors.accentForeground
              : destructive
                ? theme.colors.statusDanger
                : variant === "tertiary"
                  ? theme.colors.accent
                  : theme.colors.foreground,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ButtonsView({ props, renderNode }: RenderProps<{ buttons: unknown[]; direction: string }>) {
  const column = props.direction === "column";
  return (
    <View style={{ flexDirection: column ? "column" : "row", flexWrap: "wrap", gap: 8 }}>{renderNode(props.buttons)}</View>
  );
}

export function FollowUpBlockView({ props }: RenderProps<{ items: unknown[] }>) {
  const { theme } = useOpenUiTheme();
  const triggerAction = useTriggerAction();
  const isStreaming = useIsStreaming();
  const items = childProps(props.items).map((item) => str(item.text)).filter(Boolean);
  if (!items.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {items.map((text, index) => (
        <Pressable
          key={index}
          accessibilityRole="button"
          accessibilityLabel={text}
          disabled={isStreaming}
          onPress={() => void triggerAction(text)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: pressed ? theme.colors.surface2 : "transparent",
          })}
        >
          <Icon name="CornerDownRight" size={14} color={toneColor(theme, "info")} />
          <Text style={{ flex: 1, color: theme.colors.foreground, fontSize: 13 }}>{text}</Text>
        </Pressable>
      ))}
    </View>
  );
}
