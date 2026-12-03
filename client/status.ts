import type {
  PluginAgentSnapshot,
  PluginTheme,
  PluginWorkspaceSnapshot,
  WorkspaceIndicator,
} from "@getpaseo/plugin";
import type { Group, PluginHostSummary } from "@getpaseo/plugin/client";
import { strings } from "./strings";

export type ColorToken = keyof PluginTheme["colors"];

/** Workspace indicators in display priority: summary chips, card order. */
export const WORKSPACE_INDICATORS: readonly WorkspaceIndicator[] = [
  "needs_input",
  "failed",
  "running",
  "attention",
  "done",
];

export const WORKSPACE_STATUS: Record<WorkspaceIndicator, { label: string; color: ColorToken }> = {
  needs_input: { label: strings.workspaceStatus.needs_input, color: "statusWarning" },
  failed: { label: strings.workspaceStatus.failed, color: "statusDanger" },
  running: { label: strings.workspaceStatus.running, color: "accent" },
  attention: { label: strings.workspaceStatus.attention, color: "statusSuccess" },
  done: { label: strings.workspaceStatus.done, color: "foregroundMuted" },
};

const INDICATOR_RANK: Record<WorkspaceIndicator, number> = {
  needs_input: 0,
  failed: 1,
  running: 2,
  attention: 3,
  done: 4,
};

export type SessionStatusKey =
  | "permission"
  | "error"
  | "running"
  | "background"
  | "attention"
  | "idle"
  | "closed";

type SessionFields = Pick<
  PluginAgentSnapshot,
  "status" | "requiresAttention" | "attentionReason" | "backgroundWork"
>;

/** First match wins. A running session's stale error reason does not hide that it is running. */
export function classifySession(agent: SessionFields): SessionStatusKey {
  if (agent.attentionReason === "permission") return "permission";
  if (agent.status === "error") return "error";
  if (agent.status === "running" || agent.status === "initializing") return "running";
  if (agent.requiresAttention && agent.attentionReason === "error") return "error";
  if (agent.backgroundWork.count > 0) return "background";
  if (agent.requiresAttention) return "attention";
  return agent.status;
}

export const SESSION_STATUS_COLOR: Record<SessionStatusKey, ColorToken> = {
  permission: "statusWarning",
  error: "statusDanger",
  running: "accent",
  background: "accent",
  attention: "statusSuccess",
  idle: "foregroundMuted",
  closed: "foregroundMuted",
};

export function sessionStatusLabel(key: SessionStatusKey, backgroundCount: number): string {
  return key === "background"
    ? strings.sessionStatus.background(backgroundCount)
    : strings.sessionStatus[key];
}

/** Background workspaces and workspaces being archived get no card. */
export function isVisibleWorkspace(workspace: PluginWorkspaceSnapshot): boolean {
  return !workspace.background && !workspace.archivingAt;
}

/** Background agents are helpers the user never opens. */
export function isVisibleSession(agent: PluginAgentSnapshot): boolean {
  return !agent.background;
}

/** Workspaces counted by the sidebar badge. */
export function isAlertWorkspace(workspace: PluginWorkspaceSnapshot): boolean {
  return (
    isVisibleWorkspace(workspace) &&
    (workspace.indicator === "needs_input" || workspace.indicator === "failed")
  );
}

/**
 * `statusEnteredAt` dates the raw status. Paseo can show another indicator over a raw `done`,
 * and then the timestamp does not describe what the card shows.
 */
export function workspaceElapsedSince(
  workspace: Pick<PluginWorkspaceSnapshot, "indicator" | "status" | "statusEnteredAt">,
): string | null {
  return workspace.indicator === workspace.status ? workspace.statusEnteredAt : null;
}

export function workspaceTitle(workspace: Pick<PluginWorkspaceSnapshot, "title" | "name">): string {
  return workspace.title ?? workspace.name;
}

function timestamp(iso: string | null): number | null {
  if (iso === null) return null;
  const value = Date.parse(iso);
  return Number.isNaN(value) ? null : value;
}

/**
 * Status priority, then the most recent status change the card shows (missing last), then title.
 * Uses the same timestamp as the elapsed time, so a card Paseo shows over a raw `done` sorts last.
 */
export function compareWorkspaces(a: PluginWorkspaceSnapshot, b: PluginWorkspaceSnapshot): number {
  const rank = INDICATOR_RANK[a.indicator] - INDICATOR_RANK[b.indicator];
  if (rank !== 0) return rank;
  const left = timestamp(workspaceElapsedSince(a));
  const right = timestamp(workspaceElapsedSince(b));
  if (left !== right) {
    if (left === null) return 1;
    if (right === null) return -1;
    return right - left;
  }
  return workspaceTitle(a).localeCompare(workspaceTitle(b));
}

export function countByIndicator(
  groups: readonly Group<unknown>[],
): Record<WorkspaceIndicator, number> {
  const counts: Record<WorkspaceIndicator, number> = {
    needs_input: 0,
    failed: 0,
    running: 0,
    attention: 0,
    done: 0,
  };
  for (const group of groups) {
    const indicator = WORKSPACE_INDICATORS.find((item) => item === group.key);
    if (indicator) counts[indicator] = group.items.length;
  }
  return counts;
}

export type HostConnection = "online" | "connecting" | "disconnected";

/** A host missing from the app's list counts as disconnected. */
export function hostConnection(
  hosts: readonly PluginHostSummary[],
  hostId: string,
): HostConnection {
  const status = hosts.find((host) => host.serverId === hostId)?.status;
  if (status === "online") return "online";
  if (status === "connecting" || status === "idle") return "connecting";
  return "disconnected";
}
