# Requirements Document

## Introduction

브라우저에서 키보드로 즐기는 갤러그 방식 슈팅 게임의 기본판(galaga-core)입니다. 플레이어는 화면 아래의 우주선을 좌우로 움직이며 총알을 쏘아 위쪽의 적 편대 32마리를 모두 없앱니다. 완성본은 Amazon S3 정적 웹사이트에 올리며, site/index.html, site/style.css, site/game.js 세 파일만으로 동작합니다. 라이브러리, 빌드 도구, 그림 파일, 소리 파일은 쓰지 않고 모든 그래픽은 canvas 도형으로 그립니다.

## Glossary

- **Game**: 브라우저에서 실행되는 갤러그 방식 슈팅 게임 전체
- **Page**: site/index.html 문서
- **Stylesheet**: site/style.css 파일
- **Script**: site/game.js 파일
- **Canvas**: 가로 480 픽셀, 세로 640 픽셀의 게임 화면 요소
- **Player_Ship**: 플레이어가 조작하는 우주선
- **Enemy**: 적 한 마리
- **Formation**: 가로 8마리, 세로 4줄로 배치된 적 32마리의 편대
- **Player_Bullet**: Player_Ship이 위로 쏘는 총알
- **Enemy_Bullet**: Enemy가 아래로 쏘는 총알
- **Star**: 배경에서 위에서 아래로 흐르는 별
- **HUD**: 화면 위쪽에 표시되는 SCORE와 LIVES 표시
- **Score**: 현재 점수
- **Lives**: 남은 목숨 수
- **Invulnerable_State**: 재등장 후 2초 동안 Player_Ship이 깜박이며 Enemy_Bullet에 맞지 않는 상태
- **Title_Screen**: 제목 GALAGA KIRO와 PRESS ENTER TO START를 보여 주는 시작 화면
- **Playing_State**: 게임이 진행 중인 상태
- **Game_Over_State**: Lives가 0이 되어 GAME OVER를 보여 주는 상태
- **Win_State**: 모든 Enemy를 없애 YOU WIN을 보여 주는 상태

## Requirements

### Requirement 1: 파일 구성과 연결

**User Story:** As a 배포 담당자, I want 게임을 세 개의 정적 파일로 구성하고 싶다, so that Amazon S3 정적 웹사이트에 그대로 올릴 수 있다.

#### Acceptance Criteria

1. THE Game SHALL 파일을 site/index.html, site/style.css, site/game.js 세 개로만 구성하며, site 폴더에는 이 세 파일 외의 파일을 포함하지 않는다
2. THE Page SHALL Stylesheet와 Script를 "./style.css"와 "./game.js" 형태의 상대 경로로만 참조하며, 슬래시(/)로 시작하는 절대 경로와 "http:", "https:", "//"로 시작하는 주소를 사용하지 않는다
3. THE Page SHALL site/game.js를 type 속성이 없거나 값이 "text/javascript"인 script 요소 하나로 불러온다
4. THE Script SHALL import 문, export 문, 동적 import() 호출을 포함하지 않는다
5. THE Game SHALL site/index.html, site/style.css, site/game.js 안에 "http://", "https://", "//"로 시작하는 외부 주소(CDN, 웹 글꼴, 외부 이미지 포함)를 0개 포함한다
6. THE Game SHALL 라이브러리, 프레임워크, 빌드 도구를 설치하거나 실행하는 단계 없이 브라우저에서 동작한다
7. THE Game SHALL 그림 파일과 소리 파일을 0개 사용한다
8. WHEN 사용자가 site/index.html을 파일 탐색기에서 두 번 클릭해 브라우저로 열면, THE Game SHALL 웹 서버 없이 3초 이내에 Title_Screen을 표시한다

### Requirement 2: 화면과 배경

**User Story:** As a 플레이어, I want 페이지 가운데에 검은 게임 화면과 흐르는 별 배경을 보고 싶다, so that 우주 공간에서 싸우는 느낌을 받는다.

#### Acceptance Criteria

