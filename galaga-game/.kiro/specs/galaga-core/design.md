# Design Document

## Overview

galaga-core는 `site/index.html`, `site/style.css`, `site/game.js` 세 파일만으로 동작하는 갤러그 방식 슈팅 게임입니다. 하나의 `<canvas>`(480×640)에 모든 것을 도형으로 그리며, 이미지·소리·외부 주소·라이브러리·빌드 도구를 쓰지 않습니다.

핵심 설계 결정은 다음과 같습니다.

| 결정 | 이유 |
| --- | --- |
| `game.js`를 일반(classic) 스크립트로 로드하고 IIFE 하나로 감싼다. `type="module"`, `import`, `export`는 쓰지 않는다. | 브라우저는 `file://`로 연 페이지에서 모듈 스크립트를 보안 규칙(CORS) 때문에 막는 경우가 많습니다. 일반 스크립트는 더블클릭으로 열어도 동작합니다. (Req 1.3, 1.4, 1.8) |
| `requestAnimationFrame` 루프 하나와 델타 시간(최대 50ms로 제한)을 쓴다. | 모니터 주사율과 관계없이 속도(px/s)가 같고, 탭이 숨겨졌다 돌아와도 물체가 순간이동하지 않습니다. |
| 상태 기계 `TITLE`, `PLAYING`, `GAME_OVER`, `WIN`을 쓴다. | 요구사항이 상태별 동작(입력 무시, 정지, HUD 표시)을 구분합니다. |
| 충돌은 AABB(축 정렬 사각형) 겹침만 쓴다. | 모든 물체가 사각형 영역으로 충분히 표현되고 구현이 단순합니다. |
| 모든 경계값과 크기는 `CONFIG` 상수 객체 하나에 모은다. | 값 대조(코드 리뷰)가 쉽습니다. |
| `game.js`에서는 `/* ... */` 주석만 쓰고 `//` 주석은 쓰지 않는다. | Req 1.5가 파일 안의 `//` 시작 문자열을 0개로 요구하므로, 단순 검색으로 검사해도 통과하도록 합니다. |

