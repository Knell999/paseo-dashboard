import type { PluginTheme } from "@getpaseo/plugin";
import type { PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { useHosts, useWorkspaces } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { useMemo } from "react";
import { Text, View } from "react-native";
import { hostConnection, isAlertWorkspace } from "./status";
import { strings } from "./strings";

export const DASHBOARD_SCREEN_ID = "dashboard";

function createStyles(theme: PluginTheme) {
  return {
    badge: {
      minWidth: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: theme.colors.statusWarning,
      alignItems: "center",
    },
    badgeText: {
      color: theme.colors.statusWarning,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: "600",
    },
  } as const;
}

export function DashboardSidebarItem({
  theme,
  host,
  currentScreen,
  openScreen,
}: PluginSidebarItemProps) {
  const hosts = useMemo(() => [host.id], [host.id]);
  const online = hostConnection(useHosts(), host.id) === "online";
  const count = useWorkspaces({ hosts, where: isAlertWorkspace }).length;
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <SidebarRow
      icon="LayoutDashboard"
      active={currentScreen?.screenId === DASHBOARD_SCREEN_ID}
      onPress={() => openScreen({ screenId: DASHBOARD_SCREEN_ID })}
      trailing={
        online && count > 0 ? (
          <View accessible accessibilityLabel={strings.sidebarBadgeLabel(count)} style={styles.badge}>
            <Text style={styles.badgeText}>{count}</Text>
          </View>
        ) : undefined
      }
    />
  );
}