1. WHEN Page가 로드되면, THE Page SHALL 가로 480 픽셀, 세로 640 픽셀의 검은(RGB 0,0,0) 배경 Canvas를 정확히 하나 표시한다
2. WHILE 브라우저 창의 가로 폭이 480 픽셀 이상이면, THE Page SHALL Canvas의 왼쪽 여백과 오른쪽 여백의 차이가 1 픽셀 이하가 되도록 Canvas를 가로 방향 가운데에 배치한다
3. WHILE Game이 실행 중이면, THE Game SHALL 화면에 Star를 20개 이상 50개 이하로 표시하고 각 Star를 위에서 아래로 이동시킨다
4. WHEN Star의 위쪽 끝이 Canvas 아래쪽 끝(y=640)을 벗어나면, THE Game SHALL 해당 Star를 Canvas 위쪽 끝(y=0 이하)에서 무작위 가로 위치(0 이상 480 이하)로 다시 나타나게 한다
5. WHILE Game이 실행 중이면, THE Game SHALL 각 Star의 이동 속도를 초당 20픽셀 이상 80픽셀 이하로 유지한다
6. THE Game SHALL Player_Ship, Enemy, Player_Bullet, Enemy_Bullet, Star를 이미지 파일 없이 Canvas 도형 그리기만으로 그린다

### Requirement 3: 시작 화면

**User Story:** As a 플레이어, I want 시작 화면에서 Enter 키로 게임을 시작하고 싶다, so that 준비가 되었을 때 플레이할 수 있다.

#### Acceptance Criteria

1. WHEN Page가 처음 열리면, THE Game SHALL 로딩 완료 후 500ms 이내에 GALAGA KIRO 제목과 PRESS ENTER TO START 문구를 가진 Title_Screen을 표시한다
2. WHILE Title_Screen이 표시 중이면, THE Game SHALL 배경 Star를 매 프레임 위에서 아래로 이동시키고, 화면 하단 밖으로 나간 Star는 화면 상단에서 다시 나타나게 하여 Star가 끊김 없이 계속 흐르게 한다
3. WHEN Title_Screen에서 Enter 키가 눌리면, THE Game SHALL 100ms 이내에 Title_Screen을 숨기고 Playing_State로 전환한다
4. WHEN Playing_State가 시작되면, THE Game SHALL Score를 0, Lives를 3으로 설정하고 화면에 표시한다
5. WHILE Title_Screen이 표시 중이면, IF Enter 이외의 키가 눌리면, THEN THE Game SHALL 해당 입력을 무시하고 Title_Screen 상태를 유지한다
6. WHILE Playing_State이면, IF Enter 키가 눌리면, THEN THE Game SHALL 해당 입력을 무시하고 Score와 Lives 값을 변경하지 않는다

### Requirement 4: 플레이어 이동

**User Story:** As a 플레이어, I want 왼쪽, 오른쪽 화살표 키로 우주선을 움직이고 싶다, so that 적 총알을 피하고 적을 조준할 수 있다.

#### Acceptance Criteria

1. WHEN Playing_State가 시작되면, THE Game SHALL Player_Ship의 가로 중심을 Canvas 가로 240에 배치하고, Player_Ship의 아래쪽 가장자리를 Canvas 아래쪽 가장자리에서 위로 20픽셀 떨어진 위치에 배치한다
2. WHILE 왼쪽 화살표 키가 눌려 있고 오른쪽 화살표 키가 눌려 있지 않으면, THE Game SHALL Player_Ship을 왼쪽으로 초당 240픽셀의 일정한 속도로 이동시킨다
3. WHILE 오른쪽 화살표 키가 눌려 있고 왼쪽 화살표 키가 눌려 있지 않으면, THE Game SHALL Player_Ship을 오른쪽으로 초당 240픽셀의 일정한 속도로 이동시킨다
4. THE Game SHALL Player_Ship의 세로 위치를 Playing_State 동안 변경하지 않고 가로 방향으로만 이동시킨다
5. WHILE 왼쪽 화살표 키와 오른쪽 화살표 키가 동시에 눌려 있으면, THE Game SHALL Player_Ship의 위치를 유지한다
6. THE Game SHALL Player_Ship 전체를 항상 Canvas 가로 범위 0 이상 480 이하 안에 유지한다
7. IF 이동 결과 Player_Ship의 왼쪽 가장자리가 0 미만이거나 오른쪽 가장자리가 480 초과이면, THEN THE Game SHALL Player_Ship을 해당 경계(왼쪽 가장자리 0 또는 오른쪽 가장자리 480)에 맞춰 위치시키고 반대 방향 키 입력이 있을 때까지 해당 방향으로 더 이동시키지 않는다
8. WHEN Playing_State가 아닌 상태로 전환되면, THE Game SHALL 눌려 있던 화살표 키 입력에 의한 Player_Ship 이동을 중단하고 Player_Ship 위치를 유지한다

### Requirement 5: 플레이어 발사

**User Story:** As a 플레이어, I want 스페이스 키로 총알을 쏘고 싶다, so that 적을 공격할 수 있다.

#### Acceptance Criteria

