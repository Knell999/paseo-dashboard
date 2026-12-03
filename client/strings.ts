import type { WorkspaceIndicator } from "@getpaseo/plugin";

export const strings = {
  dashboardTitle: "Mac mini 작업 대시보드",
  sidebarTitle: "Mac mini 작업 대시보드",
  openDashboard: "Mac mini 작업 대시보드 열기",

  workspaceStatus: {
    needs_input: "입력 필요",
    failed: "실패",
    running: "실행 중",
    attention: "확인 필요",
    done: "완료",
  } satisfies Record<WorkspaceIndicator, string>,

  sessionStatus: {
    permission: "권한 대기",
    error: "오류",
    running: "실행 중",
    background: (count: number) => `백그라운드 작업 중 (${count})`,
    attention: "확인 필요",
    idle: "대기",
    closed: "종료",
  },

  filterAll: "전체",
  filterChipLabel: (label: string, count: number) => `${label} ${count}개`,

  worktree: "워크트리",
  emptyWorkspaces: "워크스페이스 없음",
  emptyFilter: "필터 결과 없음",
  hostConnecting: "호스트 연결 중",
  hostConnectingDetail: (hostLabel: string) =>
    `${hostLabel}에 연결되면 워크스페이스 상태가 표시됩니다.`,
  hostDisconnected: "호스트 연결 끊김",
  hostDisconnectedDetail: (hostLabel: string) =>
    `${hostLabel}에 다시 연결되면 워크스페이스 상태가 표시됩니다.`,

  openWorkspaceLabel: (title: string, status: string) => `${title}, ${status}, 워크스페이스 열기`,
  openSessionLabel: (title: string, status: string) => `${title}, ${status}, 세션 열기`,
  sessionLabel: (title: string, status: string) => `${title}, ${status}`,
  diffStatLabel: (additions: number, deletions: number) =>
    `추가 ${additions}줄, 삭제 ${deletions}줄`,
  sidebarBadgeLabel: (count: number) => `입력 필요 또는 실패 워크스페이스 ${count}개`,

  agoJustNow: "방금 전",
  agoMinutes: (n: number) => `${n}분 전`,
  agoHours: (n: number) => `${n}시간 전`,
  agoDays: (n: number) => `${n}일 전`,
  elapsedJustNow: "방금",
  elapsedMinutes: (n: number) => `${n}분째`,
  elapsedHours: (n: number) => `${n}시간째`,
  elapsedDays: (n: number) => `${n}일째`,
} as const;
