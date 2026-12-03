import type { PluginAgentSnapshot, PluginTheme, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { AgentRef, Group, PluginScreenProps, WorkspaceRef } from "@getpaseo/plugin/client";
import { useAgents, useWorkspace } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { SessionRow } from "./session-row";
import {
  isVisibleSession,
  WORKSPACE_STATUS,
  workspaceElapsedSince,
  workspaceTitle,
} from "./status";
import { StatusLabel } from "./status-label";
import { strings } from "./strings";
import { RelativeTime } from "./time";

const CARD_MIN_WIDTH = 360;

// Group keys are ref keys, so these sentinels cannot collide with an agent.
const ALL_SESSIONS = "workspace-dashboard:all";
const NO_PARENT = "workspace-dashboard:no-parent";

/** Each session lands in the ordered "all" group and in the group of its parent. */
function sessionGroups(agent: PluginAgentSnapshot): readonly string[] {
  return [ALL_SESSIONS, agent.parentAgent?.key ?? NO_PARENT];
}

interface PlacedSession {
  readonly ref: AgentRef;
  readonly depth: number;
}

/**
 * A session nests under its parent only when the parent is a row of this card. A parent that is
 * archived, hidden, or in another workspace or host leaves the session as a root. Every session
 * is placed exactly once, parent cycles included.
 */
function placeSessions(groups: readonly Group<AgentRef>[]): PlacedSession[] {
  const ordered = groups.find((group) => group.key === ALL_SESSIONS)?.items ?? [];
  const shown = new Set(ordered.map((ref) => ref.key));
  const childrenOf = new Map<string, readonly AgentRef[]>();
  const parentOf = new Map<string, string>();
  for (const group of groups) {
    if (group.key === ALL_SESSIONS || group.key === NO_PARENT) continue;
    childrenOf.set(group.key, group.items);
    for (const ref of group.items) parentOf.set(ref.key, group.key);
  }

  const placed: PlacedSession[] = [];
  const seen = new Set<string>();
  const visit = (ref: AgentRef, depth: number) => {
    if (seen.has(ref.key)) return;
    seen.add(ref.key);
    placed.push({ ref, depth });
    for (const child of childrenOf.get(ref.key) ?? []) visit(child, depth + 1);
  };
  for (const ref of ordered) {
    const parent = parentOf.get(ref.key);
    if (parent === undefined || !shown.has(parent)) visit(ref, 0);
  }
  for (const ref of ordered) visit(ref, 0);
  return placed;
}

function selectWorkspace(workspace: PluginWorkspaceSnapshot) {
  return {
    title: workspaceTitle(workspace),
    indicator: workspace.indicator,
    elapsedSince: workspaceElapsedSince(workspace),
    branch: workspace.branch,
    additions: workspace.diffStat?.additions ?? 0,
    deletions: workspace.diffStat?.deletions ?? 0,
    worktree: workspace.kind === "worktree",
  };
}

function createStyles(theme: PluginTheme, compact: boolean) {
  return {
    card: {
      backgroundColor: theme.colors.surface1,
      borderColor: theme.colors.border,
      borderWidth: 1,
      borderRadius: 10,
      overflow: "hidden",
      ...(compact ? {} : { flexGrow: 1, flexShrink: 1, flexBasis: CARD_MIN_WIDTH }),
    },
    header: { paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
    pressed: { backgroundColor: theme.colors.surface2 },
    titleLine: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: {
      flex: 1,
      minWidth: 0,
      color: theme.colors.foreground,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "600",
    },
    status: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 },
    muted: { color: theme.colors.foregroundMuted, fontSize: 12, lineHeight: 16 },
    detailLine: { flexDirection: "row", alignItems: "center", gap: 8 },
    branch: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1, minWidth: 0 },
    branchText: { flexShrink: 1, color: theme.colors.foregroundMuted, fontSize: 12, lineHeight: 16 },
    additions: { color: theme.colors.statusSuccess, fontSize: 12, lineHeight: 16 },
    deletions: { color: theme.colors.statusDanger, fontSize: 12, lineHeight: 16 },
    tag: {
      borderColor: theme.colors.border,
      borderWidth: 1,
      borderRadius: 4,
      paddingHorizontal: 4,
      color: theme.colors.foregroundMuted,
      fontSize: 11,
      lineHeight: 14,
    },
    sessions: {
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      paddingVertical: 4,
    },
  } as const;
}

export function WorkspaceCard({
  reference,
  hosts,
  theme,
  compact,
  navigation,
}: {
  reference: WorkspaceRef;
  hosts: readonly string[];
  theme: PluginTheme;
  compact: boolean;
  navigation: PluginScreenProps["navigation"];
}) {
  const workspace = useWorkspace(reference, selectWorkspace);
  const groups = useAgents({
    hosts,
    where: (agent) => agent.workspace.key === reference.key && isVisibleSession(agent),
    orderBy: "createdAt",
    groupBy: sessionGroups,
  });
  const sessions = useMemo(() => placeSessions(groups), [groups]);
  const styles = useMemo(() => createStyles(theme, compact), [theme, compact]);
  if (!workspace) return null;

  const status = WORKSPACE_STATUS[workspace.indicator];
  const hasDiff = workspace.additions > 0 || workspace.deletions > 0;

  const renderHeader = (pressed = false) => (
    <>
      <View style={styles.titleLine}>
        <Text numberOfLines={1} style={styles.title}>
          {workspace.title}
        </Text>
        <View style={styles.status}>
          <StatusLabel
            label={status.label}
            appearance={status}
            theme={theme}
            backgroundLayers={pressed ? ["surface0", "surface1", "surface2"] : ["surface0", "surface1"]}
          />
          {workspace.elapsedSince ? (
            <>
              <Text style={styles.muted}>·</Text>
              <RelativeTime iso={workspace.elapsedSince} mode="elapsed" style={styles.muted} />
            </>
          ) : null}
        </View>
      </View>
      {workspace.branch || hasDiff || workspace.worktree ? (
        <View style={styles.detailLine}>
          {workspace.branch ? (
            <View style={styles.branch}>
              <Icon name="GitBranch" size={12} color={theme.colors.foregroundMuted} />
              <Text numberOfLines={1} style={styles.branchText}>
                {workspace.branch}
              </Text>
            </View>
          ) : null}
          {hasDiff ? (
            <View
              accessible
              accessibilityLabel={strings.diffStatLabel(workspace.additions, workspace.deletions)}
              style={styles.detailLine}
            >
              <Text style={styles.additions}>+{workspace.additions}</Text>
              <Text style={styles.deletions}>−{workspace.deletions}</Text>
            </View>
          ) : null}
          {workspace.worktree ? <Text style={styles.tag}>{strings.worktree}</Text> : null}
        </View>
      ) : null}
    </>
  );

  return (
    <View style={styles.card}>
      {navigation ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.openWorkspaceLabel(workspace.title, status.label)}
          onPress={() =>
            navigation.openWorkspace({ workspaceId: reference.id, serverId: reference.hostId })
          }
          style={({ pressed }) => [styles.header, pressed ? styles.pressed : null]}
        >
          {({ pressed }) => renderHeader(pressed)}
        </Pressable>
      ) : (
        <View style={styles.header}>{renderHeader()}</View>
      )}
      {/* The plugin API does not say when the agent list is still loading, so zero rows asserts nothing. */}
      {sessions.length > 0 ? (
        <View style={styles.sessions}>
          {sessions.map(({ ref, depth }) => (
            <SessionRow
              key={ref.key}
              reference={ref}
              depth={depth}
              theme={theme}
              navigation={navigation}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
