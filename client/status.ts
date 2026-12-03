import type {
  PluginAgentSnapshot,
  PluginTheme,
  PluginWorkspaceSnapshot,
  WorkspaceIndicator,
} from "@getpaseo/plugin";
import type { Group, PluginHostSummary } from "@getpaseo/plugin/client";
import { strings } from "./strings";

export type StatusAppearance = {
  color: keyof PluginTheme["colors"];
  icon?: string;
};

export type StatusSurface = "surface0" | "surface1" | "surface2";

const warningAppearance = { color: "statusWarning", icon: "TriangleAlert" } satisfies StatusAppearance;
const errorAppearance = { color: "statusDanger", icon: "CircleX" } satisfies StatusAppearance;
const runningAppearance = { color: "accent", icon: "Play" } satisfies StatusAppearance;
const attentionAppearance = { color: "foreground", icon: "Eye" } satisfies StatusAppearance;

/** Workspace indicators in display priority: summary chips, card order. */
export const WORKSPACE_INDICATORS: readonly WorkspaceIndicator[] = [
  "needs_input",
  "failed",
  "running",
  "attention",
  "done",
];

export const WORKSPACE_STATUS: Record<WorkspaceIndicator, StatusAppearance & { label: string }> = {
  needs_input: { label: strings.workspaceStatus.needs_input, ...warningAppearance },
  failed: { label: strings.workspaceStatus.failed, ...errorAppearance },
  running: { label: strings.workspaceStatus.running, ...runningAppearance },
  attention: { label: strings.workspaceStatus.attention, ...attentionAppearance },
  done: { label: strings.workspaceStatus.done, color: "statusSuccess", icon: "Check" },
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

export const SESSION_STATUS: Record<SessionStatusKey, StatusAppearance> = {
  permission: warningAppearance,
  error: errorAppearance,
  running: runningAppearance,
  background: { color: "accent" },
  attention: attentionAppearance,
  idle: { color: "foregroundMuted", icon: "Clock" },
  closed: { color: "foregroundMuted" },
};

type Rgb = { red: number; green: number; blue: number };
type Rgba = Rgb & { alpha: number };

// Paseo theme colors accept RGB, RRGGBB, or RRGGBBAA hex values.
function parseThemeColor(value: string): Rgba | undefined {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value)) return undefined;

  const hex = value.length === 4 ? value.slice(1).replace(/./g, "$&$&") : value.slice(1);
  return {
    red: Number.parseInt(hex.slice(0, 2), 16) / 255,
    green: Number.parseInt(hex.slice(2, 4), 16) / 255,
    blue: Number.parseInt(hex.slice(4, 6), 16) / 255,
    alpha: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
  };
}

function composite(overlay: Rgba, base: Rgb): Rgb {
  const { alpha } = overlay;
  return {
    red: overlay.red * alpha + base.red * (1 - alpha),
    green: overlay.green * alpha + base.green * (1 - alpha),
    blue: overlay.blue * alpha + base.blue * (1 - alpha),
  };
}

function luminance({ red, green, blue }: Rgb): number {
  const linearize = (channel: number) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  return 0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);
}

export function statusColors(
  theme: PluginTheme,
  appearance: StatusAppearance,
  backgroundLayers: readonly StatusSurface[],
): { marker: string; label: string } {
  const { colors } = theme;
  const foreground = colors.foreground;
  const color = colors[appearance.color];
  const fallback = { marker: foreground, label: foreground };
  if (color === foreground) return fallback;

  const marker = parseThemeColor(color);
  let background: Rgb | undefined;
  for (const layer of backgroundLayers) {
    const parsed = parseThemeColor(colors[layer]);
    if (!parsed) background = undefined;
    else if (parsed.alpha === 1) background = parsed;
    else if (background) background = composite(parsed, background);
  }
  // Without an opaque layer, the host's underlying color is unknown to the plugin.
  if (!marker || !background) return fallback;

  const markerLuminance = luminance(composite(marker, background));
  const backgroundLuminance = luminance(background);
  const contrast =
    (Math.max(markerLuminance, backgroundLuminance) + 0.05) /
    (Math.min(markerLuminance, backgroundLuminance) + 0.05);
  return {
    marker: contrast >= 3 ? color : foreground,
    label: !appearance.icon && contrast >= 4.5 ? color : foreground,
  };
}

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