연구가 필요한 외부 기술은 없습니다. 사용하는 브라우저 기능(`requestAnimationFrame`, `KeyboardEvent.code`, `KeyboardEvent.repeat`, Canvas 2D)은 표준 기능이며 [MDN Web Docs](https://developer.mozilla.org/)에 문서화되어 있습니다.

범위 밖 항목(적 급강하 공격, 스테이지, 최고 점수, 효과음, 일시 정지, 터치 조작)은 설계에 포함하지 않습니다.

## Architecture

### 파일 구성

```
site/
  index.html   canvas 요소 하나, style.css와 game.js를 상대 경로로 참조
  style.css    페이지 배경과 canvas 가로 가운데 정렬
  game.js      게임 전체 (IIFE 하나, 일반 스크립트)
```

`index.html` 골격은 다음과 같습니다. 주소는 모두 `./`로 시작하는 상대 경로입니다.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>GALAGA KIRO</title>
  <link rel="stylesheet" href="./style.css">
</head>
<body>
  <canvas id="game" width="480" height="640"></canvas>
  <script src="./game.js"></script>
</body>
</html>
```

`style.css`는 `body { margin: 0; background: #111; }`와 `canvas { display: block; margin: 0 auto; background: #000; }`만 포함합니다. `margin: 0 auto`로 창이 480px 이상일 때 좌우 여백 차이가 1px 이하가 됩니다. (Req 2.1, 2.2)

### 상태 기계

```mermaid
stateDiagram-v2
    [*] --> TITLE
    TITLE --> PLAYING: Enter
    PLAYING --> GAME_OVER: lives == 0
    PLAYING --> WIN: aliveEnemies == 0 and lives >= 1
    GAME_OVER --> PLAYING: Enter (reset)
    WIN --> PLAYING: Enter (reset)
```

| 상태 | update에서 하는 일 | draw에서 그리는 것 |
| --- | --- | --- |
| `TITLE` | 별 이동, Enter 확인 | 별, GALAGA KIRO, PRESS ENTER TO START |
| `PLAYING` | 별, 플레이어, 편대, 발사, 총알, 충돌, 타이머, 전환 판정 | 별, 적, 총알, 우주선, HUD |
| `GAME_OVER` | 별 이동, Enter 확인 | 별, 정지된 적과 총알, HUD(최종 점수), GAME OVER (우주선은 그리지 않음) |
| `WIN` | 별 이동, Enter 확인 | 별, 정지된 총알, 우주선, HUD(최종 점수), YOU WIN |

별은 모든 상태에서 계속 움직입니다. 그 밖의 물체는 `GAME_OVER`와 `WIN`에서 움직이지 않고 충돌 판정도 하지 않습니다. (Req 3.2, 10.4)

### 메인 루프

```mermaid
flowchart TD
    A[requestAnimationFrame ts] --> B[dt = min of ts - last / 1000 and 0.05, 0 이상]
    B --> C[update dt]
    C --> D[draw]
    D --> A
```

- 첫 프레임은 `last`가 없으므로 `dt = 0`으로 처리합니다.
- `dt`가 음수이거나 `NaN`이면 0으로 바꿉니다.
- 시간 누적값(발사 타이머, 무적 타이머)은 같은 제한된 `dt`로 더하므로, 탭이 숨겨진 동안에는 게임 시간이 사실상 멈춥니다.

### update 순서 (PLAYING)

한 프레임에서 아래 순서를 정확히 지킵니다. 순서가 곧 동시 발생 규칙(tie-break)의 근거입니다.

1. `input`의 Enter 플래그를 소비해 비웁니다. `PLAYING`에서는 아무 일도 하지 않습니다. (Req 3.6, 10.8)
2. 별을 이동합니다.
3. 우주선을 좌우로 이동하고 경계에 맞춥니다.
4. 스페이스가 눌려 있고 Player_Bullet이 2발 미만이면 한 발 생성합니다.
5. 편대를 이동하고 가장자리 반전을 처리합니다.
6. 적 발사 타이머를 더하고, 시간이 되면 Enemy_Bullet을 생성합니다.
7. 모든 Player_Bullet(위로)과 Enemy_Bullet(아래로)을 이동합니다.
8. 화면 밖으로 완전히 나간 총알을 제거합니다.
9. 무적 타이머를 갱신합니다. (이 프레임의 피격 판정보다 먼저 만료를 반영합니다.)
10. Player_Bullet과 Enemy 충돌을 처리하고 Score를 올립니다.
11. Enemy_Bullet과 Player_Ship 충돌을 처리합니다.
12. 전환 판정: `lives === 0`이면 `GAME_OVER`, 아니면 살아 있는 Enemy가 0마리이면 `WIN`.

### draw 순서

1. canvas 전체를 검은색(`#000`)으로 채웁니다.
2. 별
3. (`TITLE`이면 제목 문구를 그리고 끝냅니다.)
4. 적
5. Player_Bullet, Enemy_Bullet
6. 우주선 (`GAME_OVER`가 아니고, 무적 깜박임의 보이는 구간일 때만)
7. HUD
8. 중앙 문구 (`GAME OVER` 또는 `YOU WIN`)

## Components and Interfaces

`game.js`는 아래 함수들을 하나의 IIFE 안에 둡니다. 전역 변수는 만들지 않습니다.

| 이름 | 역할 | 관련 Req |
| --- | --- | --- |
| `CONFIG` | 모든 상수 | 전체 |
| `state` | 현재 상태 문자열과 게임 데이터(아래 Data Models) | 전체 |
| `input` | 키 상태 객체와 Enter 플래그 | 3, 4, 5, 10 |
| `initInput()` | `keydown`, `keyup`, `blur` 리스너 등록 | 3, 4, 5 |
| `initStars()` | 별 생성 | 2 |
| `resetGame()` | Score 0, Lives 3, 새 편대, 새 우주선, 총알 비우기, 타이머 초기화, `PLAYING` 전환 | 3.4, 4.1, 6.1, 10.6, 10.7 |
| `update(dt)` | 상태별 갱신 (`updateStars`, `updatePlayer`, `updateFormation`, `updateEnemyFire`, `updateBullets`, `handleCollisions`, `checkTransitions`) | 전체 |
| `draw()` | 상태별 그리기 (`drawStars`, `drawEnemies`, `drawBullets`, `drawShip`, `drawHud`, `drawCenterText`) | 2.6, 11 |
| `overlaps(a, b)` | AABB 겹침 판정 | 8, 9 |
| `frame(ts)` | `requestAnimationFrame` 콜백. `dt` 계산 후 `update`와 `draw` 호출 | 전체 |

### 키 입력 처리

- 리스너는 `window`에 `keydown`, `keyup`, `blur`를 등록합니다.
- 키 구분은 `event.code`를 씁니다: `ArrowLeft`, `ArrowRight`, `Space`, `Enter`.
- `ArrowLeft`, `ArrowRight`, `Space`는 `keydown`과 `keyup` 모두에서 `event.preventDefault()`를 호출해 페이지 스크롤을 막습니다.
- `input.left`, `input.right`, `input.space`는 `keydown`에서 `true`, `keyup`에서 `false`가 됩니다. 키 반복(`event.repeat`) 이벤트는 값이 이미 `true`라 영향이 없습니다.
- `Enter`는 `keydown`이고 `event.repeat === false`일 때만 `input.enterPressed = true`로 만듭니다. 누르고 있어서 생기는 반복 이벤트는 무시합니다.
- `update`의 맨 앞에서 `enterPressed`를 읽고 즉시 `false`로 되돌립니다(상태와 관계없이 매 프레임). 따라서 `PLAYING` 중에 눌린 Enter가 나중에 `GAME_OVER`에서 재시작으로 잘못 쓰이지 않습니다.
- `blur` 이벤트에서는 `left`, `right`, `space`를 모두 `false`로 되돌려 키가 눌린 채 남는 일을 막습니다.
- `TITLE`에서 Enter 이외의 키는 상태에 영향이 없습니다. (Req 3.5)

### 충돌 판정

```js
/* 겹친 폭과 높이가 모두 MIN_OVERLAP(1px) 이상이면 충돌 */
function overlaps(a, b) {
  var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  var oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox >= CONFIG.MIN_OVERLAP && oy >= CONFIG.MIN_OVERLAP;
}
```

Player_Bullet 이동량의 최대값은 `480 × 0.05 = 24px`이고 총알 높이(12)와 적 높이(20)의 합이 32px이므로, `dt` 제한 안에서는 총알이 적을 통과해 버리지 않습니다. Enemy_Bullet은 이동량이 `200 × 0.05 = 10px`이고 총알 높이와 우주선 높이의 합이 36px이므로 마찬가지입니다.

### 핵심 알고리즘

**우주선 이동 (Req 4.2~4.7)**

```
dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)   /* 둘 다 눌리면 0 */
ship.x += dir * SHIP_SPEED * dt
ship.x = clamp(ship.x, 0, CANVAS_W - ship.w)          /* 왼쪽 0, 오른쪽 480에 맞춤 */
```

`ship.y`는 `resetGame()`과 재등장 때만 설정하고 이동 중에는 바꾸지 않습니다.

**편대 이동 (Req 6.2~6.7)**

편대는 `formation = { offsetX, dir }` 하나로 움직입니다. 각 Enemy는 고정된 `homeX`, `y`를 가지며 화면 위치는 `x = homeX + offsetX`입니다.

```
if aliveCount == 0: return                       /* 6.7 */
formation.offsetX += formation.dir * FORMATION_SPEED * dt
minLeft  = min(alive.homeX) + offsetX            /* 살아 있는 적만 기준: 6.6 */
maxRight = max(alive.homeX + ENEMY_W) + offsetX
if minLeft  <= 0:   offsetX -= minLeft;            dir = +1   /* 6.3 */
if maxRight >= 480: offsetX -= (maxRight - 480);   dir = -1
enemy.x = enemy.homeX + offsetX  (살아 있는 적 모두)
```

방향 전환과 되돌림은 같은 프레임 안에서 끝나므로 어떤 프레임에서도 살아 있는 Enemy는 0~480 안에 있습니다. (Req 6.5) 세로 위치 `y`는 바뀌지 않습니다. (Req 6.4)

**적 발사 (Req 7)**

```
state.fireTimerMs += dt * 1000
if aliveCount > 0 and state.fireTimerMs >= state.nextFireMs:
    state.fireTimerMs -= state.nextFireMs
    state.nextFireMs = random in [1000, 2000]
    shooter = alive[floor(random * aliveCount)]     /* 균등 선택, 죽은 적 제외 */
    enemyBullets.push(bullet at shooter 아래 가운데)
```

`resetGame()`에서 `fireTimerMs = 0`, `nextFireMs = random in [1000, 2000]`로 시작하므로 `PLAYING` 진입 시점이 기준이 됩니다. 한 프레임에는 최대 한 발만 생성합니다.

**플레이어 총알 생성 (Req 5.1~5.3, 5.5)**

```
if input.space and playerBullets.length < MAX_PLAYER_BULLETS:
    playerBullets.push({ x: ship.x + ship.w/2 - BULLET_W/2, y: ship.y - BULLET_H, ... })
```

한 프레임에 최대 한 발만 만들고 별도 쿨다운은 두지 않습니다(요구사항에 없음). 그래서 2발 중 하나가 사라진 다음 프레임에 바로 새 총알이 나갑니다. (Req 5.2)

**플레이어 총알과 적 충돌 (Req 8)**

```
for each bullet b in playerBullets (목록 순서):
    target = 목록에서 가장 앞에 있는 살아 있는 enemy e where overlaps(b, e)
    if target:
        target.alive = false
        b.dead = true
        score += 100
remove all b with b.dead
```

이 구조로 세 가지 동시 발생 규칙이 자연스럽게 지켜집니다.

- 한 총알이 여러 적과 겹치면 목록에서 가장 앞의 한 마리만 맞습니다. (Req 8.3)
- 서로 다른 총알이 서로 다른 적을 맞히면 각각 100점씩 오릅니다. (Req 8.4)
- 두 총알이 같은 적과 겹치면 먼저 처리되는(목록 앞) 총알이 적을 죽이고 사라집니다. 이미 죽은 적은 후보에서 빠지므로 두 번째 총알은 그 적을 맞히지 못하고(다른 적과 겹치지 않으면) 계속 날아갑니다. (Req 8.5)

**적 총알과 우주선 충돌 (Req 9)**

```
if ship.invulnerable: return                      /* 9.5: 총알도 제거하지 않음 */
for each bullet b in enemyBullets (목록 순서):
    if overlaps(b, ship):
        remove b
        lives -= 1
        if lives > 0: respawn ship at start position; invulnMs = 2000   /* 9.2, 9.3 */
        break                                      /* 한 프레임에 한 번만 맞음 */
```

`lives`가 0이 되면 재등장과 무적을 시작하지 않습니다. (Req 9.8) 첫 피격 직후 무적이 시작되므로 같은 프레임의 다른 Enemy_Bullet은 제거되지 않고 남습니다.

**무적과 깜박임 (Req 9.3~9.7)**

```
if invulnMs > 0: invulnMs = max(0, invulnMs - dt * 1000)
ship.invulnerable = invulnMs > 0
visible = !ship.invulnerable or (floor((INVULN_MS - invulnMs) / 100) % 2 == 0)
```

재등장 직후에는 보이는 구간(0~100ms)으로 시작해 100ms 보임, 100ms 숨김을 반복합니다. 이동과 발사 규칙은 무적 여부와 무관하게 같은 코드가 처리합니다. (Req 9.7)

**전환 판정 (Req 10.1~10.3)**

```
if lives == 0:            state = GAME_OVER   /* 우선순위 1 */
else if aliveCount == 0:  state = WIN
on 전환: invulnMs = 0                         /* 정지 후 우주선이 숨은 채 굳는 것을 방지 */
```

같은 프레임에 두 조건이 모두 참이면 `GAME_OVER`가 이깁니다. (Req 10.3) 전환은 충돌 처리 직후 같은 프레임에서 이루어지고, 같은 프레임의 `draw()`가 새 상태로 그립니다.

## Data Models

### CONFIG 상수 표

| 상수 | 값 | 출처 / 설명 |
| --- | --- | --- |
| `CANVAS_W`, `CANVAS_H` | 480, 640 | Req 2.1 |
| `DT_MAX` | 0.05 (초) | 델타 시간 제한 (설계 선택) |
| `MIN_OVERLAP` | 1 (px) | Req 8.1 |
| `SHIP_W`, `SHIP_H` | 32, 24 | 설계 선택 |
| `SHIP_SPEED` | 240 (px/s) | Req 4.2, 4.3 |
| `SHIP_BOTTOM_MARGIN` | 20 (px) | Req 4.1 |
| `SHIP_START_X` | 224 (왼쪽 가장자리, 가로 중심 240) | Req 4.1 (`240 - SHIP_W/2`) |
| `SHIP_START_Y` | 596 (위쪽 가장자리) | Req 4.1 (`640 - 20 - 24`) |
| `INITIAL_LIVES` | 3 | Req 3.4 |
| `SCORE_PER_HIT` | 100 | Req 8.2 |
| `ENEMY_W`, `ENEMY_H` | 28, 20 | 설계 선택 |
| `FORM_COLS`, `FORM_ROWS` | 8, 4 | Req 6.1 |
| `FORM_PITCH_X`, `FORM_PITCH_Y` | 48, 32 | 설계 선택 (간격 가로 20, 세로 12) |
| `FORM_TOP` | 80 (첫 줄 y) | 설계 선택. HUD 영역(위쪽 10% = 64px) 아래 |
| `FORM_WIDTH` | 364 (`7×48 + 28`) | 계산값 |
| `FORM_START_OFFSET_X` | 58 (`(480 - 364) / 2`) | 가운데 배치 |
| `FORMATION_SPEED` | 60 (px/s) | Req 6.2 |
| `PLAYER_BULLET_W`, `PLAYER_BULLET_H` | 4, 12 | 설계 선택 |
| `PLAYER_BULLET_SPEED` | 480 (px/s, 위로) | 설계 선택 |
| `MAX_PLAYER_BULLETS` | 2 | Req 5.1 |
| `ENEMY_BULLET_W`, `ENEMY_BULLET_H` | 4, 12 | 설계 선택 |
| `ENEMY_BULLET_SPEED` | 200 (px/s, 아래로) | 설계 선택 |
| `ENEMY_FIRE_MIN_MS`, `ENEMY_FIRE_MAX_MS` | 1000, 2000 | Req 7.1 |
| `INVULN_MS` | 2000 | Req 9.3 |
| `BLINK_MS` | 100 | Req 9.4 |
| `STAR_COUNT` | 40 (범위 20~50 안) | Req 2.3 |
| `STAR_SPEED_MIN`, `STAR_SPEED_MAX` | 20, 80 (px/s) | Req 2.5 |
| `STAR_SIZE_MIN`, `STAR_SIZE_MAX` | 1, 2 (px) | 설계 선택 |

### 배치 검증

- 편대 가로 범위: 열 `c`의 왼쪽 `homeX = c × 48`, 가장 오른쪽 끝은 `7 × 48 + 28 = 364`. 시작 `offsetX = 58`이면 화면 위치는 58 ~ 422로 0~480 안에 있습니다.
- 이동 여유: `offsetX`는 0(왼쪽 닿음)에서 116(`480 - 364`, 오른쪽 닿음)까지 움직입니다. 한쪽 끝에서 반대쪽 끝까지 116px이며 속도 60px/s로 약 1.93초가 걸립니다. 적이 줄어 편대 폭이 좁아지면 이동 범위는 더 넓어집니다.
- 세로: 줄 y는 80, 112, 144, 176이고 가장 아래 줄의 아래 끝은 196입니다. 우주선 위쪽 끝은 596이라 400px 간격이 있습니다. HUD 글자는 y 0~64 안에 그려 편대와 겹치지 않습니다.

### 엔티티

모든 물체는 왼쪽 위 기준 사각형 `{ x, y, w, h }`을 가집니다. 이 사각형이 충돌 영역이자 그리기 영역입니다.

```js
state = {
  mode: 'TITLE',            /* 'TITLE' | 'PLAYING' | 'GAME_OVER' | 'WIN' */
  score: 0,
  lives: 3,
  ship: { x, y, w, h, invulnMs },       /* invulnMs > 0 이면 Invulnerable_State */
  formation: { offsetX, dir },          /* dir: +1 오른쪽, -1 왼쪽 */
  enemies: [ { homeX, x, y, w, h, row, alive } ],   /* 32개, 생성 순서 = 목록 순서(위 줄, 왼쪽부터) */
  playerBullets: [ { x, y, w, h } ],
  enemyBullets:  [ { x, y, w, h } ],
  stars: [ { x, y, speed, size } ],
  fireTimerMs: 0,
  nextFireMs: 1500
}
```

- `enemies`는 죽어도 배열에서 지우지 않고 `alive = false`로 표시합니다. 목록 순서가 변하지 않아 Req 8.3의 "목록에서 가장 앞" 규칙이 항상 같은 결과를 냅니다.
- 별은 `initStars()`에서 한 번 만들고 상태가 바뀌어도 다시 만들지 않습니다. 그래서 상태가 바뀌어도 별이 끊기지 않습니다.
- 별 위치: `y > 640`이 되면 `y = -size`, `x = random in [0, 480]`로 되돌립니다. (Req 2.4)
- Player_Bullet 제거 조건은 `y + h < 0`(완전히 위로 벗어남), Enemy_Bullet 제거 조건은 `y > 640`입니다. (Req 5.4, 7.3)

### 화면 표시

모든 문구는 영문 대문자 상수 문자열이며 소문자 변환은 없습니다. (Req 11.4)

| 항목 | 내용 | 위치와 글꼴 |
| --- | --- | --- |
| 제목 | `GALAGA KIRO` | 가운데 정렬, (240, 280), `bold 40px` 시스템 고정폭 글꼴 |
| 시작 안내 | `PRESS ENTER TO START` | 가운데 정렬, (240, 340), `20px` |
| HUD 왼쪽 | `SCORE ` + 점수(10진 정수) | 왼쪽 정렬, (16, 32), `20px` |
| HUD 오른쪽 | `LIVES ` + 목숨(0 이상 정수) | 오른쪽 정렬, (464, 32), `20px` |
| 종료 문구 | `GAME OVER` 또는 `YOU WIN` | 가운데 정렬, (240, 320), `bold 40px` |

글꼴은 `'Courier New', monospace` 같은 시스템 글꼴 이름만 쓰고 웹 글꼴 주소는 쓰지 않습니다. `ctx.textAlign`과 `ctx.textBaseline = 'middle'`로 가운데 정렬합니다.

### 도형 그리기 (Req 2.6)

| 물체 | 도형 |
| --- | --- |
| 우주선 (32×24) | 위로 향한 삼각형 한 개(`#4fc3f7`)와 아래쪽 직사각형 날개(`#0288d1`) |
| 적 (28×20) | 줄마다 색이 다른 직사각형 몸체와 작은 흰색 사각형 눈 두 개 |
| Player_Bullet (4×12) | 노란색(`#ffeb3b`) 직사각형 |
| Enemy_Bullet (4×12) | 빨간색(`#ff5252`) 직사각형 |
| 별 | 흰색(`#fff`) 정사각형(1~2px) |

`drawImage`, `Image`, `Audio`는 코드에 나타나지 않습니다.

## Correctness Properties

이 프로젝트에는 자동 테스트와 테스트 라이브러리를 두지 않습니다. (Req 12.1) 따라서 아래 항목은 실행 가능한 테스트가 아니라, Kiro가 코드를 처음부터 끝까지 다시 읽으며 확인하고 사용자가 브라우저에서 눈으로 확인하는 **리뷰 체크리스트 불변식(invariant)** 입니다.

*A property is a characteristic or behavior that should hold true across all valid executions of a system. 여기서는 이 불변식을 코드 리뷰와 수동 플레이로 확인합니다.*

### Property 1: Script is a classic, self-contained file

**For any** 제출된 파일 세 개, `game.js`에는 `import`, `export`, `import(`가 없고, 세 파일 어디에도 `//`로 시작하는 문자열과 `http:`, `https:`가 없으며 참조 경로는 모두 `./`로 시작합니다. `site` 폴더에는 세 파일만 있습니다.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.6**

### Property 2: Canvas size and uppercase text

**For any** 프레임, canvas는 480×640이고 `fillText`로 그려지는 모든 문자열은 영문 대문자(A-Z), 숫자, 공백으로만 이루어집니다.

**Validates: Requirements 2.1, 11.4**

### Property 3: Stars stay in range

**For any** 프레임, 별은 20~50개이고 각 별의 속도는 20~80px/s이며, `y > 640`이 된 별은 같은 프레임에 `y <= 0`, `0 <= x <= 480` 위치로 되돌아갑니다. 별은 `TITLE`, `PLAYING`, `GAME_OVER`, `WIN` 모든 상태에서 갱신됩니다.

**Validates: Requirements 2.3, 2.4, 2.5, 3.2**

### Property 4: Input handling

**For any** 키 입력 순서, 화살표 키와 스페이스 키는 `preventDefault`를 거치고, Enter는 `event.repeat`이 `false`인 `keydown`만 인정됩니다. `TITLE`에서 Enter 이외의 키는 상태를 바꾸지 않고, `PLAYING`에서 Enter는 어떤 값도 바꾸지 않습니다.

**Validates: Requirements 3.3, 3.5, 3.6, 10.8**

### Property 5: Ship stays in bounds

**For any** 프레임에서 `PLAYING`이면 `0 <= ship.x` 이고 `ship.x + ship.w <= 480`이며, `ship.y`는 시작 값(596)과 같습니다. 왼쪽과 오른쪽이 동시에 눌려 있으면 `ship.x`는 바뀌지 않고, `PLAYING`이 아니면 `ship.x`는 바뀌지 않습니다.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8**

### Property 6: Player bullet cap

**For any** 프레임, `playerBullets.length`는 0 이상 2 이하이고 `PLAYING`이 아닐 때는 늘어나지 않습니다. 2발이 있으면 새 총알을 만들지 않으며, 한 발이 사라지면 스페이스가 눌려 있는 한 다음 프레임에 새 총알이 생깁니다.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**

### Property 7: Formation stays inside the canvas

**For any** 프레임에서 `PLAYING`이면 살아 있는 모든 Enemy는 `0 <= x`, `x + w <= 480`이고, `y`는 시작 값에서 변하지 않으며, 이동 속도는 60px/s이고, 살아 있는 Enemy 중 가장 바깥쪽 Enemy가 가장자리에 닿으면 같은 프레임에 방향이 반전됩니다. 살아 있는 Enemy가 0마리이면 편대는 움직이지 않습니다.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7**

### Property 8: Enemy fire rules

**For any** `PLAYING` 구간, Enemy_Bullet은 직전 발사(또는 진입)로부터 1000~2000ms 간격으로 한 발씩 생기고, 발사하는 Enemy는 살아 있는 Enemy 중에서만 선택됩니다. 살아 있는 Enemy가 없거나 `PLAYING`이 아니면 새 Enemy_Bullet은 생기지 않습니다. 총알은 아래로만 움직이고 완전히 벗어난 프레임에 제거됩니다.

**Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6**

### Property 9: Hit and score

**For any** 프레임, 점수 증가량은 그 프레임에 실제로 제거된 Enemy 수 × 100과 같습니다. 한 Player_Bullet은 Enemy를 최대 한 마리(목록에서 가장 앞)만 제거하고, 한 Enemy는 최대 한 발의 Player_Bullet에만 제거됩니다. 맞힌 Player_Bullet과 Enemy는 같은 프레임에 사라집니다.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

### Property 10: Lives and invulnerability

**For any** 프레임, `lives`는 한 프레임에 최대 1만 줄어듭니다. `lives`가 줄었고 0보다 크면 우주선이 시작 위치로 돌아가고 2000ms 동안 무적이며 100ms 주기로 깜박입니다. 무적 중에는 `lives`가 변하지 않고 Enemy_Bullet도 제거되지 않습니다. 이동과 발사 규칙은 무적 여부와 같습니다. `lives`가 0이 되면 재등장과 무적은 시작되지 않습니다.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8**

### Property 11: End-state priority and freeze

**For any** 프레임, `lives == 0`이면 `GAME_OVER`이고(살아 있는 Enemy 수와 관계없이), `lives >= 1`이고 살아 있는 Enemy가 0마리이면 `WIN`입니다. `GAME_OVER`와 `WIN`에서는 Enemy, 총알, Score, Lives가 바뀌지 않고, 중앙 문구는 둘 중 하나만 표시됩니다.

**Validates: Requirements 10.1, 10.2, 10.3, 10.4**

### Property 12: Restart resets everything

**For any** 종료 상태에서 Enter를 누르면 `score == 0`, `lives == 3`, 새 편대 32마리, 초기 위치의 우주선, 빈 총알 목록 두 개, 무적 해제 상태로 `PLAYING`이 시작되고 종료 문구는 사라집니다.

**Validates: Requirements 3.3, 3.4, 10.6, 10.7**

### Property 13: HUD visibility

**For any** 프레임, `PLAYING`, `GAME_OVER`, `WIN`에서는 y 0~64 안에 `SCORE`와 현재 점수, `LIVES`와 현재 목숨(0 이상)이 그 프레임의 값으로 그려지고, `TITLE`에서는 HUD가 그려지지 않습니다.

**Validates: Requirements 10.5, 11.1, 11.2, 11.3, 11.5**

## Error Handling

| 상황 | 처리 |
| --- | --- |
| `getElementById('game')`가 `null` 또는 `getContext('2d')`가 `null` | 루프를 시작하지 않고 조용히 종료합니다. 예외로 페이지가 깨지지 않게 합니다. |
| `dt`가 음수, `NaN`, 0.05 초과 | 0 이상 0.05 이하로 제한합니다. 탭 전환 후 복귀 때 물체가 튀지 않습니다. |
| 창이 포커스를 잃어 `keyup`을 놓침 | `blur`에서 방향/스페이스 키 상태를 모두 해제합니다. |
| 키 반복 이벤트 | Enter는 `event.repeat`을 확인해 무시합니다. 다른 키는 상태값 대입이라 반복해도 같은 결과입니다. |
| 살아 있는 Enemy가 0마리일 때 `min`/`max` 계산 | `aliveCount == 0`이면 편대 이동과 발사 함수가 먼저 반환합니다. 빈 배열 연산을 피합니다. |
| 한 프레임에 Enemy_Bullet 여러 발이 동시에 우주선과 겹침 | 첫 피격에서 처리를 멈춥니다. 목숨은 한 번만 줄어듭니다. |
| 오래 실행 | 총알 배열은 화면 밖 제거와 충돌 제거로 항상 유한하고, 별은 재사용되며, 새 객체 누적 경로가 없습니다. |

## Verification

자동 테스트는 만들지 않습니다. 확인은 두 단계로 나뉘며 책임자가 다릅니다. (Req 12)

### 1단계: Kiro의 코드 리뷰 교차 점검 (Req 12.2, 12.3)

구현이 끝나면 Kiro는 다음 순서로 점검하고 결과를 사용자에게 보고합니다.

1. `site/index.html`, `site/style.css`, `site/game.js`를 각각 처음부터 끝까지 다시 읽습니다.
2. Requirements 1부터 11까지의 인수 조건을 하나씩 대조하고, 조건 번호별로 **충족** 또는 **미충족**을 표로 보고합니다. 위 Correctness Properties의 각 불변식도 같은 방식으로 확인합니다.
3. 미충족이 있으면 코드를 고치고, 고친 파일을 다시 읽어 재대조한 뒤 수정 내용과 재대조 결과를 보고합니다.
4. 이 과정에서 설치 명령, npm, node, 개발 서버, git 명령은 실행하지 않습니다. (Req 12.4) 문자열 검색은 파일 검색 도구로만 합니다.

Kiro는 게임을 직접 실행하거나 입력을 조작하거나 화면을 확인하지 않습니다. (Req 12.5)

### 2단계: 사용자의 브라우저 수동 플레이 점검 (Req 12.5, 12.6)

구현 완료 보고에는 아래 점검을 사용자가 직접 해야 한다는 안내를 포함합니다. `site/index.html`을 더블클릭해 브라우저에서 엽니다.

| 번호 | 점검 | 관련 Req |
| --- | --- | --- |
| M1 | 더블클릭으로 연 직후 별이 흐르고 GALAGA KIRO, PRESS ENTER TO START가 보인다. 다른 키는 무시된다. | 1.8, 2, 3.1, 3.2, 3.5 |
| M2 | Enter로 시작하면 SCORE 0, LIVES 3이 보이고 적 32마리가 좌우로 움직이며 세로 위치는 그대로다. 편대가 화면 밖으로 나가지 않는다. | 3.3, 3.4, 6 |
| M3 | 좌우 화살표로 우주선이 움직이고, 양쪽 끝에서 멈추며, 동시에 누르면 멈춘다. 화살표와 스페이스로 페이지가 스크롤되지 않는다. | 4 |
| M4 | 스페이스를 누르고 있으면 총알이 화면에 2발까지만 있고, 사라지면 바로 다시 나간다. | 5 |
| M5 | 적을 맞히면 적과 총알이 사라지고 SCORE가 100씩 오른다. 가장자리 열을 모두 없앤 뒤에는 남은 적 기준으로 방향이 바뀐다. | 6.6, 8 |
| M6 | 적 총알이 1~2초 간격으로 내려온다. 맞으면 LIVES가 1 줄고 우주선이 가운데로 돌아와 약 2초 동안 깜박이며, 그동안 맞아도 LIVES가 줄지 않는다. | 7, 9 |
| M7 | LIVES가 0이 되면 GAME OVER가 가운데에 표시되고 모든 것이 멈추며(별만 흐른다) 최종 SCORE가 남는다. Enter로 재시작하면 SCORE 0, LIVES 3, 새 편대로 시작한다. | 10.1, 10.4~10.7 |
| M8 | 적 32마리를 모두 없애면 YOU WIN이 표시된다. Enter로 재시작된다. | 10.2, 10.6 |
| M9 | 게임 중 Enter를 눌러도 아무 변화가 없다. | 3.6, 10.8 |
| M10 | 브라우저 창을 480px보다 넓게 하면 canvas가 가로 가운데에 있다. 화면의 영문 문구는 모두 대문자다. | 2.2, 11.4 |

## Requirements Traceability

| Requirement | 설계 요소 |
| --- | --- |
| 1 파일 구성과 연결 | Architecture(파일 구성, `index.html` 골격, `//` 주석 금지), Property 1 |
| 2 화면과 배경 | `style.css`, `initStars`/`updateStars`, 별 상수, 도형 그리기, Property 2, 3 |
| 3 시작 화면 | 상태 기계(`TITLE`), 키 입력 처리(Enter 플래그), `resetGame`, 화면 표시, Property 3, 4, 12 |
| 4 플레이어 이동 | `SHIP_*` 상수, 우주선 이동 알고리즘, Property 5 |
| 5 플레이어 발사 | `MAX_PLAYER_BULLETS`, 플레이어 총알 생성, 제거 조건, Property 6 |
| 6 적 편대 | `FORM_*` 상수, 배치 검증, 편대 이동 알고리즘, Property 7 |
| 7 적의 공격 | `ENEMY_FIRE_*`, 적 발사 알고리즘, 제거 조건, Property 8 |
| 8 적 명중과 점수 | `overlaps`, 플레이어 총알과 적 충돌 알고리즘, `SCORE_PER_HIT`, Property 9 |
| 9 목숨과 재등장 | 적 총알과 우주선 충돌, 무적과 깜박임, `INVULN_MS`, `BLINK_MS`, Property 10 |
| 10 게임 종료와 다시 시작 | 전환 판정(GAME_OVER 우선), 상태별 update/draw 표, `resetGame`, Property 11, 12 |
| 11 HUD | 화면 표시 표, `drawHud`, Property 2, 13 |
| 12 개발 및 점검 방식 | Correctness Properties 머리말, Verification, 수동 점검 표 M1~M10 |

## Design Decisions and Assumptions

- 요구사항에 값이 없는 크기와 속도(우주선 32×24, 적 28×20, 총알 4×12, Player_Bullet 480px/s, Enemy_Bullet 200px/s, 별 크기, 델타 시간 상한 0.05초)는 이 문서에서 정했습니다. 구현 중 값을 바꿀 때는 `CONFIG` 한 곳만 고치고 배치 검증을 다시 확인합니다.
- 충돌은 가로와 세로 겹침이 각각 1px 이상일 때만 성립합니다(Req 8.1). 같은 함수를 우주선 충돌에도 씁니다.
- `GAME_OVER`에서는 우주선을 그리지 않습니다(파괴된 것으로 표현). `WIN`에서는 그립니다. 요구사항이 정하지 않은 표현이며 동작에는 영향이 없습니다.
- `GAME_OVER`와 `WIN` 화면에는 재시작 안내 문구를 추가하지 않습니다. 요구사항에 없는 문구이기 때문입니다. 필요하면 요구사항 단계로 돌아가 추가할 수 있습니다.
- 플레이어 총알은 쿨다운 없이 "2발 미만이면 생성"만 따릅니다. 스페이스를 누르고 있으면 연속된 프레임에 두 발이 거의 붙어 나갈 수 있습니다. 간격이 필요하면 요구사항 단계에서 정해야 합니다.
