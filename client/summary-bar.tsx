import type { PluginTheme, WorkspaceIndicator } from "@getpaseo/plugin";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { WORKSPACE_INDICATORS, WORKSPACE_STATUS, type StatusAppearance } from "./status";
import { StatusLabel } from "./status-label";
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
    label: { color: theme.colors.foregroundMuted, fontSize: 12, lineHeight: 16 },
    count: { color: theme.colors.foreground, fontSize: 12, lineHeight: 16, fontWeight: "600" },
  } as const;
}

type Styles = ReturnType<typeof createStyles>;

function Chip({
  label,
  count,
  status,
  selected,
  onPress,
  styles,
  theme,
}: {
  label: string;
  count: number;
  status?: StatusAppearance;
  selected: boolean;
  onPress: () => void;
  styles: Styles;
  theme: PluginTheme;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.filterChipLabel(label, count)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : null]}
    >
      {status ? (
        <StatusLabel
          label={label}
          appearance={status}
          theme={theme}
          backgroundLayers={["surface0", selected ? "surface2" : "surface1"]}
        />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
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
        selected={filter === null}
        onPress={() => onFilterChange(null)}
        styles={styles}
        theme={theme}
      />
      {WORKSPACE_INDICATORS.map((indicator) => (
        <Chip
          key={indicator}
          label={WORKSPACE_STATUS[indicator].label}
          count={counts[indicator]}
          status={WORKSPACE_STATUS[indicator]}
          selected={filter === indicator}
          onPress={() => onFilterChange(filter === indicator ? null : indicator)}
          styles={styles}
          theme={theme}
        />
      ))}
    </View>
  );
}
