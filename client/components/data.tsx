// Tables and charts drawn with plain Views: plugin bundles cannot import react-native-svg.
import { ScrollView } from "@getpaseo/plugin/client/ui";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View, type LayoutChangeEvent } from "react-native";
import { formatNumber, seriesColor, useOpenUiTheme } from "../theme";
import { asArray, childProps, isElement, num, str, type RenderProps } from "./helpers";

// ── Table ────────────────────────────────────────────────────────────────

const PAGE = 10;

/** Rough text width in px at 13px: wide (CJK) characters count double. */
function textWidth(text: string): number {
  let units = 0;
  for (const char of text) units += char.charCodeAt(0) > 0x2e80 ? 2 : 1;
  return units * 7.2;
}

/** Column width from its longest cell, so short columns stay narrow and long ones get room. */
function columnWidth(label: string, data: unknown[]): number {
  let widest = textWidth(label);
  for (const value of data) {
    if (!isElement(value)) widest = Math.max(widest, textWidth(typeof value === "number" ? formatNumber(value) : str(value)));
  }
  return Math.min(Math.max(Math.ceil(widest) + 18, 72), 320);
}

export function TableView({ props, renderNode }: RenderProps<{ columns: unknown[] }>) {
  const { theme } = useOpenUiTheme();
  const [limit, setLimit] = useState(PAGE);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const columns = childProps(props.columns).map((col) => {
    const data = asArray(col.data);
    const label = str(col.label);
    return { label, data, numeric: col.type === "number", width: columnWidth(label, data) };
  });
  if (!columns.length) return null;
  const rowCount = Math.max(...columns.map((col) => col.data.length), 0);
  const shown = Math.min(rowCount, limit);
  const cell = (value: unknown, numeric: boolean): ReactNode => {
    if (isElement(value)) return renderNode(value);
    return (
      <Text selectable style={{ color: theme.colors.foreground, fontSize: 13, textAlign: numeric ? "right" : "left" }}>
        {typeof value === "number" ? formatNumber(value) : str(value)}
      </Text>
    );
  };
  return (
    <View style={{ gap: 6 }} onLayout={(event: LayoutChangeEvent) => setVisibleWidth(event.nativeEvent.layout.width)}>
      <ScrollView horizontal>
        {/* Fill the visible width; a percentage cannot be resolved inside a horizontal ScrollView. */}
        <View style={{ minWidth: visibleWidth || undefined }}>
          <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
            {columns.map((col, index) => (
              <View key={index} style={{ flexGrow: 1, flexBasis: col.width, minWidth: col.width, paddingHorizontal: 8, paddingVertical: 6 }}>
                <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12, fontWeight: "600", textAlign: col.numeric ? "right" : "left" }}>
                  {col.label}
                </Text>
              </View>
            ))}
          </View>
          {Array.from({ length: shown }, (_, row) => (
            <View
              key={row}
              style={{
                flexDirection: "row",
                borderBottomWidth: row === shown - 1 ? 0 : 1,
                borderBottomColor: theme.colors.border,
              }}
            >
              {columns.map((col, index) => (
                <View key={index} style={{ flexGrow: 1, flexBasis: col.width, minWidth: col.width, paddingHorizontal: 8, paddingVertical: 7, justifyContent: "center" }}>
                  {cell(col.data[row], col.numeric)}
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {rowCount > shown ? (
        <Pressable accessibilityRole="button" onPress={() => setLimit(limit + PAGE * 2)}>
          <Text style={{ color: theme.colors.accent, fontSize: 12 }}>
            Show more ({rowCount - shown} more rows)
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ── Chart data ───────────────────────────────────────────────────────────

interface SeriesData {
  name: string;
  values: (number | null)[];
}

function readSeries(labels: unknown, series: unknown): { labels: string[]; series: SeriesData[] } {
  const names = asArray(labels).map((label) => str(label));
  const rows = asArray(series);
  // Tabular form: labels are column names and series are rows, as in OpenUI's own charts.
  if (rows.length > 0 && Array.isArray(rows[0])) {
    const seriesNames = names.slice(1);
    return {
      labels: rows.map((row) => str((row as unknown[])[0])),
      series: seriesNames.map((name, index) => ({
        name,
        values: rows.map((row) => num((row as unknown[])[index + 1])),
      })),
    };
  }
  return {
    labels: names,
    series: childProps(series).map((item) => ({
      name: str(item.category),
      values: asArray(item.values).map(num),
    })),
  };
}

function Legend({ names }: { names: string[] }) {
  const { theme } = useOpenUiTheme();
  if (names.length < 2) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      {names.map((name, index) => (
        <View key={index} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: seriesColor(index) }} />
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{name}</Text>
        </View>
      ))}
    </View>
  );
}

function AxisLabel({ text, vertical }: { text?: string; vertical?: boolean }) {
  const { theme } = useOpenUiTheme();
  if (!text) return null;
  return (
    <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11, textAlign: vertical ? "left" : "center" }}>{text}</Text>
  );
}

function useWidth(): [number, (event: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (event) => setWidth(Math.round(event.nativeEvent.layout.width))];
}

function describe(labels: string[], series: SeriesData[]): string {
  return series
    .map((s) => `${s.name}: ${labels.map((label, i) => `${label} ${s.values[i] ?? "n/a"}`).join(", ")}`)
    .join("; ");
}

const PLOT_HEIGHT = 160;

// ── Vertical bars ────────────────────────────────────────────────────────

export function BarChartView({
  props,
}: RenderProps<{ labels: string[]; series: unknown[]; variant: string; xLabel: string; yLabel: string }>) {
  const { theme } = useOpenUiTheme();
  const { labels, series } = readSeries(props.labels, props.series);
  if (!labels.length || !series.length) return null;
  const stacked = props.variant === "stacked";
  const totals = labels.map((_, i) =>
    stacked
      ? series.reduce((sum, s) => sum + Math.max(0, s.values[i] ?? 0), 0)
      : Math.max(0, ...series.map((s) => s.values[i] ?? 0)),
  );
  const max = Math.max(...totals, 0) || 1;
  return (
    <View style={{ gap: 8 }} accessibilityLabel={describe(labels, series)}>
      <AxisLabel text={props.yLabel} vertical />
      <View style={{ flexDirection: "row", gap: 6 }}>
        <View style={{ height: PLOT_HEIGHT, justifyContent: "space-between" }}>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 10 }}>{formatNumber(max)}</Text>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 10 }}>0</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View
            style={{
              height: PLOT_HEIGHT,
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 6,
              borderBottomWidth: 1,
              borderBottomColor: theme.colors.border,
            }}
          >
            {labels.map((label, i) => (
              <View key={i} style={{ flex: 1, height: "100%", flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2 }}>
                {stacked ? (
                  // One column per label, capped so bars stay bars in wide windows.
                  <View style={{ flex: 1, maxWidth: 56, height: "100%", flexDirection: "column-reverse" }}>
                    {series.map((s, si) => (
                      <View
                        key={si}
                        style={{
                          height: `${(Math.max(0, s.values[i] ?? 0) / max) * 100}%`,
                          backgroundColor: seriesColor(si),
                          borderTopLeftRadius: si === series.length - 1 ? 3 : 0,
                          borderTopRightRadius: si === series.length - 1 ? 3 : 0,
                        }}
                      />
                    ))}
                  </View>
                ) : (
                  series.map((s, si) => (
                    <View
                      key={si}
                      style={{
                        flex: 1,
                        maxWidth: series.length === 1 ? 56 : 32,
                        height: `${(Math.max(0, s.values[i] ?? 0) / max) * 100}%`,
                        backgroundColor: seriesColor(si),
                        borderTopLeftRadius: 3,
                        borderTopRightRadius: 3,
                      }}
                    />
                  ))
                )}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
            {labels.map((label, i) => (
              <Text key={i} numberOfLines={1} style={{ flex: 1, color: theme.colors.foregroundMuted, fontSize: 11, textAlign: "center" }}>
                {label}
              </Text>
            ))}
          </View>
        </View>
      </View>
      <AxisLabel text={props.xLabel} />
      <Legend names={series.map((s) => s.name)} />
    </View>
  );
}

// ── Horizontal bars ──────────────────────────────────────────────────────

export function HorizontalBarChartView({
  props,
}: RenderProps<{ labels: string[]; series: unknown[]; variant: string }>) {
  const { theme, compact } = useOpenUiTheme();
  const { labels, series } = readSeries(props.labels, props.series);
  if (!labels.length || !series.length) return null;
  const stacked = props.variant === "stacked";
  const max =
    Math.max(
      ...labels.map((_, i) =>
        stacked
          ? series.reduce((sum, s) => sum + Math.max(0, s.values[i] ?? 0), 0)
          : Math.max(0, ...series.map((s) => s.values[i] ?? 0)),
      ),
      0,
    ) || 1;
  return (
    <View style={{ gap: 10 }} accessibilityLabel={describe(labels, series)}>
      {labels.map((label, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text numberOfLines={2} style={{ width: compact ? 80 : 120, color: theme.colors.foreground, fontSize: 12 }}>
            {label}
          </Text>
          <View style={{ flex: 1, gap: 3, flexDirection: stacked ? "row" : "column" }}>
            {series.map((s, si) => {
              const value = Math.max(0, s.values[i] ?? 0);
              return (
                <View key={si} style={{ flexDirection: "row", alignItems: "center", gap: 6, width: stacked ? `${(value / max) * 100}%` : "100%" }}>
                  <View
                    style={{
                      height: stacked ? 14 : series.length > 1 ? 8 : 14,
                      width: stacked ? "100%" : `${Math.max((value / max) * 88, value > 0 ? 1 : 0)}%`,
                      backgroundColor: seriesColor(si),
                      borderRadius: 3,
                    }}
                  />
                  {stacked ? null : (
                    <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>{formatNumber(s.values[i] ?? 0)}</Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      ))}
      <Legend names={series.map((s) => s.name)} />
    </View>
  );
}

// ── Lines and areas ──────────────────────────────────────────────────────

function Segment({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <View
      style={{
        position: "absolute",
        left: (x1 + x2) / 2 - length / 2,
        top: (y1 + y2) / 2 - 1,
        width: length,
        height: 2,
        borderRadius: 1,
        backgroundColor: color,
        transform: [{ rotate: `${angle}deg` }],
      }}
    />
  );
}

/** Fills the area under one segment: a rectangle plus a right triangle drawn with borders. */
function AreaSlice({ x1, y1, x2, y2, bottom, color }: { x1: number; y1: number; x2: number; y2: number; bottom: number; color: string }) {
  const width = x2 - x1;
  const top = Math.max(y1, y2);
  const rise = Math.abs(y2 - y1);
  return (
    <>
      <View style={{ position: "absolute", left: x1, top, width, height: Math.max(0, bottom - top), backgroundColor: color, opacity: 0.22 }} />
      {rise > 0.5 ? (
        <View
          style={{
            position: "absolute",
            left: x1,
            top: Math.min(y1, y2),
            width: 0,
            height: 0,
            opacity: 0.22,
            borderBottomWidth: rise,
            borderBottomColor: color,
            ...(y2 < y1
              ? { borderLeftWidth: width, borderLeftColor: "transparent" }
              : { borderRightWidth: width, borderRightColor: "transparent" }),
          }}
        />
      ) : null}
    </>
  );
}

function LineLikeChart({
  labels,
  series,
  area,
  xLabel,
  yLabel,
}: {
  labels: string[];
  series: SeriesData[];
  area: boolean;
  xLabel?: string;
  yLabel?: string;
}) {
  const { theme } = useOpenUiTheme();
  const [width, onLayout] = useWidth();
  const values = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  if (!labels.length || !values.length) return null;
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const min = area ? Math.min(0, rawMin) : rawMin === rawMax ? rawMin - 1 : rawMin;
  const max = rawMax === min ? min + 1 : rawMax;
  const pad = 6;
  const plotHeight = PLOT_HEIGHT - pad * 2;
  const step = labels.length > 1 ? (width - pad * 2) / (labels.length - 1) : 0;
  const x = (i: number) => (labels.length > 1 ? pad + i * step : width / 2);
  const y = (v: number) => pad + plotHeight - ((v - min) / (max - min)) * plotHeight;
  const labelEvery = Math.max(1, Math.ceil(labels.length / Math.max(1, Math.floor(width / 56))));
  return (
    <View style={{ gap: 8 }} accessibilityLabel={describe(labels, series)}>
      <AxisLabel text={yLabel} vertical />
      <View style={{ flexDirection: "row", gap: 6 }}>
        <View style={{ height: PLOT_HEIGHT, justifyContent: "space-between", paddingVertical: pad - 6 }}>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 10 }}>{formatNumber(max)}</Text>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 10 }}>{formatNumber(min)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View
            onLayout={onLayout}
            style={{ height: PLOT_HEIGHT, borderBottomWidth: 1, borderBottomColor: theme.colors.border, overflow: "hidden" }}
          >
            {width > 0
              ? series.map((s, si) => {
                  const color = seriesColor(si);
                  const points = s.values.map((v, i) => (v === null ? null : { x: x(i), y: y(v) }));
                  return (
                    <View key={si} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} pointerEvents="none">
                      {points.map((p, i) => {
                        const next = points[i + 1];
                        if (!p || !next) return null;
                        return (
                          <View key={`s${i}`}>
                            {area ? <AreaSlice x1={p.x} y1={p.y} x2={next.x} y2={next.y} bottom={PLOT_HEIGHT} color={color} /> : null}
                            <Segment x1={p.x} y1={p.y} x2={next.x} y2={next.y} color={color} />
                          </View>
                        );
                      })}
                      {points.map((p, i) =>
                        p ? (
                          <View
                            key={`p${i}`}
                            style={{ position: "absolute", left: p.x - 3, top: p.y - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: color }}
                          />
                        ) : null,
                      )}
                    </View>
                  );
                })
              : null}
          </View>
          <View style={{ height: 16, marginTop: 4 }}>
            {width > 0
              ? labels.map((label, i) =>
                  i % labelEvery === 0 ? (
                    <Text
                      key={i}
                      numberOfLines={1}
                      style={{ position: "absolute", left: Math.min(Math.max(x(i) - 28, 0), width - 56), width: 56, textAlign: "center", color: theme.colors.foregroundMuted, fontSize: 11 }}
                    >
                      {label}
                    </Text>
                  ) : null,
                )
              : null}
          </View>
        </View>
      </View>
      <AxisLabel text={xLabel} />
      <Legend names={series.map((s) => s.name)} />
    </View>
  );
}

export function LineChartView({
  props,
}: RenderProps<{ labels: string[]; series: unknown[]; xLabel: string; yLabel: string }>) {
  const { labels, series } = readSeries(props.labels, props.series);
  return <LineLikeChart labels={labels} series={series} area={false} xLabel={props.xLabel} yLabel={props.yLabel} />;
}

export function AreaChartView({
  props,
}: RenderProps<{ labels: string[]; series: unknown[]; xLabel: string; yLabel: string }>) {
  const { labels, series } = readSeries(props.labels, props.series);
  return <LineLikeChart labels={labels} series={series} area xLabel={props.xLabel} yLabel={props.yLabel} />;
}

// ── Pie ──────────────────────────────────────────────────────────────────

/** One slice of at most 180 degrees: a half disc rotated inside a right-half clipping window. */
function PieSlice({ size, start, sweep, color }: { size: number; start: number; sweep: number; color: string }) {
  const r = size / 2;
  return (
    <View style={{ position: "absolute", width: size, height: size, transform: [{ rotate: `${start}deg` }] }}>
      <View style={{ position: "absolute", left: r, width: r, height: size, overflow: "hidden" }}>
        <View style={{ position: "absolute", left: -r, width: size, height: size, transform: [{ rotate: `${sweep}deg` }] }}>
          <View
            style={{
              position: "absolute",
              left: 0,
              width: r,
              height: size,
              backgroundColor: color,
              borderTopLeftRadius: r,
              borderBottomLeftRadius: r,
            }}
          />
        </View>
      </View>
    </View>
  );
}

export function PieChartView({ props }: RenderProps<{ labels: string[]; values: number[]; variant: string }>) {
  const { theme, compact } = useOpenUiTheme();
  const labels = asArray(props.labels).map((label) => str(label));
  const values = asArray(props.values).map((value) => Math.max(0, num(value) ?? 0));
  const count = Math.min(labels.length, values.length);
  const total = values.slice(0, count).reduce((sum, v) => sum + v, 0);
  if (!count || total <= 0) return null;
  const size = compact ? 120 : 150;
  const slices: { start: number; sweep: number; color: string }[] = [];
  let angle = 0;
  for (let i = 0; i < count; i++) {
    let sweep = (values[i] / total) * 360;
    let start = angle;
    angle += sweep;
    while (sweep > 0) {
      const part = Math.min(sweep, 180);
      slices.push({ start, sweep: part, color: seriesColor(i) });
      start += part;
      sweep -= part;
    }
  }
  return (
    <View
      style={{ flexDirection: compact ? "column" : "row", alignItems: compact ? "flex-start" : "center", gap: 16 }}
      accessibilityLabel={labels.slice(0, count).map((label, i) => `${label} ${values[i]}`).join(", ")}
    >
      <View style={{ width: size, height: size }}>
        {slices.map((slice, index) => (
          <PieSlice key={index} size={size} {...slice} />
        ))}
        {props.variant === "donut" ? (
          <View
            style={{
              position: "absolute",
              left: size * 0.2,
              top: size * 0.2,
              width: size * 0.6,
              height: size * 0.6,
              borderRadius: size * 0.3,
              backgroundColor: theme.colors.surface1,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: theme.colors.foreground, fontSize: 15, fontWeight: "700" }}>{formatNumber(total)}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ gap: 6, flexShrink: 1 }}>
        {labels.slice(0, count).map((label, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: seriesColor(i) }} />
            <Text style={{ color: theme.colors.foreground, fontSize: 13, flexShrink: 1 }}>{label}</Text>
            <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>
              {formatNumber(values[i])} · {Math.round((values[i] / total) * 100)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