1. WHILE Playing_State이고 화면에 Player_Bullet이 2발 미만일 때 WHEN 스페이스 키가 눌리면, THE Game SHALL Player_Ship의 현재 가로 중앙 위치에서 위쪽(y 감소 방향)으로 향하는 Player_Bullet을 한 발 생성한다
2. WHILE Playing_State이고 스페이스 키가 눌려 있는 동안, THE Game SHALL 화면의 Player_Bullet이 2발 미만이 되는 즉시 다음 프레임 이내에 새 Player_Bullet을 한 발 생성한다
3. IF 화면에 Player_Bullet이 2발인 상태에서 스페이스 키가 눌리면, THEN THE Game SHALL 새 Player_Bullet을 생성하지 않고 기존 Player_Bullet 2발의 위치와 이동을 변경하지 않는다
4. WHEN Player_Bullet의 아래쪽 끝이 Canvas 위쪽 끝(y = 0)보다 위로 완전히 벗어나면, THE Game SHALL 해당 Player_Bullet을 제거하고 화면의 Player_Bullet 수를 1 감소시킨다
5. THE Game SHALL 모든 프레임에서 화면에 존재하는 Player_Bullet의 수를 0 이상 2 이하로 유지한다
6. IF Playing_State가 아닌 상태에서 스페이스 키가 눌리면, THEN THE Game SHALL Player_Bullet을 생성하지 않고 화면의 Player_Bullet 수를 변경하지 않는다

### Requirement 6: 적 편대

**User Story:** As a 플레이어, I want 화면 위쪽에 좌우로 움직이는 적 편대를 상대하고 싶다, so that 갤러그 같은 긴장감을 느낀다.

#### Acceptance Criteria

1. WHEN Playing_State가 시작되면, THE Game SHALL 가로 8마리, 세로 4줄, 총 32마리의 Enemy로 Formation을 Canvas 위쪽에 배치하고, 모든 Enemy의 위치가 Canvas 가로 범위 0 이상 480 이하 안에 들어오도록 한다
2. WHILE Playing_State이면, THE Game SHALL Formation의 모든 살아 있는 Enemy를 한 덩어리로 같은 방향, 같은 속도로 좌우 이동시키며, 이동 속도는 초당 60픽셀로 고정한다
3. WHEN 살아 있는 Enemy 중 하나의 가장자리가 Canvas 가로 끝(x=0 또는 x=480)에 닿거나 넘으면, THE Game SHALL 같은 프레임 안에 Formation의 이동 방향을 반대로 바꾸고, Formation 전체를 Canvas 가로 범위 안으로 되돌린다
4. WHILE Playing_State이면, THE Game SHALL Formation의 세로 위치를 시작 시점의 값에서 변하지 않게 유지한다
5. WHILE Playing_State이면, THE Game SHALL 살아 있는 모든 Enemy의 가로 범위를 Canvas 가로 범위 0 이상 480 이하 안에 유지한다
6. WHEN 가장자리에 있던 Enemy가 모두 제거되면, THE Game SHALL 그 다음 프레임부터 남은 살아 있는 Enemy 중 가장 바깥쪽 Enemy를 기준으로 방향 전환을 판단한다
7. WHEN 살아 있는 Enemy가 0마리가 되면, THE Game SHALL Formation의 이동과 방향 전환 판단을 중단한다

### Requirement 7: 적의 공격

**User Story:** As a 플레이어, I want 적이 주기적으로 총알을 쏘기를 원한다, so that 게임에 위험과 긴장감이 생긴다.

#### Acceptance Criteria

1. WHILE Playing_State이고 살아 있는 Enemy가 하나 이상이면, THE Game SHALL 직전 Enemy_Bullet 발사 시점(Playing_State 진입 직후에는 진입 시점)으로부터 1000ms 이상 2000ms 이하의 무작위 간격이 지날 때마다 살아 있는 Enemy 중 하나를 균등한 확률로 선택해 Enemy_Bullet을 한 발 생성한다
2. WHEN Enemy_Bullet이 생성되면, THE Game SHALL 해당 Enemy_Bullet을 선택된 Enemy의 현재 위치에서 시작해 매 프레임 Canvas 아래쪽 방향으로만 일정한 속도로 이동시킨다
3. WHEN Enemy_Bullet 전체가 Canvas 아래쪽 끝을 벗어나면, THE Game SHALL 해당 Enemy_Bullet을 같은 프레임 안에 제거한다
4. IF Enemy가 죽은 상태이면, THEN THE Game SHALL 해당 Enemy를 Enemy_Bullet 발사 대상으로 선택하지 않는다
5. IF 살아 있는 Enemy가 없으면, THEN THE Game SHALL Enemy_Bullet을 새로 생성하지 않는다
6. WHILE Playing_State가 아니면, THE Game SHALL Enemy_Bullet을 새로 생성하지 않는다

