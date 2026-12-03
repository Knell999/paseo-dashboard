import type { PluginAgentSnapshot, PluginTheme } from "@getpaseo/plugin";
import type { AgentRef, PluginScreenProps } from "@getpaseo/plugin/client";
import { useAgent } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import { classifySession, SESSION_STATUS_COLOR, sessionStatusLabel } from "./status";
import { strings } from "./strings";
import { RelativeTime } from "./time";

const ROW_PADDING = 12;
const INDENT = 16;
// Deeper sessions keep their tree position but stop moving right, so titles keep their room.
const MAX_INDENT_DEPTH = 4;

function selectSession(agent: PluginAgentSnapshot) {
  return {
    title: agent.title ?? agent.provider,
    provider: agent.provider,
    model: agent.model,
    status: classifySession(agent),
    backgroundCount: agent.backgroundWork.count,
    lastActivityAt: agent.lastActivityAt,
  };
}

function createStyles(theme: PluginTheme) {
  return {
    row: { flexDirection: "row", paddingVertical: 6, paddingRight: ROW_PADDING },
    pressed: { backgroundColor: theme.colors.surface2 },
    branch: { width: INDENT, paddingTop: 2 },
    body: { flex: 1, minWidth: 0, gap: 2 },
    line: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: { flex: 1, color: theme.colors.foreground, fontSize: 13, lineHeight: 18 },
    meta: { flex: 1, color: theme.colors.foregroundMuted, fontSize: 11, lineHeight: 16 },
    time: { color: theme.colors.foregroundMuted, fontSize: 11, lineHeight: 16 },
    status: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 },
    dot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 11, lineHeight: 16 },
  } as const;
}

export function SessionRow({
  reference,
  depth,
  theme,
  navigation,
}: {
  reference: AgentRef;
  depth: number;
  theme: PluginTheme;
  navigation: PluginScreenProps["navigation"];
}) {
  const session = useAgent(reference, selectSession);
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (!session) return null;

  const statusLabel = sessionStatusLabel(session.status, session.backgroundCount);
  const statusColor = theme.colors[SESSION_STATUS_COLOR[session.status]];
  const meta = session.model ? `${session.provider} · ${session.model}` : session.provider;
  const indentDepth = Math.min(depth, MAX_INDENT_DEPTH);
  const indent = { paddingLeft: ROW_PADDING + Math.max(0, indentDepth - 1) * INDENT };

  const content = (
    <>
      {depth > 0 ? (
        <View style={styles.branch}>
          <Icon name="CornerDownRight" size={12} color={theme.colors.foregroundMuted} />
        </View>
      ) : null}
      <View style={styles.body}>
        <View style={styles.line}>
          <Text numberOfLines={1} style={styles.title}>
            {session.title}
          </Text>
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text numberOfLines={1} style={[styles.statusText, { color: statusColor }]}>
              {statusLabel}
            </Text>
          </View>
        </View>
        <View style={styles.line}>
          <Text numberOfLines={1} style={styles.meta}>
            {meta}
          </Text>
          <RelativeTime iso={session.lastActivityAt} mode="ago" style={styles.time} />
        </View>
      </View>
    </>
  );

  if (!navigation) {
    return (
      <View
        accessible
        accessibilityLabel={strings.sessionLabel(session.title, statusLabel)}
        style={[styles.row, indent]}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={strings.openSessionLabel(session.title, statusLabel)}
      onPress={() => navigation.openAgent({ agentId: reference.id, serverId: reference.hostId })}
      style={({ pressed }) => [styles.row, indent, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}
