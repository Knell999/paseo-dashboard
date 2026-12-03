import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { StyleSheet, Text, View } from "react-native";
import { statusColors, type StatusAppearance, type StatusSurface } from "./status";

const styles = StyleSheet.create({
  status: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0, maxWidth: "100%" },
  marker: { flexShrink: 0 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  smallDot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontSize: 12, lineHeight: 16, flexShrink: 1 },
  smallLabel: { fontSize: 11 },
  emphasized: { fontWeight: "600" },
});

export function StatusLabel({
  label,
  appearance,
  theme,
  backgroundLayers,
  small = false,
}: {
  label: string;
  appearance: StatusAppearance;
  theme: PluginTheme;
  backgroundLayers: readonly StatusSurface[];
  small?: boolean;
}) {
  const colors = statusColors(theme, appearance, backgroundLayers);

  return (
    <View style={styles.status}>
      <View aria-hidden style={styles.marker}>
        {appearance.icon ? (
          <Icon name={appearance.icon} size={14} color={colors.marker} />
        ) : (
          <View style={[styles.dot, small && styles.smallDot, { backgroundColor: colors.marker }]} />
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          small && styles.smallLabel,
          appearance.icon && styles.emphasized,
          { color: colors.label },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}