### Requirement 8: 적 명중과 점수

**User Story:** As a 플레이어, I want 총알로 적을 맞히면 점수를 얻고 싶다, so that 내 실력을 점수로 확인할 수 있다.

#### Acceptance Criteria

1. WHEN Player_Bullet의 충돌 영역이 살아 있는 Enemy의 충돌 영역과 1픽셀 이상 겹치면, THE Game SHALL 해당 Enemy와 Player_Bullet을 같은 프레임 안에 화면과 게임 상태에서 제거한다
2. WHEN Player_Bullet이 살아 있는 Enemy를 제거하면, THE Game SHALL Score를 정확히 100 증가시키고 증가된 Score를 같은 프레임에 화면에 표시한다
3. WHEN 하나의 Player_Bullet이 한 프레임에 둘 이상의 살아 있는 Enemy와 겹치면, THE Game SHALL 그 Player_Bullet과 겹친 Enemy 중 Enemy 목록에서 가장 앞에 있는 한 마리만 제거하고 Score를 100만 증가시킨다
4. WHEN 둘 이상의 서로 다른 Player_Bullet이 한 프레임에 각각 서로 다른 살아 있는 Enemy와 겹치면, THE Game SHALL 각 Player_Bullet과 해당 Enemy를 제거하고 Score를 명중한 Enemy 수 × 100만큼 증가시킨다
5. WHEN 둘 이상의 Player_Bullet이 한 프레임에 같은 살아 있는 Enemy와 겹치면, THE Game SHALL 해당 Enemy를 한 번만 제거하고 Score를 100만 증가시키며 Player_Bullet은 그 Enemy를 먼저 맞힌 한 발만 제거한다

### Requirement 9: 목숨과 재등장

**User Story:** As a 플레이어, I want 적 총알에 맞아도 목숨이 남아 있으면 이어서 플레이하고 싶다, so that 실수를 만회할 기회를 얻는다.

#### Acceptance Criteria

1. WHEN Enemy_Bullet이 Invulnerable_State가 아닌 Player_Ship과 겹치면, THE Game SHALL Lives를 정확히 1 감소시키고 해당 Enemy_Bullet을 같은 프레임에 제거한다
2. WHEN Lives가 1 감소한 뒤 0보다 크면, THE Game SHALL Player_Ship을 Canvas 아래쪽의 초기 시작 위치(가로 중앙, 게임 시작 시와 동일한 세로 위치)에 다시 배치한다
3. WHEN Player_Ship이 다시 배치되면, THE Game SHALL 2000ms 동안 Invulnerable_State를 유지한다
4. WHILE Invulnerable_State이면, THE Game SHALL Player_Ship을 100ms 주기(보임 100ms, 숨김 100ms 반복)로 깜박이게 그린다
5. WHILE Invulnerable_State이면, THE Game SHALL Enemy_Bullet과 Player_Ship의 충돌을 무시하고 Lives를 변경하지 않으며 Enemy_Bullet도 제거하지 않는다
6. WHEN Invulnerable_State가 시작된 지 2000ms가 지나면, THE Game SHALL Invulnerable_State를 해제하고 Player_Ship을 깜박임 없이 계속 표시한다
7. WHILE Invulnerable_State이면, THE Game SHALL 왼쪽 화살표 키, 오른쪽 화살표 키, 스페이스 키 입력을 Invulnerable_State가 아닐 때와 동일한 이동 속도와 발사 간격 규칙으로 처리한다
8. WHEN Lives가 1 감소한 뒤 0이면, THE Game SHALL Player_Ship을 다시 배치하거나 Invulnerable_State를 시작하지 않고 게임 오버 처리로 전환한다

### Requirement 10: 게임 종료와 다시 시작

**User Story:** As a 플레이어, I want 게임이 끝나면 결과를 보고 Enter 키로 다시 시작하고 싶다, so that 바로 재도전할 수 있다.

#### Acceptance Criteria

