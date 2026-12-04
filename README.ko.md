<p align="center"><img src="plugin/assets/icon.png" alt="Panel Split logo" width="128" height="128"></p>

# Panel Split

[English](README.md) · **한국어**

[Paseo](https://paseo.sh) 플러그인입니다. **서로 다른 워크스페이스와 worktree**의 Agent, 터미널, 파일, 변경 사항(diff), PR을
Paseo 원래 화면 그대로 한 분할 화면에 나란히 띄웁니다.

분할 화면 하나를 **Panel**이라고 부릅니다. Panel은 여러 개 만들어 두고 오갈 수 있습니다.

![왼쪽에 demo-app의 새 Agent와 README, 오른쪽에 feature worktree의 Changes가 열린 Panel](plugin/assets/split.png)

- **워크스페이스 섞기**: 한 worktree의 Agent, 다른 곳의 터미널, 또 다른 곳의 diff를 한 화면에 둡니다.
- **원래 Paseo 화면**: 실제 Paseo 대화(입력창, 모델 선택, 권한 승인), 터미널, 파일 편집기, Changes, 파일 트리, PR 화면을
  그대로 씁니다. 새로 흉내 낸 화면이 아닙니다.
- **Panel에서 바로 만들기**: 새 Agent(Paseo 작성 화면), 새 터미널을 만들거나 아무 워크스페이스의 Changes·파일 트리·PR을
  엽니다.
- **탭 드래그**: 순서를 바꾸거나 다른 분할 창으로 옮기고, 가장자리에 놓으면 새 분할 창이 생깁니다.
- **Panel 여러 개**: 이름을 붙이고 `⌃1`~`⌃9`로 전환합니다.
- **단축키**: 모든 동작이 명령 팔레트(`⌘K`)에 단축키와 함께 나오고, 키를 바꿀 수 있습니다.
- **Panel 표시**: 사이드바 워크스페이스 아래에 어느 Panel에 들어 있는지 표시됩니다. 끌 수 있습니다.
- **영어·한국어**: Paseo 앱 언어를 따릅니다. 그 밖의 언어는 영어로 나옵니다.

## 필요 조건

- Paseo **0.18.2 이상**, 데스크톱 앱 또는 웹 클라이언트
- 플러그인 사용 켜기: **설정 → Plugins → Enable plugins**

## 설치

Paseo에서 **설정 → Plugins**를 열고 **Plugin source**에 아래를 붙여 넣은 뒤 **Install plugin**을 누릅니다.

```text
git:donghakang/paseo-panel-split:plugin
```

또는 Paseo 데몬이 도는 컴퓨터의 터미널에서 설치합니다.

```bash
paseo plugin install git:donghakang/paseo-panel-split:plugin
```

끝의 `:plugin`은 이 저장소의 `plugin/` 폴더를 고른다는 뜻입니다. 나중에 업데이트할 때는 아래를 실행합니다.

```bash
paseo plugin update panel-split
```

## 사용법

### Panel 열고 추가하기

![Add to Panel 창: 왼쪽에서 워크스페이스를 고르고, 오른쪽 1단계에서 할 일, 2단계에서 열 항목을 고릅니다](plugin/assets/add-dialog.png)

1. 사이드바에서 **Panel**을 누릅니다.
2. 분할 창 탭 바의 `+`나 사이드바 Panel 줄의 `+`를 누르면 **Add to Panel** 창이 열립니다.
3. 왼쪽에서 워크스페이스를 고릅니다. 프로젝트는 사이드바와 같은 순서이고, 검색하거나 접을 수 있습니다. `+`를 누른 분할
   창의 워크스페이스가 미리 선택돼 있습니다.
4. 오른쪽에서 먼저 무엇을 할지 고릅니다.
   - **기존 항목 열기**: 그 워크스페이스에 이미 있는 Agent와 터미널 목록입니다. 검색과 필터(전체, 실행 중, 확인 필요,
     안 읽음)가 있고, 이미 Panel에 있는 항목은 어느 Panel에 있는지 표시됩니다. 항목이 있으면 이것이 먼저 선택됩니다.
   - **이 워크스페이스에 새로 만들기**: 고른 워크스페이스 안에 새로 만듭니다.
   - **새 worktree에 만들기**: Paseo가 그 프로젝트에서 새 브랜치와 worktree를 먼저 만들고(브랜치 이름은 Paseo가 정함)
     그곳에 엽니다.

   그다음 열 항목을 고릅니다. 새로 만들기에서 **New agent**를 누르면 Paseo 작성 화면이 탭으로 열리고, 첫 메시지를
   보내면 그 탭이 Agent 대화로 바뀝니다. **New terminal**은 터미널을 만듭니다. **Changes**, **File tree**,
   **Pull request**는 해당 화면을 엽니다.
5. 아래쪽에서 **현재 분할 창**과 **새 분할 창** 중 열 위치를 고릅니다.

이미 Panel에 있는 항목을 다시 추가하면 새로 열지 않고 기존 탭으로 이동합니다.

Panel 탭 안에서 파일 트리나 diff의 파일을 열면 그 파일도 Panel 탭으로 열립니다. "옆에 열기"를 고르면 오른쪽에 새 분할
창으로 열립니다.

### 분할 창 배치

- **탭 제목을 끌어서** 놓을 수 있습니다.
  - 탭 바에 놓으면 순서를 바꾸거나 그 창으로 옮깁니다.
  - 창 가운데에 놓으면 그 창에 합칩니다.
  - 창 가장자리에 놓으면 그 방향으로 새 분할 창이 생깁니다.

  `Esc`로 취소합니다. 탭을 옮겨서 빈 창은 자동으로 사라지고, 남은 창이 공간을 똑같이 나눠 씁니다.
- 창 사이의 선을 끌어서 크기를 조절합니다.
- 탭 바의 최대화 버튼을 누르면 그 창만 크게 보이고, 다시 누르면 돌아옵니다.
- 빈 분할 창은 탭 바의 `×`로 닫습니다.
- 탭을 닫아도 Agent가 멈추거나 터미널이 종료되지 않습니다. 실행 중인 Agent 탭이나 저장하지 않은 파일을 닫을 때는 먼저
  확인을 묻습니다.

### Panel 여러 개

사이드바 Panel 줄의 `⇅` 버튼을 누르면 Panel 목록이 나옵니다. 여기서 만들기, 이름 바꾸기, 삭제를 합니다. `⌃1`~`⌃9`로
전환하고, Panel이 두 개 이상이면 사이드바 줄에 현재 Panel 이름이 함께 보입니다.

### 단축키

Panel 화면에서만 동작합니다. 메뉴, 대화 상자, `⌘K`가 열려 있을 때는 동작하지 않습니다.

| 동작 | 기본 키 |
| --- | --- |
| Panel 1~9로 전환 | `⌃1` … `⌃9` |
| 오른쪽 / 아래로 분할 | `⌘⌥\` / `⌘⌥-` |
| 왼쪽 / 오른쪽 / 위 / 아래 창으로 이동 | `⌘⌥←` `⌘⌥→` `⌘⌥↑` `⌘⌥↓` |
| Add to Panel 열기 | `⌘⌥N` |
| 창 최대화 / 복원 | `⌘⌥↩` |
| 탭 닫기 | `⌘W` |
| 다음 / 이전 탭 | `⌘⌥]` / `⌘⌥[` |

모든 동작은 `⌘K`에서 "Panel: …"으로도 실행할 수 있고, 현재 단축키가 함께 보입니다. Panel마다 "Panel: \<이름\>(으)로 전환"
명령도 있습니다.

**키를 바꾸려면** **설정 → Plugins → Panel Split → Shortcuts**를 엽니다.

1. **Change**를 누르고 새 키를 누릅니다. `Esc`로 취소합니다.
2. **Reset**을 누르면 기본값으로 돌아갑니다.

키는 `⌘`, `⌃`, `⌥` 중 하나를 함께 눌러야 하고, Paseo나 다른 Panel 명령이 쓰는 키는 쓸 수 없습니다. 설정은 기기별로
저장됩니다. Panel 전환은 항상 `⌃1`~`⌃9`입니다.

### 워크스페이스 표시

Panel에 들어 있는 워크스페이스 아래에는 사이드바에 Panel Split 로고와 Panel 이름(예: "Panel 1")이 표시됩니다. **설정 → Plugins → Panel Split**에서 끌 수 있습니다.

## 한계

- **데스크톱 앱과 웹에서만 동작합니다.** 휴대폰이나 좁은 창에서는 "더 넓은 창이 필요합니다"라는 안내가 나옵니다.
- **기기별로 저장됩니다.** Panel과 단축키 설정은 기기마다 따로 저장되고, 기기 사이에 동기화되지 않습니다.
- **Panel 밖에서 열리는 버튼이 있습니다.** Agent 대화 안의 "View changes" 버튼과 서브 Agent 목록은 Paseo와 똑같이 그
  Agent의 원래 워크스페이스에서 열립니다. Changes는 **Add to Panel → 새로 만들기**에서 여세요. 브라우저 탭은 지원하지
  않습니다.
- **보내지 않은 입력은 공유되지 않습니다.** Panel 탭과 Agent의 원래 워크스페이스에서 각각 따로 유지됩니다.
- **분할 창마다 보이는 탭 하나만 띄웁니다.** 탭을 바꾸면 화면을 다시 불러오므로 터미널·파일의 스크롤 위치가 처음으로
  돌아갑니다.

## 동작 방식과 업데이트 시 주의점

`plugin/client/native/` 폴더를 빼면 모두 Paseo 공식 플러그인 API를 씁니다. 이 폴더는 실행 중인 앱에서 Paseo 원래 화면을
찾아 Panel 안에 띄웁니다. Paseo에 아직 이 기능을 위한 공식 API가 없기 때문입니다.

Paseo 업데이트로 이 내부 부품 이름이 바뀌면 Panel 화면에 "이 Paseo 버전과 호환되지 않습니다. 없는 항목: …"이 나옵니다.
그래도 사이드바, Panel 목록, 추가 창은 계속 동작하고, 아이콘처럼 없어도 되는 부품은 일반 모양으로 대체됩니다. 내부 부품
목록은 `plugin/client/native/contract.ts`에 있고, 자세한 내용은
[docs/design/native-bridge.md](docs/design/native-bridge.md)에 있습니다.

## 개발

```bash
cd plugin
npm install
npm test               # 단위 테스트 (레이아웃, 드래그 위치, 단축키, 설정, 번역 등)
npm run typecheck

paseo plugin install "$(pwd)"        # 이 폴더에서 설치
paseo plugin reload panel-split      # 코드를 고친 뒤 실행하고, 앱에서 ⌘R로 새로고침
paseo plugin logs panel-split        # 데몬 쪽 로그와 로드 오류
```

설계 문서는 [docs/design](docs/design)에 있습니다. 버전별 변경 사항은 [CHANGELOG.md](CHANGELOG.md), 릴리스 절차는 [RELEASING.md](RELEASING.md)에 있습니다.

## 참고

[paseo-deck](https://github.com/MinLeeV5/paseo-deck)에서 아이디어를 얻었습니다. Panel Split은 처음부터 새로 작성했고,
paseo-deck의 코드를 쓰지 않았습니다.
