import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginScreenProps, WorkspaceRef } from "@getpaseo/plugin/client";
import { useMemo } from "react";
import { Text, View, type ViewStyle } from "react-native";
import { WorkspaceCard } from "./workspace-card";

function createStyles(theme: PluginTheme, compact: boolean) {
  const grid: ViewStyle = compact
    ? { gap: 8 }
    : { flexDirection: "row", flexWrap: "wrap", gap: 12 };
  return {
    grid,
    section: { gap: 8 },
    heading: {
      color: theme.colors.foregroundMuted,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
    },
  } as const;
}

export function ProjectSection({
  title,
  workspaces,
  hosts,
  theme,
  compact,
  navigation,
}: {
  title: string;
  workspaces: readonly WorkspaceRef[];
  hosts: readonly string[];
  theme: PluginTheme;
  compact: boolean;
  navigation: PluginScreenProps["navigation"];
}) {
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.heading}>
        {title}
      </Text>
      <View style={styles.grid}>
        {workspaces.map((workspace) => (
          <WorkspaceCard
            key={workspace.key}
            reference={workspace}
            hosts={hosts}
            theme={theme}
            compact={compact}
            navigation={navigation}
          />
        ))}
      </View>
    </View>
  );
}
