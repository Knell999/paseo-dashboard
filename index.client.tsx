import type { PluginClientContext } from "@getpaseo/plugin/client";
import { DashboardScreen } from "./client/dashboard-screen";
import { DASHBOARD_SCREEN_ID, DashboardSidebarItem } from "./client/sidebar-item";
import { strings } from "./client/strings";

export default function contribute(client: PluginClientContext) {
  client.addScreen({
    id: DASHBOARD_SCREEN_ID,
    title: strings.dashboardTitle,
    Component: DashboardScreen,
  });
  client.addSidebarHeaderItem({
    id: DASHBOARD_SCREEN_ID,
    title: strings.sidebarTitle,
    Component: DashboardSidebarItem,
  });
  client.addCommandCenterItem({
    id: "open-dashboard",
    title: strings.openDashboard,
    icon: "LayoutDashboard",
    context: "global",
    onSelect: ({ openScreen }) => openScreen({ screenId: DASHBOARD_SCREEN_ID }),
  });
  return () => {};
}
