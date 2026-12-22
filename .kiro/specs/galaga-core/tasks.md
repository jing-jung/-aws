# Implementation Plan

이 계획은 코드 작성과 코드 리뷰 점검만 포함합니다. 자동 테스트, 테스트 라이브러리, 설치/npm/node/개발 서버/git 명령은 사용하지 않습니다. 수정 대상 파일은 site/index.html, site/style.css, site/game.js 세 개뿐입니다. game.js는 일반(classic) 스크립트이며 IIFE 하나로 감싸고, 주석은 블록 주석만 사용하며, 세 파일 어디에도 슬래시 두 개가 연속된 문자열을 쓰지 않습니다. import, export, 동적 import 호출도 쓰지 않습니다.

- [x] 1. index.html과 style.css 작성
  - [x] 1.1 site/index.html 작성
    - 설계 문서의 골격대로 DOCTYPE, meta charset, title(GALAGA KIRO), canvas(id="game", width 480, height 640) 하나를 만든다
    - style.css는 "./style.css", game.js는 "./game.js" 상대 경로로만 참조하고, type 속성이 없는 script 요소 하나로 불러온다
    - 외부 주소(http:, https:, 슬래시 두 개로 시작하는 주소)와 절대 경로를 쓰지 않는다
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7, 2.1_
  - [x] 1.2 site/style.css 작성
    - body는 margin 0과 어두운 배경, canvas는 display block, margin 0 auto, 검은 배경(#000)으로 가로 가운데에 배치한다
    - 웹 글꼴과 외부 이미지 주소를 쓰지 않는다
    - _Requirements: 1.5, 1.7, 2.1, 2.2_

- [x] 2. game.js 뼈대: IIFE, CONFIG, 루프, 입력, 별, TITLE 화면
  - [x] 2.1 IIFE와 CONFIG 상수 객체 작성
    - 파일 전체를 IIFE 하나로 감싸고 전역 변수를 만들지 않는다. 주석은 블록 주석만 쓴다
    - 설계 문서의 CONFIG 상수 표 값을 모두 CONFIG에 담는다(캔버스 크기, DT_MAX, MIN_OVERLAP, 우주선, 적, 편대, 총알, 발사 간격, 무적, 별 상수 등)
    - canvas와 2D 컨텍스트를 가져오고, 둘 중 하나가 null이면 루프를 시작하지 않고 조용히 종료한다
    - _Requirements: 1.3, 1.4, 1.5, 2.1_
  - [x] 2.2 상태 객체와 requestAnimationFrame 루프 작성
    - state 객체(mode, score, lives, ship, formation, enemies, 총알 배열 둘, stars, 발사 타이머)를 정의하고 mode는 'TITLE'로 시작한다
    - frame(ts)에서 dt = (ts - last) / 1000을 계산하되 첫 프레임은 0, 음수나 NaN은 0, 최대값은 DT_MAX(0.05)로 제한한 뒤 update(dt)와 draw()를 호출한다
    - _Requirements: 1.8, 3.1_
  - [x] 2.3 입력 처리 initInput 작성
    - window에 keydown, keyup, blur 리스너를 등록하고 event.code(ArrowLeft, ArrowRight, Space, Enter)로 구분한다
    - 방향키와 스페이스는 keydown과 keyup 모두에서 preventDefault를 호출하고, input.left, input.right, input.space를 true/false로 갱신한다
    - Enter는 keydown이면서 event.repeat가 false일 때만 input.enterPressed를 true로 만든다
    - blur에서는 left, right, space를 모두 false로 되돌린다
    - update 맨 앞에서 enterPressed를 읽고 즉시 false로 비우는 구조를 만든다
    - _Requirements: 3.3, 3.5, 3.6, 4.8, 10.8_
  - [x] 2.4 별 배경 initStars, updateStars, drawStars 작성
    - STAR_COUNT(40)개의 별을 한 번만 만들고, 속도(20~80px/s)와 크기(1~2px)를 무작위로 정한다
    - 별은 TITLE, PLAYING, GAME_OVER, WIN 모든 상태에서 매 프레임 아래로 이동시키고, y가 640을 넘으면 y를 별 크기의 음수값으로, x를 0~480 무작위로 되돌린다
    - 별은 흰색 정사각형으로 그린다
    - _Requirements: 2.3, 2.4, 2.5, 2.6, 3.2_
  - [x] 2.5 TITLE 상태의 update와 draw 작성
    - draw는 canvas를 #000으로 채우고 별을 그린 뒤, GALAGA KIRO(가운데, 240/280, bold 40px)와 PRESS ENTER TO START(가운데, 240/340, 20px)를 대문자로 그린다. 글꼴은 시스템 고정폭 글꼴 이름만 쓴다
    - TITLE에서는 HUD를 그리지 않고, Enter 이외의 키는 아무 영향이 없게 한다
    - Enter 플래그가 있으면 PLAYING 전환을 호출할 자리를 만든다(실제 전환은 다음 작업에서 연결)
    - _Requirements: 2.6, 3.1, 3.2, 3.5, 11.4, 11.5_

- [x] 3. Checkpoint: 작업 1~2 코드 리뷰 교차 점검
  - site/index.html, site/style.css, site/game.js를 처음부터 끝까지 다시 읽고 요구사항과 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: 상대 경로 참조, script 요소 하나, 외부 주소와 슬래시 두 개 연속 문자열 없음(파일 검색 도구로 확인), import/export 없음, 블록 주석만 사용, dt 제한, 별 개수와 속도 범위, 별 재등장 규칙, TITLE 문구, Correctness Properties 1~4 대조
  - 문제가 있으면 해당 파일을 고치고 다시 읽어 재대조한다
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.3, 2.4, 2.5, 3.1, 3.2, 3.5, 12.2, 12.3, 12.4_

- [x] 4. resetGame과 PLAYING 상태, 우주선 이동
  - [x] 4.1 resetGame 작성
    - score 0, lives 3, 우주선을 초기 위치(x 224, y 596, 크기 32x24, invulnMs 0)로 배치한다
    - 32마리 Enemy 배열(8열 4줄, homeX = 열 x 48, y = 80 + 줄 x 32, 크기 28x20, alive true, 위 줄 왼쪽부터 순서)과 formation(offsetX 58, dir +1)을 새로 만든다
    - Player_Bullet과 Enemy_Bullet 배열을 비우고, fireTimerMs를 0으로, nextFireMs를 1000~2000 사이 무작위 값으로 정한 뒤 mode를 'PLAYING'으로 바꾼다
    - TITLE에서 Enter가 눌리면 resetGame을 호출하도록 연결한다
    - _Requirements: 3.3, 3.4, 4.1, 6.1, 10.6, 10.7_
  - [x] 4.2 PLAYING update 순서의 틀 작성
    - update(dt)는 설계 문서의 순서(Enter 플래그 소비, 별, 우주선, 발사, 편대, 적 발사, 총알 이동, 제거, 무적 타이머, 충돌, 전환 판정)를 주석으로 구분된 자리에 두고 이후 작업에서 채운다
    - PLAYING에서 Enter 플래그는 소비만 하고 어떤 값도 바꾸지 않는다
    - _Requirements: 3.6, 10.8_
  - [x] 4.3 updatePlayer 작성
    - dir = (right ? 1 : 0) - (left ? 1 : 0)으로 계산해 둘 다 눌리면 0이 되게 하고, ship.x += dir x 240 x dt 후 0 ~ (480 - ship.w) 범위로 맞춘다
    - ship.y는 이동 중 바꾸지 않는다. PLAYING이 아닐 때는 우주선을 움직이지 않는다
    - 이동과 발사 규칙은 무적 여부와 관계없이 같은 코드가 처리한다
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 9.7_
  - [x] 4.4 PLAYING draw 기초 작성
    - 적(줄마다 다른 색의 사각형 몸체와 흰색 눈 두 개)과 우주선(위로 향한 삼각형과 아래쪽 직사각형 날개)을 canvas 도형으로만 그린다. drawImage, Image, Audio는 쓰지 않는다
    - draw 순서는 배경, 별, 적, 총알, 우주선, HUD, 중앙 문구로 한다
    - _Requirements: 2.6, 6.1_

- [x] 5. 플레이어 발사
  - [x] 5.1 Player_Bullet 생성과 이동 작성
    - PLAYING에서 space가 눌려 있고 playerBullets.length가 2 미만이면 한 프레임에 한 발만 생성한다. 위치는 우주선 가로 중앙(x = ship.x + ship.w/2 - 2), y = ship.y - 12, 크기 4x12이다
    - 총알은 매 프레임 480px/s로 위로 이동시키고, y + h < 0이면 같은 프레임에 제거한다
    - 2발이 있을 때는 새 총알을 만들지 않고 기존 총알을 건드리지 않는다. PLAYING이 아니면 생성하지 않는다
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [x] 5.2 Player_Bullet 그리기 작성
    - 노란색(#ffeb3b) 4x12 직사각형으로 그린다
    - _Requirements: 2.6, 5.1_

- [x] 6. Checkpoint: 작업 4~5 코드 리뷰 교차 점검
  - site/game.js를 처음부터 끝까지 다시 읽고 요구사항 3.3, 3.4, 3.6, 4, 5와 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: resetGame의 초기값, 우주선 초기 위치와 경계 처리, 좌우 동시 입력 시 정지, 총알 2발 상한, 제거 조건, Correctness Properties 5, 6, 12 대조, 블록 주석만 사용
  - 문제가 있으면 코드를 고치고 다시 읽어 재대조한다
  - _Requirements: 3.3, 3.4, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 12.2, 12.3, 12.4_

- [x] 7. 편대 이동
  - [x] 7.1 updateFormation 작성
    - 살아 있는 Enemy가 0마리이면 즉시 반환한다
    - offsetX += dir x 60 x dt로 이동한 뒤, 살아 있는 Enemy만 기준으로 minLeft와 maxRight를 계산한다
    - minLeft가 0 이하이면 offsetX를 되돌리고 dir을 +1로, maxRight가 480 이상이면 offsetX를 되돌리고 dir을 -1로 바꾼다. 같은 프레임 안에서 끝낸다
    - 살아 있는 모든 Enemy의 x를 homeX + offsetX로 갱신하고, y는 바꾸지 않는다
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_
  - [x] 7.2 적 그리기 점검과 보완
    - alive가 true인 Enemy만 그리고, 죽은 Enemy는 배열에 남기되 그리지 않는다
    - _Requirements: 6.1, 8.1_

- [x] 8. 적 발사
  - [x] 8.1 updateEnemyFire 작성
    - PLAYING이고 살아 있는 Enemy가 있을 때만 fireTimerMs에 dt x 1000을 더한다
    - fireTimerMs가 nextFireMs 이상이면 fireTimerMs에서 nextFireMs를 빼고, 새 nextFireMs를 1000~2000 사이 무작위로 정하고, 살아 있는 Enemy 중 균등 확률로 하나를 골라 그 아래 가운데에 Enemy_Bullet(4x12)을 생성한다. 한 프레임에 최대 한 발이다
    - 살아 있는 Enemy가 없거나 PLAYING이 아니면 생성하지 않는다
    - _Requirements: 7.1, 7.4, 7.5, 7.6_
  - [x] 8.2 Enemy_Bullet 이동, 제거, 그리기 작성
    - 매 프레임 200px/s로 아래로만 이동시키고, y > 640이 되면 같은 프레임에 제거한다
    - 빨간색(#ff5252) 4x12 직사각형으로 그린다
    - _Requirements: 2.6, 7.2, 7.3_

- [x] 9. Checkpoint: 작업 7~8 코드 리뷰 교차 점검
  - site/game.js를 처음부터 끝까지 다시 읽고 요구사항 6, 7과 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: 편대 초기 배치 범위(58~422), 속도 60px/s, 가장자리 반전과 되돌림, 살아 있는 Enemy 기준 판단, 0마리 처리, 발사 간격과 균등 선택, 총알 제거 조건, Correctness Properties 7, 8 대조
  - 문제가 있으면 코드를 고치고 다시 읽어 재대조한다
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 12.2, 12.3, 12.4_

- [x] 10. 명중과 점수 충돌
  - [x] 10.1 overlaps 함수 작성
    - 두 사각형의 가로 겹침과 세로 겹침이 각각 MIN_OVERLAP(1px) 이상일 때만 true를 반환한다
    - _Requirements: 8.1_
  - [x] 10.2 Player_Bullet과 Enemy 충돌 처리 작성
    - playerBullets를 목록 순서로 돌며, 각 총알마다 목록에서 가장 앞에 있고 살아 있으며 겹치는 Enemy 한 마리를 찾는다
    - 찾으면 해당 Enemy의 alive를 false로, 총알은 dead로 표시하고 score에 100을 더한다. 처리 후 dead 총알을 모두 제거한다
    - 한 총알은 Enemy를 최대 한 마리만, 한 Enemy는 최대 한 발에만 제거된다(이미 죽은 Enemy는 후보에서 제외)
    - 제거와 점수 증가는 같은 프레임에 일어나며 해당 프레임의 draw에 반영된다
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 11. 목숨, 재등장, 무적 깜박임
  - [x] 11.1 무적 타이머 갱신 작성
    - update 순서의 9번 단계에서, invulnMs가 0보다 크면 dt x 1000만큼 줄이고 0 아래로 내려가지 않게 한다. 이 갱신은 같은 프레임의 피격 판정보다 먼저 한다
    - invulnMs가 0보다 큰 동안만 무적 상태로 본다
    - _Requirements: 9.3, 9.6_
  - [x] 11.2 Enemy_Bullet과 우주선 충돌 처리 작성
    - 무적 상태이면 충돌 처리를 건너뛴다(lives 변경 없음, 총알 제거 없음)
    - 무적이 아니면 enemyBullets를 목록 순서로 돌며 우주선과 overlaps인 첫 총알을 제거하고 lives를 1 줄인 뒤 반복을 멈춘다(한 프레임에 한 번만 피격)
    - lives가 0보다 크면 우주선을 초기 위치(x 224, y 596)로 되돌리고 invulnMs를 2000으로 설정한다. lives가 0이면 재등장과 무적을 시작하지 않는다
    - _Requirements: 9.1, 9.2, 9.3, 9.5, 9.8_
  - [x] 11.3 drawShip 깜박임 작성
    - 무적 상태에서는 floor((2000 - invulnMs) / 100) % 2 === 0일 때만 우주선을 그리고, 아니면 숨긴다(재등장 직후 100ms는 보임)
    - 무적이 끝나면 깜박임 없이 계속 그린다
    - _Requirements: 9.4, 9.6_

- [x] 12. Checkpoint: 작업 10~11 코드 리뷰 교차 점검
  - site/game.js를 처음부터 끝까지 다시 읽고 요구사항 8, 9와 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: overlaps의 1px 기준, 한 총알 한 적 규칙, 점수 100씩 증가, 동시 명중 규칙(8.3~8.5), 피격 시 lives 1 감소와 총알 제거, 재등장 위치, 무적 2000ms와 100ms 깜박임, 무적 중 총알 미제거, lives 0일 때 재등장 없음, Correctness Properties 9, 10 대조
  - 문제가 있으면 코드를 고치고 다시 읽어 재대조한다
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 12.2, 12.3, 12.4_

- [x] 13. 종료 상태 GAME_OVER, WIN과 재시작
  - [x] 13.1 checkTransitions 작성
    - 충돌 처리 직후 같은 프레임에서 lives가 0이면 mode를 'GAME_OVER'로, 아니면 살아 있는 Enemy가 0마리이면 'WIN'으로 바꾼다. 두 조건이 동시에 참이면 GAME_OVER가 우선한다
    - 전환 시 invulnMs를 0으로 만든다
    - _Requirements: 10.1, 10.2, 10.3_
  - [x] 13.2 GAME_OVER, WIN 상태의 update 작성
    - 이 두 상태에서는 별만 이동시키고 Enemy, 총알, 우주선, Score, Lives는 변경하지 않으며 충돌 판정도 하지 않는다. 입력으로 인한 발사와 이동도 일어나지 않는다
    - Enter 플래그가 있으면 resetGame을 호출해 재시작한다. resetGame이 점수, 목숨, 편대, 우주선, 총알 배열, 무적 상태를 모두 초기화하므로 종료 문구도 사라진다
    - _Requirements: 10.4, 10.6, 10.7_
  - [x] 13.3 중앙 문구 drawCenterText 작성
    - GAME_OVER이면 GAME OVER, WIN이면 YOU WIN만 가운데(240, 320)에 bold 40px로 그린다. 두 문구를 동시에 그리지 않는다
    - GAME_OVER에서는 우주선을 그리지 않고, WIN에서는 그린다. 정지한 적과 총알은 그대로 그린다
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 11.4_

- [x] 14. Checkpoint: 작업 13 코드 리뷰 교차 점검
  - site/game.js를 처음부터 끝까지 다시 읽고 요구사항 10, 3.3, 3.4와 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: 전환 우선순위, 같은 프레임 전환, 종료 상태에서 정지와 충돌 미수행, Enter 재시작 시 초기화 항목 전부, PLAYING 중 눌린 Enter가 종료 후 재시작에 잘못 쓰이지 않는 구조, Correctness Properties 11, 12 대조
  - 문제가 있으면 코드를 고치고 다시 읽어 재대조한다
  - _Requirements: 3.3, 3.4, 10.1, 10.2, 10.3, 10.4, 10.6, 10.7, 10.8, 12.2, 12.3, 12.4_

- [x] 15. HUD와 그리기 마무리
  - [x] 15.1 drawHud 작성
    - PLAYING, GAME_OVER, WIN에서만 y 0~64 안에 SCORE와 점수(왼쪽 정렬, 16/32), LIVES와 목숨(오른쪽 정렬, 464/32)을 20px로 그린다. 값은 그 프레임의 state 값을 그대로 사용한다
    - TITLE에서는 HUD를 그리지 않는다. GAME_OVER와 WIN에서는 전환 시점의 최종 Score를 매 프레임 계속 표시한다
    - _Requirements: 10.5, 11.1, 11.2, 11.3, 11.5_
  - [x] 15.2 draw 마무리와 텍스트 점검
    - ctx.textAlign과 ctx.textBaseline = 'middle'로 정렬하고, 글꼴은 'Courier New', monospace 같은 시스템 글꼴 이름만 쓴다
    - fillText에 쓰는 모든 문자열이 영문 대문자, 숫자, 공백으로만 이루어졌는지 확인하고 소문자 변환 없이 상수 문자열로 둔다
    - draw 순서(배경, 별, 적, 총알, 우주선, HUD, 중앙 문구)를 설계 문서와 맞춘다
    - _Requirements: 2.6, 11.1, 11.2, 11.4_
  - [x] 15.3 파일 규칙 최종 정리
    - game.js에서 슬래시 두 개가 연속된 문자열이 없는지, 줄 주석이 없는지, import/export가 없는지 파일 검색 도구로 확인하고 필요하면 고친다
    - _Requirements: 1.3, 1.4, 1.5_

- [x] 16. Checkpoint: 작업 15 코드 리뷰 교차 점검
  - site/game.js를 처음부터 끝까지 다시 읽고 요구사항 11, 2.6, 1.4, 1.5와 대조한다. 프로그램은 실행하지 않는다
  - 확인 항목: HUD 위치와 상태별 표시 여부, 값 갱신 시점, 영문 대문자 전용 텍스트, 도형만 사용(drawImage, Image, Audio 없음), Correctness Properties 1, 2, 13 대조
  - 문제가 있으면 코드를 고치고 다시 읽어 재대조한다
  - _Requirements: 1.4, 1.5, 2.6, 10.5, 11.1, 11.2, 11.3, 11.4, 11.5, 12.2, 12.3, 12.4_

- [x] 17. 최종 코드 리뷰 교차 점검과 사용자 안내
  - [x] 17.1 세 파일 전체 재독과 Requirements 1~11 인수 조건 대조
    - site/index.html, site/style.css, site/game.js를 각각 처음부터 끝까지 다시 읽는다. site 폴더에 이 세 파일 외의 파일이 없는지 디렉터리 목록으로 확인한다
    - Requirements 1부터 11까지의 모든 인수 조건을 하나씩 대조하고, 조건 번호별로 충족 또는 미충족을 표로 만들어 사용자에게 보고한다
    - 설계 문서의 Correctness Properties 1~13도 같은 방식으로 확인한다
    - 자동 테스트 파일과 테스트 라이브러리 의존성이 없는지 확인한다
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 11.1, 11.2, 11.3, 11.4, 11.5, 12.1, 12.2_
  - [x] 17.2 미충족 항목 수정과 재대조
    - 미충족 인수 조건이 있으면 해당 코드를 수정하고, 수정한 파일을 다시 읽어 재대조한 뒤, 수정 내용과 재대조 결과를 사용자에게 보고한다. 모두 충족될 때까지 반복한다
    - 이 과정에서 설치, npm, node, 개발 서버, git 명령을 실행하지 않는다
    - _Requirements: 12.3, 12.4_
  - [x] 17.3 사용자 브라우저 플레이 점검 안내
    - Kiro는 게임을 직접 실행하거나 입력을 조작하거나 화면을 확인하지 않는다
    - 구현 완료 보고에 다음 안내를 포함한다: site/index.html을 더블클릭해 브라우저에서 열고 design.md의 수동 점검 M1~M10(시작 화면, 편대 이동, 우주선 이동, 발사 제한, 명중과 점수, 피격과 무적, GAME OVER와 재시작, YOU WIN, 게임 중 Enter 무시, 창 가운데 정렬과 대문자 문구)을 사용자가 직접 수행해야 한다
    - _Requirements: 12.5, 12.6_

## Task Dependency Graph

모든 작업은 하나의 파일(game.js)을 차례로 확장하므로 순서대로 진행합니다. Checkpoint 작업은 바로 앞 구현 작업이 끝난 뒤에 수행합니다.

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] },
    { "id": 6, "tasks": ["7"] },
    { "id": 7, "tasks": ["8"] },
    { "id": 8, "tasks": ["9"] },
    { "id": 9, "tasks": ["10"] },
    { "id": 10, "tasks": ["11"] },
    { "id": 11, "tasks": ["12"] },
    { "id": 12, "tasks": ["13"] },
    { "id": 13, "tasks": ["14"] },
    { "id": 14, "tasks": ["15"] },
    { "id": 15, "tasks": ["16"] },
    { "id": 16, "tasks": ["17"] }
  ]
}
```
