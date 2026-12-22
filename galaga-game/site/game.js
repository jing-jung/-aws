(function () {
  'use strict';

  /* 모든 경계값과 크기를 한 곳에 모은 상수 객체 */
  var CONFIG = {
    CANVAS_W: 480,
    CANVAS_H: 640,
    DT_MAX: 0.05,
    MIN_OVERLAP: 1,

    SHIP_W: 32,
    SHIP_H: 24,
    SHIP_SPEED: 240,
    SHIP_BOTTOM_MARGIN: 20,
    SHIP_START_X: 224,
    SHIP_START_Y: 596,
    INITIAL_LIVES: 3,
    SCORE_PER_HIT: 100,

    ENEMY_W: 28,
    ENEMY_H: 20,
    FORM_COLS: 8,
    FORM_ROWS: 4,
    FORM_PITCH_X: 48,
    FORM_PITCH_Y: 32,
    FORM_TOP: 80,
    FORM_WIDTH: 364,
    FORM_START_OFFSET_X: 58,
    FORMATION_SPEED: 60,

    PLAYER_BULLET_W: 4,
    PLAYER_BULLET_H: 12,
    PLAYER_BULLET_SPEED: 480,
    MAX_PLAYER_BULLETS: 2,

    ENEMY_BULLET_W: 4,
    ENEMY_BULLET_H: 12,
    ENEMY_BULLET_SPEED: 200,
    ENEMY_FIRE_MIN_MS: 1000,
    ENEMY_FIRE_MAX_MS: 2000,

    INVULN_MS: 2000,
    BLINK_MS: 100,

    STAR_COUNT: 40,
    STAR_SPEED_MIN: 20,
    STAR_SPEED_MAX: 80,
    STAR_SIZE_MIN: 1,
    STAR_SIZE_MAX: 2
  };

  var canvas = document.getElementById('game');
  if (!canvas) {
    return;
  }
  var ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) {
    return;
  }

  /* 게임 상태. 모드는 TITLE, PLAYING, GAME_OVER, WIN 중 하나 */
  var state = {
    mode: 'TITLE',
    score: 0,
    lives: CONFIG.INITIAL_LIVES,
    ship: {
      x: CONFIG.SHIP_START_X,
      y: CONFIG.SHIP_START_Y,
      w: CONFIG.SHIP_W,
      h: CONFIG.SHIP_H,
      invulnMs: 0
    },
    formation: { offsetX: CONFIG.FORM_START_OFFSET_X, dir: 1 },
    enemies: [],
    playerBullets: [],
    enemyBullets: [],
    stars: [],
    fireTimerMs: 0,
    nextFireMs: 1500
  };

  /* 키 입력 상태. enterPressed는 update가 한 번 읽고 비운다 */
  var input = {
    left: false,
    right: false,
    space: false,
    enterPressed: false
  };

  /* window에 키보드와 blur 리스너를 등록한다 */
  function initInput() {
    window.addEventListener('keydown', function (event) {
      var code = event.code;
      if (code === 'ArrowLeft') {
        event.preventDefault();
        input.left = true;
      } else if (code === 'ArrowRight') {
        event.preventDefault();
        input.right = true;
      } else if (code === 'Space') {
        event.preventDefault();
        input.space = true;
      } else if (code === 'Enter') {
        if (!event.repeat) {
          input.enterPressed = true;
        }
      }
    });

    window.addEventListener('keyup', function (event) {
      var code = event.code;
      if (code === 'ArrowLeft') {
        event.preventDefault();
        input.left = false;
      } else if (code === 'ArrowRight') {
        event.preventDefault();
        input.right = false;
      } else if (code === 'Space') {
        event.preventDefault();
        input.space = false;
      }
    });

    window.addEventListener('blur', function () {
      input.left = false;
      input.right = false;
      input.space = false;
    });
  }

  initInput();

  /* min 이상 max 이하의 무작위 실수를 돌려준다 */
  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  /* 별을 STAR_COUNT개 한 번만 만든다. 속도와 크기와 위치는 무작위다 */
  function initStars() {
    var i;
    state.stars = [];
    for (i = 0; i < CONFIG.STAR_COUNT; i++) {
      state.stars.push({
        x: randRange(0, CONFIG.CANVAS_W),
        y: randRange(0, CONFIG.CANVAS_H),
        speed: randRange(CONFIG.STAR_SPEED_MIN, CONFIG.STAR_SPEED_MAX),
        size: randRange(CONFIG.STAR_SIZE_MIN, CONFIG.STAR_SIZE_MAX)
      });
    }
  }

  /* 모든 모드에서 별을 아래로 이동시키고 화면 밖으로 나가면 위에서 다시 등장시킨다 */
  function updateStars(dt) {
    var i;
    var star;
    for (i = 0; i < state.stars.length; i++) {
      star = state.stars[i];
      star.y += star.speed * dt;
      if (star.y > CONFIG.CANVAS_H) {
        star.y = -star.size;
        star.x = randRange(0, CONFIG.CANVAS_W);
      }
    }
  }

  /* 별을 흰색 정사각형으로 그린다 */
  function drawStars() {
    var i;
    var star;
    ctx.fillStyle = '#fff';
    for (i = 0; i < state.stars.length; i++) {
      star = state.stars[i];
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
  }

  initStars();

  /* 새 게임을 시작한다. 점수, 목숨, 우주선, 편대, 총알, 발사 타이머를 초기화하고 PLAYING으로 전환한다 */
  function resetGame() {
    var row;
    var col;
    var homeX;
    state.score = 0;
    state.lives = CONFIG.INITIAL_LIVES;
    state.ship = {
      x: CONFIG.SHIP_START_X,
      y: CONFIG.SHIP_START_Y,
      w: CONFIG.SHIP_W,
      h: CONFIG.SHIP_H,
      invulnMs: 0
    };
    state.formation = { offsetX: CONFIG.FORM_START_OFFSET_X, dir: 1 };
    state.enemies = [];
    for (row = 0; row < CONFIG.FORM_ROWS; row++) {
      for (col = 0; col < CONFIG.FORM_COLS; col++) {
        homeX = col * CONFIG.FORM_PITCH_X;
        state.enemies.push({
          homeX: homeX,
          x: homeX + state.formation.offsetX,
          y: CONFIG.FORM_TOP + row * CONFIG.FORM_PITCH_Y,
          w: CONFIG.ENEMY_W,
          h: CONFIG.ENEMY_H,
          row: row,
          alive: true
        });
      }
    }
    state.playerBullets = [];
    state.enemyBullets = [];
    state.fireTimerMs = 0;
    state.nextFireMs = randRange(CONFIG.ENEMY_FIRE_MIN_MS, CONFIG.ENEMY_FIRE_MAX_MS);
    state.mode = 'PLAYING';
  }

  /* 우주선 좌우 이동. 좌우 동시 입력이면 dir이 0이 되어 멈추고, y는 바꾸지 않는다 */
  function updatePlayer(dt) {
    var ship = state.ship;
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var maxX = CONFIG.CANVAS_W - ship.w;
    ship.x += dir * CONFIG.SHIP_SPEED * dt;
    if (ship.x < 0) {
      ship.x = 0;
    } else if (ship.x > maxX) {
      ship.x = maxX;
    }
  }

  /* 스페이스가 눌려 있고 플레이어 총알이 2발 미만이면 한 프레임에 한 발만 생성한다 */
  function updatePlayerFire(dt) {
    var ship = state.ship;
    if (state.mode !== 'PLAYING') {
      return;
    }
    if (input.space && state.playerBullets.length < CONFIG.MAX_PLAYER_BULLETS) {
      state.playerBullets.push({
        x: ship.x + ship.w / 2 - CONFIG.PLAYER_BULLET_W / 2,
        y: ship.y - CONFIG.PLAYER_BULLET_H,
        w: CONFIG.PLAYER_BULLET_W,
        h: CONFIG.PLAYER_BULLET_H
      });
    }
  }

  /* 편대를 좌우로 이동시킨다. 살아 있는 적만 기준으로 가장자리에서 반전하고 같은 프레임에 되돌린다. y는 바꾸지 않는다 */
  function updateFormation(dt) {
    var formation = state.formation;
    var enemies = state.enemies;
    var i;
    var enemy;
    var aliveCount = 0;
    var minHome = Infinity;
    var maxHomeRight = -Infinity;
    var minLeft;
    var maxRight;

    for (i = 0; i < enemies.length; i++) {
      enemy = enemies[i];
      if (!enemy.alive) {
        continue;
      }
      aliveCount++;
      if (enemy.homeX < minHome) {
        minHome = enemy.homeX;
      }
      if (enemy.homeX + CONFIG.ENEMY_W > maxHomeRight) {
        maxHomeRight = enemy.homeX + CONFIG.ENEMY_W;
      }
    }
    if (aliveCount === 0) {
      return;
    }

    formation.offsetX += formation.dir * CONFIG.FORMATION_SPEED * dt;
    minLeft = minHome + formation.offsetX;
    maxRight = maxHomeRight + formation.offsetX;

    if (minLeft <= 0) {
      formation.offsetX -= minLeft;
      formation.dir = 1;
    }
    if (maxRight >= CONFIG.CANVAS_W) {
      formation.offsetX -= (maxRight - CONFIG.CANVAS_W);
      formation.dir = -1;
    }

    for (i = 0; i < enemies.length; i++) {
      enemy = enemies[i];
      if (enemy.alive) {
        enemy.x = enemy.homeX + formation.offsetX;
      }
    }
  }

  /* PLAYING이고 살아 있는 적이 있을 때만 타이머를 누적한다. 간격이 차면 살아 있는 적 중 하나가 한 프레임에 한 발만 쏜다 */
  function updateEnemyFire(dt) {
    var alive = [];
    var i;
    var shooter;
    if (state.mode !== 'PLAYING') {
      return;
    }
    for (i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].alive) {
        alive.push(state.enemies[i]);
      }
    }
    if (alive.length === 0) {
      return;
    }
    state.fireTimerMs += dt * 1000;
    if (state.fireTimerMs >= state.nextFireMs) {
      state.fireTimerMs -= state.nextFireMs;
      state.nextFireMs = randRange(CONFIG.ENEMY_FIRE_MIN_MS, CONFIG.ENEMY_FIRE_MAX_MS);
      shooter = alive[Math.min(alive.length - 1, Math.floor(Math.random() * alive.length))];
      state.enemyBullets.push({
        x: shooter.x + shooter.w / 2 - CONFIG.ENEMY_BULLET_W / 2,
        y: shooter.y + shooter.h,
        w: CONFIG.ENEMY_BULLET_W,
        h: CONFIG.ENEMY_BULLET_H
      });
    }
  }

  /* 플레이어 총알을 위로 이동시키고 y + h < 0이면 같은 프레임에 제거한다 */
  function updateBullets(dt) {
    var i;
    var bullet;
    for (i = state.playerBullets.length - 1; i >= 0; i--) {
      bullet = state.playerBullets[i];
      bullet.y -= CONFIG.PLAYER_BULLET_SPEED * dt;
      if (bullet.y + bullet.h < 0) {
        state.playerBullets.splice(i, 1);
      }
    }
    /* 적 총알을 아래로 이동시키고 y > 640이면 같은 프레임에 제거한다 */
    for (i = state.enemyBullets.length - 1; i >= 0; i--) {
      bullet = state.enemyBullets[i];
      bullet.y += CONFIG.ENEMY_BULLET_SPEED * dt;
      if (bullet.y > CONFIG.CANVAS_H) {
        state.enemyBullets.splice(i, 1);
      }
    }
  }

  /* 겹친 폭과 높이가 모두 MIN_OVERLAP(1px) 이상이면 충돌 */
  function overlaps(a, b) {
    var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return ox >= CONFIG.MIN_OVERLAP && oy >= CONFIG.MIN_OVERLAP;
  }

  /* 무적 타이머 감소: invulnMs가 0보다 크면 무적이며, 0 아래로 내려가지 않는다 */
  function updateInvuln(dt) {
    if (state.ship.invulnMs > 0) {
      state.ship.invulnMs = Math.max(0, state.ship.invulnMs - dt * 1000);
    }
  }

  /* 플레이어 총알과 적 충돌: 총알은 목록 순서대로, 각 총알은 살아 있는 가장 앞 인덱스의 적 하나만 처치한다 */
  function collidePlayerBullets() {
    var bullets = state.playerBullets;
    var enemies = state.enemies;
    var dead = [];
    var remaining = [];
    var i;
    var j;
    for (i = 0; i < bullets.length; i++) {
      dead.push(false);
      for (j = 0; j < enemies.length; j++) {
        if (enemies[j].alive && overlaps(bullets[i], enemies[j])) {
          enemies[j].alive = false;
          dead[i] = true;
          state.score += CONFIG.SCORE_PER_HIT;
          break;
        }
      }
    }
    for (i = 0; i < bullets.length; i++) {
      if (!dead[i]) {
        remaining.push(bullets[i]);
      }
    }
    state.playerBullets = remaining;
  }

  /* 적 총알과 우주선 충돌: 무적이면 건너뛰고, 아니면 첫 충돌 총알 하나만 제거하고 생명 1 감소 */
  function collideShip() {
    var i;
    var ship = state.ship;
    if (ship.invulnMs > 0) {
      return;
    }
    for (i = 0; i < state.enemyBullets.length; i++) {
      if (overlaps(state.enemyBullets[i], ship)) {
        state.enemyBullets.splice(i, 1);
        state.lives -= 1;
        if (state.lives > 0) {
          ship.x = CONFIG.SHIP_START_X;
          ship.y = CONFIG.SHIP_START_Y;
          ship.invulnMs = CONFIG.INVULN_MS;
        }
        return;
      }
    }
  }

  /* 충돌 처리 */
  function handleCollisions() {
    collidePlayerBullets();
    collideShip();
  }

  /* 전환 판정: 목숨이 0 이하면 GAME_OVER, 아니고 살아 있는 적이 없으면 WIN. 둘 다 참이면 GAME_OVER가 우선한다 */
  function checkTransitions() {
    var i;
    var anyAlive = false;
    if (state.lives <= 0) {
      state.mode = 'GAME_OVER';
      state.ship.invulnMs = 0;
      return;
    }
    for (i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].alive) {
        anyAlive = true;
        break;
      }
    }
    if (!anyAlive) {
      state.mode = 'WIN';
      state.ship.invulnMs = 0;
    }
  }

  /*
   * 설계 문서의 update 순서.
   * 1 Enter 플래그 소비, 2 별, 그다음 PLAYING에서만 3 우주선, 4 발사, 5 편대, 6 적 발사,
   * 7 총알 이동, 8 화면 밖 제거, 9 무적 타이머, 10 플레이어 총알과 적 충돌,
   * 11 적 총알과 우주선 충돌, 12 전환 판정
   */
  function update(dt) {
    var wasPlaying = state.mode === 'PLAYING';
    var enterWasPressed = input.enterPressed;
    /* 1. Enter 플래그 소비. PLAYING에서는 읽고 비우기만 하고 다른 값은 바꾸지 않는다 */
    input.enterPressed = false;
    /* 2. 별 이동. 모든 모드에서 실행한다 */
    updateStars(dt);
    if (state.mode === 'TITLE') {
      if (enterWasPressed) {
        resetGame();
      }
      return;
    }
    if (!wasPlaying) {
      /* GAME_OVER, WIN: 별만 움직이고 나머지는 바뀌지 않는다. 이번 프레임에 소비한 Enter 플래그가 있을 때만 재시작한다 */
      if (enterWasPressed && (state.mode === 'GAME_OVER' || state.mode === 'WIN')) {
        resetGame();
      }
      return;
    }
    /* 3. 우주선 이동 */
    updatePlayer(dt);
    /* 4. 플레이어 발사 */
    updatePlayerFire(dt);
    /* 5. 편대 이동 */
    updateFormation(dt);
    /* 6. 적 발사 */
    updateEnemyFire(dt);
    /* 7, 8. 총알 이동과 화면 밖 제거 */
    updateBullets(dt);
    /* 9. 무적 타이머 */
    updateInvuln(dt);
    /* 10, 11. 충돌 처리 */
    handleCollisions();
    /* 12. 전환 판정 */
    checkTransitions();
  }

  /* 가운데 정렬 문구 하나를 그린다 */
  function drawCenterLabel(text, x, y, font) {
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(text, x, y);
  }

  var ENEMY_ROW_COLORS = ['#ef5350', '#ffa726', '#66bb6a', '#ab47bc'];

  /* 살아 있는 적만 줄별 색의 사각형 몸체와 흰색 정사각형 눈 두 개로 그린다 */
  function drawEnemies() {
    var i;
    var enemy;
    for (i = 0; i < state.enemies.length; i++) {
      enemy = state.enemies[i];
      if (!enemy.alive) {
        continue;
      }
      ctx.fillStyle = ENEMY_ROW_COLORS[enemy.row % ENEMY_ROW_COLORS.length];
      ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
      ctx.fillStyle = '#fff';
      ctx.fillRect(enemy.x + 6, enemy.y + 6, 4, 4);
      ctx.fillRect(enemy.x + enemy.w - 10, enemy.y + 6, 4, 4);
    }
  }

  /* 플레이어 총알은 노란색, 적 총알은 빨간색 4x12 사각형으로 그린다 */
  function drawBullets() {
    var i;
    var bullet;
    ctx.fillStyle = '#ffeb3b';
    for (i = 0; i < state.playerBullets.length; i++) {
      bullet = state.playerBullets[i];
      ctx.fillRect(bullet.x, bullet.y, CONFIG.PLAYER_BULLET_W, CONFIG.PLAYER_BULLET_H);
    }
    ctx.fillStyle = '#ff5252';
    for (i = 0; i < state.enemyBullets.length; i++) {
      bullet = state.enemyBullets[i];
      ctx.fillRect(bullet.x, bullet.y, CONFIG.ENEMY_BULLET_W, CONFIG.ENEMY_BULLET_H);
    }
  }

  /* 위로 향한 삼각형 몸체와 아래쪽 직사각형 날개로 우주선을 그린다 */
  function drawShip() {
    var ship = state.ship;
    /* 무적 중에는 BLINK_MS 간격으로 그리기와 건너뛰기를 번갈아 한다 */
    if (ship.invulnMs > 0 &&
        Math.floor((CONFIG.INVULN_MS - ship.invulnMs) / CONFIG.BLINK_MS) % 2 !== 0) {
      return;
    }
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.moveTo(ship.x + ship.w / 2, ship.y);
    ctx.lineTo(ship.x + ship.w, ship.y + ship.h * 0.6);
    ctx.lineTo(ship.x, ship.y + ship.h * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0288d1';
    ctx.fillRect(ship.x, ship.y + ship.h * 0.6, ship.w, ship.h * 0.4);
  }

  /* PLAYING, GAME_OVER, WIN에서 점수(왼쪽 16/32)와 목숨(오른쪽 464/32)을 그린다. TITLE에서는 그리지 않는다 */
  function drawHud() {
    if (state.mode === 'TITLE') {
      return;
    }
    var lives = state.lives > 0 ? state.lives : 0;
    ctx.fillStyle = '#fff';
    ctx.font = "20px 'Courier New', monospace";
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + state.score, 16, 32);
    ctx.textAlign = 'right';
    ctx.fillText('LIVES ' + lives, 464, 32);
  }

  /* GAME_OVER이면 GAME OVER, WIN이면 YOU WIN을 중앙에 그린다. 둘을 함께 그리지 않는다 */
  function drawCenterText() {
    var font = "bold 40px 'Courier New', monospace";
    if (state.mode === 'GAME_OVER') {
      drawCenterLabel('GAME OVER', 240, 320, font);
    } else if (state.mode === 'WIN') {
      drawCenterLabel('YOU WIN', 240, 320, font);
    }
  }

  /* 순서: 배경, 별, (TITLE이면 제목 후 종료), 적, 총알, 우주선, HUD, 중앙 문구 */
  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
    drawStars();
    if (state.mode === 'TITLE') {
      drawCenterLabel('GALAGA KIRO', 240, 280, "bold 40px 'Courier New', monospace");
      drawCenterLabel('PRESS ENTER TO START', 240, 340, "20px 'Courier New', monospace");
      return;
    }
    drawEnemies();
    drawBullets();
    if (state.mode !== 'GAME_OVER') {
      drawShip();
    }
    drawHud();
    drawCenterText();
  }

  var lastTs = null;

  /* 프레임마다 델타 시간(초)을 계산하고 update와 draw를 호출한다 */
  function frame(ts) {
    var dt = 0;
    if (lastTs !== null) {
      dt = (ts - lastTs) / 1000;
      if (!(dt > 0)) {
        dt = 0;
      }
      if (dt > CONFIG.DT_MAX) {
        dt = CONFIG.DT_MAX;
      }
    }
    lastTs = ts;
    update(dt);
    draw();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
})();
