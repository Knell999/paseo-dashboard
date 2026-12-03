import type { PluginTheme, WorkspaceIndicator } from "@getpaseo/plugin";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { WORKSPACE_INDICATORS, WORKSPACE_STATUS } from "./status";
import { strings } from "./strings";

function createStyles(theme: PluginTheme, compact: boolean) {
  return {
    bar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minHeight: compact ? 32 : 28,
      paddingHorizontal: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface1,
    },
    selected: { borderColor: theme.colors.accent, backgroundColor: theme.colors.surface2 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    label: { color: theme.colors.foregroundMuted, fontSize: 12, lineHeight: 16 },
    count: { color: theme.colors.foreground, fontSize: 12, lineHeight: 16, fontWeight: "600" },
  } as const;
}

type Styles = ReturnType<typeof createStyles>;

function Chip({
  label,
  count,
  color,
  selected,
  onPress,
  styles,
}: {
  label: string;
  count: number;
  color: string | null;
  selected: boolean;
  onPress: () => void;
  styles: Styles;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.filterChipLabel(label, count)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : null]}
    >
      {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}

export function SummaryBar({
  counts,
  total,
  filter,
  onFilterChange,
  theme,
  compact,
}: {
  counts: Record<WorkspaceIndicator, number>;
  total: number;
  filter: WorkspaceIndicator | null;
  onFilterChange: (filter: WorkspaceIndicator | null) => void;
  theme: PluginTheme;
  compact: boolean;
}) {
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);
  return (
    <View style={styles.bar}>
      <Chip
        label={strings.filterAll}
        count={total}
        color={null}
        selected={filter === null}
        onPress={() => onFilterChange(null)}
        styles={styles}
      />
      {WORKSPACE_INDICATORS.map((indicator) => (
        <Chip
          key={indicator}
          label={WORKSPACE_STATUS[indicator].label}
          count={counts[indicator]}
          color={theme.colors[WORKSPACE_STATUS[indicator].color]}
          selected={filter === indicator}
          onPress={() => onFilterChange(filter === indicator ? null : indicator)}
          styles={styles}
        />
      ))}
    </View>
  );
}
