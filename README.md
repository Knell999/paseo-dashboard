# 워크스페이스 대시보드

Paseo에서 선택한 호스트의 워크스페이스와 에이전트 세션 상태를 한 화면에 모아 보여 주는 플러그인입니다. 여러 프로젝트에서 작업할 때 실행 중인 세션과 입력이나 확인이 필요한 작업을 빠르게 찾을 수 있습니다.

## 설치

Paseo 앱과 데몬 모두 **0.18.2 이상**이어야 합니다. 설치할 호스트의 **Settings → Plugins**에서 **Enable plugins**를 켜세요.

### GitHub에서 설치

Paseo 앱의 **Settings → Plugins → Plugin source**에 `git:Knell999/paseo-dashboard`를 붙여넣고 **Install plugin**을 누릅니다.

터미널에서 설치하려면 다음 명령을 실행합니다.

```bash
paseo plugin install git:Knell999/paseo-dashboard
```

설치가 끝나면 Paseo 사이드바에서 **작업 대시보드**를 엽니다.

### 로컬 폴더에서 설치

저장소를 Paseo 데몬이 실행되는 머신에 내려받은 뒤, `paseo-plugin.json`이 있는 폴더에서 실행합니다.

```bash
paseo plugin install "$(pwd)"
paseo plugin ls workspace-dashboard
```

목록에서 `workspace-dashboard`의 상태가 `running`이면 Paseo 앱에서 대시보드를 열 수 있습니다.

## 업데이트

플러그인을 사용하는 각 Paseo 데몬 호스트에서 등록된 설치 방식과 경로를 확인합니다.

```bash
paseo plugin ls workspace-dashboard --json
```

`installation.identity.kind`가 `directory`이면, `path`에 표시된 설치 디렉터리가 Git 복제본을 가리키는지 확인합니다. 아래 경로를 실제 `path` 값으로 바꾸고, 해당 복제본에서 `main`을 체크아웃한 상태로 실행합니다.

```bash
git -C "/path/to/registered/plugin" pull --ff-only origin main &&
  paseo plugin reload workspace-dashboard
```

`installation.identity.kind`가 `git`이면 Paseo가 관리하는 설치본을 업데이트합니다. 명령이 보여 주는 대상 커밋을 확인하고 승인합니다.

```bash
paseo plugin update workspace-dashboard
```

업데이트 후 `paseo plugin ls workspace-dashboard`에서 상태가 `running`인지 확인하고 **작업 대시보드**를 다시 엽니다.

### `Plugin manifest is missing` 오류

`git pull`이 `Already up to date`를 출력해도 Paseo가 등록한 경로와 업데이트한 복제본은 서로 다를 수 있습니다. `paseo plugin ls workspace-dashboard --json`의 `path`와 오류 메시지에 나온 경로를 확인합니다. `directory` 설치에서 등록 경로에 `paseo-plugin.json`이 없다면, 폴더가 옮겨졌거나 심볼릭 링크가 끊어졌는지 확인합니다. 등록 경로가 매니페스트를 포함한 복제본을 가리키도록 복구한 다음 `paseo plugin reload workspace-dashboard`를 다시 실행합니다.

## 사용 방법

1. Paseo 사이드바 상단의 **작업 대시보드**를 누르거나, Command Center에서 **작업 대시보드 열기**를 실행합니다.
2. 화면 상단에서 상태별 워크스페이스 수를 확인합니다. **입력 필요**, **실패**, **실행 중**, **확인 필요**, **완료** 중 하나를 누르면 해당 상태만 표시됩니다. 사이드바 배지에는 입력이 필요하거나 실패한 워크스페이스 수가 표시됩니다.
3. 프로젝트별 카드에서 워크스페이스 상태와 경과 시간, 브랜치, 추가·삭제 줄 수, 워크트리 여부, 에이전트 세션을 확인합니다. 카드 제목을 누르면 워크스페이스가 열리고, 세션 행을 누르면 해당 에이전트가 열립니다.

## 표시 범위와 데이터

- Paseo에서 선택한 호스트 한 대를 표시합니다. 연결 중이거나 연결이 끊기면 목록과 개수 대신 연결 상태를 안내합니다.
- 백그라운드 또는 보관 상태의 워크스페이스, 백그라운드 헬퍼 에이전트, 보관된 에이전트는 목록에서 제외합니다.
- 화면은 한국어로 제공됩니다. 대시보드에서 상태를 조회하고 각 작업으로 이동할 수 있습니다.
- Paseo 앱이 이미 캐시하고 구독하는 상태를 사용하므로 화면과 배지가 자동으로 갱신됩니다. 플러그인은 데이터를 외부로 전송하지 않습니다.

## 개발

개발 의존성을 설치하고 타입을 검사하려면 **Node.js 20.19.4 이상**이 필요합니다.

```bash
npm ci
npm run typecheck
```

로컬 경로로 설치한 플러그인의 코드를 수정한 뒤에는 `paseo plugin reload workspace-dashboard`로 변경 사항을 불러올 수 있습니다.

- [paseo-plugin.json](paseo-plugin.json)에서 플러그인 ID와 Paseo 버전 요구 사항을 정의합니다.
- [index.client.tsx](index.client.tsx)에서 대시보드 화면, 사이드바 항목, Command Center 명령을 등록합니다.
- [client/](client/)에는 대시보드 UI와 상태 집계 로직이 있습니다.
- [OVERVIEW.md](OVERVIEW.md)는 Paseo 플러그인 목록에 표시할 소개 문서입니다.
