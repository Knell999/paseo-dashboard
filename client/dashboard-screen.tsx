import type { PluginTheme, PluginWorkspaceSnapshot, WorkspaceIndicator } from "@getpaseo/plugin";
import type { Group, PluginScreenProps, WorkspaceRef } from "@getpaseo/plugin/client";
import { useHosts, useWorkspaces } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { ProjectSection } from "./project-section";
import {
  compareWorkspaces,
  countByIndicator,
  hostConnection,
  isVisibleWorkspace,
  WORKSPACE_INDICATORS,
} from "./status";
import { strings } from "./strings";
import { SummaryBar } from "./summary-bar";
import { ClockProvider } from "./time";

function indicatorOf(workspace: PluginWorkspaceSnapshot): WorkspaceIndicator {
  return workspace.indicator;
}

function projectOf(workspace: PluginWorkspaceSnapshot) {
  return { key: workspace.project.key, title: workspace.projectDisplayName };
}

/** Title, then project key, so sections with the same name keep their places when cards change. */
function compareSections(a: Group<WorkspaceRef>, b: Group<WorkspaceRef>): number {
  const byTitle = (a.title ?? "").localeCompare(b.title ?? "");
  if (byTitle !== 0) return byTitle;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

function createStyles(theme: PluginTheme, compact: boolean) {
  return {
    screen: { flex: 1, backgroundColor: theme.colors.surface0 },
    content: { padding: compact ? 12 : 24, gap: compact ? 16 : 24 },
    notice: { alignItems: "center", gap: 8, paddingVertical: 48, paddingHorizontal: 16 },
    noticeTitle: { color: theme.colors.foreground, fontSize: 14, lineHeight: 20, fontWeight: "600" },
    noticeDetail: {
      color: theme.colors.foregroundMuted,
      fontSize: 12,
      lineHeight: 16,
      textAlign: "center",
    },
  } as const;
}

type Styles = ReturnType<typeof createStyles>;

function Notice({
  icon,
  title,
  detail,
  theme,
  styles,
}: {
  icon: string;
  title: string;
  detail?: string;
  theme: PluginTheme;
  styles: Styles;
}) {
  return (
    <View style={styles.notice}>
      <Icon name={icon} size={24} color={theme.colors.foregroundMuted} />
      <Text accessibilityRole="header" style={styles.noticeTitle}>
        {title}
      </Text>
      {detail ? <Text style={styles.noticeDetail}>{detail}</Text> : null}
    </View>
  );
}

export function DashboardScreen({ theme, host, layout, navigation }: PluginScreenProps) {
  const hosts = useMemo(() => [host.id], [host.id]);
  const connection = hostConnection(useHosts(), host.id);
  const [filter, setFilter] = useState<WorkspaceIndicator | null>(null);
  const indicatorGroups = useWorkspaces({
    hosts,
    where: isVisibleWorkspace,
    groupBy: indicatorOf,
  });
  const counts = useMemo(() => countByIndicator(indicatorGroups), [indicatorGroups]);
  const total = WORKSPACE_INDICATORS.reduce((sum, indicator) => sum + counts[indicator], 0);
  // Sections come from the same visible workspaces as the counts, whether or not the project is cached.
  // Cards keep `compareWorkspaces` order inside each group; sections are ordered separately.
  const projectGroups = useWorkspaces({
    hosts,
    where: (workspace) =>
      isVisibleWorkspace(workspace) && (filter === null || workspace.indicator === filter),
    orderBy: compareWorkspaces,
    groupBy: projectOf,
  });
  const sections = useMemo(() => [...projectGroups].sort(compareSections), [projectGroups]);
  const styles = useMemo(() => createStyles(theme, layout.compact), [theme, layout.compact]);

  // Without a live connection the cache is not a fact about the host, so show no counts or empty states.
  if (connection !== "online") {
    const connecting = connection === "connecting";
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Notice
          icon={connecting ? "Loader" : "WifiOff"}
          title={connecting ? strings.hostConnecting : strings.hostDisconnected}
          detail={
            connecting
              ? strings.hostConnectingDetail(host.label)
              : strings.hostDisconnectedDetail(host.label)
          }
          theme={theme}
          styles={styles}
        />
      </ScrollView>
    );
  }

  let empty: string | null = null;
  if (total === 0) empty = strings.emptyWorkspaces;
  else if (filter !== null && counts[filter] === 0) empty = strings.emptyFilter;

  return (
    <ClockProvider>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <SummaryBar
          counts={counts}
          total={total}
          filter={filter}
          onFilterChange={setFilter}
          theme={theme}
          compact={layout.compact}
        />
        {empty !== null ? (
          <Notice icon="Inbox" title={empty} theme={theme} styles={styles} />
        ) : (
          sections.map((section) => (
            <ProjectSection
              key={section.key}
              title={section.title ?? ""}
              workspaces={section.items}
              hosts={hosts}
              theme={theme}
              compact={layout.compact}
              navigation={navigation}
            />
          ))
        )}
      </ScrollView>
    </ClockProvider>
  );
}