1. WHEN Lives가 0이 되면, THE Game SHALL 같은 프레임 안에 Game_Over_State로 전환하고 Canvas 가로·세로 중앙에 GAME OVER 텍스트를 표시한다
2. WHEN 살아 있는 Enemy가 0마리가 되고 Lives가 1 이상이면, THE Game SHALL 같은 프레임 안에 Win_State로 전환하고 Canvas 가로·세로 중앙에 YOU WIN 텍스트를 표시한다
3. WHEN 같은 프레임에 Lives가 0이 되고 살아 있는 Enemy가 0마리가 되면, THE Game SHALL Game_Over_State로 전환하고 GAME OVER 텍스트만 표시하며 YOU WIN 텍스트는 표시하지 않는다
4. WHILE Game_Over_State 또는 Win_State이면, THE Game SHALL Enemy, Player_Bullet, Enemy_Bullet의 위치를 변경하지 않고 충돌 판정을 수행하지 않아 Score와 Lives를 변경하지 않는다
5. WHILE Game_Over_State 또는 Win_State이면, THE Game SHALL 상태 전환 시점의 최종 Score 값을 HUD에 매 프레임 계속 표시한다
6. WHEN Game_Over_State 또는 Win_State에서 Enter 키가 눌리면, THE Game SHALL Score를 0, Lives를 3으로 설정하고 새 Formation과 새 Player_Ship을 초기 위치에 생성한 뒤 Playing_State로 전환한다
7. WHEN Game_Over_State 또는 Win_State에서 Playing_State로 다시 시작되면, THE Game SHALL 이전 판의 Player_Bullet과 Enemy_Bullet을 0개로 비우고 Invulnerable_State를 해제하며 GAME OVER 또는 YOU WIN 텍스트를 제거한다
8. WHILE Playing_State이면, THE Game SHALL Enter 키 입력으로 Score, Lives, Formation, Player_Ship, Player_Bullet, Enemy_Bullet을 변경하지 않는다

### Requirement 11: HUD

**User Story:** As a 플레이어, I want 점수와 목숨을 항상 보고 싶다, so that 내 상태를 바로 알 수 있다.

#### Acceptance Criteria

1. WHILE Game이 Playing_State, Game_Over_State, Win_State 중 하나이면, THE Game SHALL Canvas 상단 영역(Canvas 높이의 위쪽 10% 이내)에 문자열 "SCORE"와 현재 Score 값을 10진수 정수로 표시한다
2. WHILE Game이 Playing_State, Game_Over_State, Win_State 중 하나이면, THE Game SHALL Canvas 상단 영역(Canvas 높이의 위쪽 10% 이내)에 문자열 "LIVES"와 현재 Lives 값을 0 이상의 10진수 정수로 표시한다
3. WHEN Score 또는 Lives 값이 바뀌면, THE Game SHALL 값이 바뀐 시점 이후 첫 번째로 그려지는 프레임(최대 1프레임, 60FPS 기준 약 16.7ms 이내)에 HUD에 바뀐 값을 표시한다
4. THE Game SHALL Canvas에 그려지는 모든 텍스트의 영문자를 대문자(A-Z)로만 표시한다
5. IF Game이 Playing_State, Game_Over_State, Win_State 중 어느 것도 아니면, THEN THE Game SHALL SCORE와 LIVES HUD를 표시하지 않는다

### Requirement 12: 개발 및 점검 방식

**User Story:** As a 프로젝트 소유자, I want 개발 과정의 제약을 명확히 하고 싶다, so that 환경 변경이나 불필요한 산출물 없이 게임을 완성할 수 있다.

#### Acceptance Criteria

1. THE Game SHALL 자동 테스트 파일(단위 테스트, 통합 테스트, 엔드투엔드 테스트 파일)과 테스트 라이브러리 의존성을 0개 포함한다
2. WHEN 구현이 끝나면, THE Kiro SHALL Script, Page, Stylesheet 파일 각각을 처음부터 끝까지 다시 읽고 Requirements 1부터 11까지의 모든 인수 조건을 하나씩 대조하여 조건별 충족 여부(충족 또는 미충족)를 사용자에게 보고한다
3. IF 코드 리뷰에서 미충족 인수 조건이 발견되면, THEN THE Kiro SHALL 해당 코드를 수정하고 수정한 파일을 다시 읽어 재대조한 뒤, 수정 내용과 재대조 결과를 사용자에게 보고한다
4. THE Kiro SHALL 프로그램 설치 명령, npm 명령, node 명령, 개발 서버 실행 명령, git 명령을 0회 실행한다
5. THE Kiro SHALL 실제 플레이 점검(게임 실행, 입력 조작, 화면 확인)을 직접 수행하지 않고, 구현 완료 보고에 점검을 사용자가 브라우저에서 수행해야 한다는 안내를 포함한다
6. THE 사용자 SHALL 실제 플레이 점검을 브라우저에서 직접 수행한다

## Out of Scope

다음 항목은 이번 범위에 포함되지 않으며 나중에 따로 추가합니다.

- 적의 급강하 공격
- 스테이지
- 최고 점수 기록
- 효과음
- 일시 정지
- 터치 조작
