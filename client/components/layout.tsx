import { Icon } from "@getpaseo/plugin/client/ui";
import { Children, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useOpenUiTheme } from "../theme";
import { asArray, childProps, str, type RenderProps } from "./helpers";

const GAPS: Record<string, number> = { none: 0, small: 6, medium: 12, large: 20 };

export function StackView({
  props,
  renderNode,
}: RenderProps<{ children: unknown[]; direction: string; gap: string }>) {
  const gap = GAPS[props.gap ?? "medium"] ?? 12;
  const row = props.direction === "row";
  if (!row) return <View style={{ gap }}>{renderNode(props.children)}</View>;
  // Each child gets its own flexible cell so rows wrap cleanly on narrow screens.
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap }}>
      {asArray(props.children).map((child, index) => (
        <View key={index} style={{ flexGrow: 1, flexBasis: 140, minWidth: 0 }}>
          {renderNode(child)}
        </View>
      ))}
    </View>
  );
}

export function TabsView({ props, renderNode }: RenderProps<{ items: unknown[] }>) {
  const { theme } = useOpenUiTheme();
  const items = childProps(props.items);
  const [selected, setSelected] = useState<string | null>(null);
  if (!items.length) return null;
  const values = items.map((item, index) => str(item.value, `tab-${index}`));
  const active = selected !== null && values.includes(selected) ? selected : values[0];
  const activeItem = items[values.indexOf(active)];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
        {items.map((item, index) => {
          const isActive = values[index] === active;
          return (
            <Pressable
              key={values[index]}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => setSelected(values[index])}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                marginBottom: -1,
                borderBottomWidth: 2,
                borderBottomColor: isActive ? theme.colors.accent : "transparent",
              }}
            >
              <Text style={{ color: isActive ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: 13, fontWeight: isActive ? "600" : "400" }}>
                {str(item.trigger, values[index])}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 12 }}>{renderNode(activeItem?.content)}</View>
    </View>
  );
}

export function AccordionView({ props, renderNode }: RenderProps<{ items: unknown[] }>) {
  const { theme } = useOpenUiTheme();
  const items = childProps(props.items);
  const [open, setOpen] = useState<Set<string> | null>(null);
  if (!items.length) return null;
  const values = items.map((item, index) => str(item.value, `section-${index}`));
  // The first section starts open so a streamed answer is visible without a click.
  const openSet = open ?? new Set(values.slice(0, 1));
  const toggle = (value: string) => {
    const next = new Set(openSet);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setOpen(next);
  };
  return (
    <View style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 10, overflow: "hidden" }}>
      {items.map((item, index) => {
        const value = values[index];
        const isOpen = openSet.has(value);
        return (
          <View key={value} style={{ borderTopWidth: index === 0 ? 0 : 1, borderTopColor: theme.colors.border }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => toggle(value)}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10 }}
            >
              <Icon name={isOpen ? "ChevronDown" : "ChevronRight"} size={14} color={theme.colors.foregroundMuted} />
              <Text style={{ color: theme.colors.foreground, fontSize: 14, fontWeight: "600", flex: 1 }}>
                {str(item.trigger, value)}
              </Text>
            </Pressable>
            {isOpen ? <Section>{renderNode(item.content)}</Section> : null}
          </View>
        );
      })}
    </View>
  );
}

function Section({ children }: { children: ReactNode }) {
  if (Children.count(children) === 0) return null;
  return <View style={{ gap: 12, paddingHorizontal: 12, paddingBottom: 12 }}>{children}</View>;
}
