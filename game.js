/* ============================================================
   ARCADE / 01 — pixel vertical shooter
   - portrait canvas, auto-fire, mouse/touch steering on x only
   - enemies fall from random x, score speeds everything up
   - enemy fire unlocks at 15 points
   ============================================================ */

(() => {
  "use strict";

  const modal = document.getElementById("game-modal");
  if (!modal) return;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const launchBtn = document.querySelector("[data-game-open]");
  const closeButtons = Array.from(document.querySelectorAll("[data-game-close]"));
  const retryBtn = document.querySelector("[data-game-retry]");
  const backBtn = document.querySelector("[data-game-back]");
  const scoreEl = document.getElementById("game-score");
  const finalScoreEl = document.getElementById("game-final-score");
  const overEl = document.getElementById("game-over");
  const readyEl = document.getElementById("game-ready");
  const statusEl = document.getElementById("game-status");
  const gameWindow = modal.querySelector(".game-window");
  const pageMain = document.querySelector("main");
  const pageHeader = document.querySelector(".site-header");

  const W = 160;
  const H = 256;
  const PLAYER_Y = H - 30;
  const PLAYER_HALF = 7;
  const HITBOX = { w: 9, h: 12 };
  const FIRE_RATE = 0.15;
  const ENEMY_FIRE_SCORE = 15;
  const MAX_ENEMY_BULLETS = 26;

  let game = null;
  let raf = 0;
  let lastFrame = 0;
  let isOpen = false;
  let lastFocused = null;

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const padScore = (value) => String(value).padStart(3, "0");
  const pick = (list) => list[(Math.random() * list.length) | 0];

  /* ---------- setup ---------- */

  function makeStars() {
    const stars = [];
    for (let i = 0; i < 84; i += 1) {
      stars.push({
        x: Math.floor(Math.random() * W),
        y: Math.floor(Math.random() * H),
        speed: 16 + Math.random() * 58,
        size: Math.random() < 0.18 ? 2 : 1,
        alpha: 0.3 + Math.random() * 0.62
      });
    }
    return stars;
  }

  function resetGame() {
    game = {
      phase: "ready",
      time: 0,
      ready: 0.9,
      score: 0,
      player: { x: W / 2, targetX: W / 2, y: PLAYER_Y, cool: 0 },
      bullets: [],
      enemies: [],
      enemyBullets: [],
      particles: [],
      stars: makeStars(),
      spawn: 0.8,
      shake: 0,
      death: 0,
      fireAnnounced: false
    };

    scoreEl.textContent = "000";
    finalScoreEl.textContent = "000";
    overEl.hidden = true;
    readyEl.classList.remove("is-hidden");
    statusEl.textContent = "FIRE LOCKED";
    statusEl.classList.remove("is-live");
    draw();
  }

  function startGame() {
    resetGame();
    lastFrame = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  /* ---------- input ---------- */

  function steer(clientX) {
    if (!game) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    game.player.targetX = clamp(x, PLAYER_HALF, W - PLAYER_HALF);
  }

  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" && event.buttons === 0) return;
      steer(event.clientX);
    },
    { passive: true }
  );

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      steer(event.clientX);
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch (error) {
          /* ignore */
        }
      }
    },
    { passive: true }
  );

  /* ---------- loop ---------- */

  function loop(now) {
    if (!isOpen) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function update(dt) {
    if (!game) return;
    game.time += dt;

    const starBoost = 1 + Math.min(game.score, 120) * 0.012;
    for (const star of game.stars) {
      star.y += star.speed * starBoost * dt;
      if (star.y > H + 2) {
        star.y = -2;
        star.x = Math.floor(Math.random() * W);
      }
    }

    updateParticles(dt);
    game.shake = Math.max(0, game.shake - dt * 26);

    if (game.phase === "ready") {
      game.ready -= dt;
      updatePlayer(dt);
      if (game.ready <= 0) {
        game.phase = "playing";
        readyEl.classList.add("is-hidden");
      }
      return;
    }

    if (game.phase === "dying") {
      game.death += dt;
      if (game.death > 0.7) {
        game.phase = "over";
        finalScoreEl.textContent = padScore(game.score);
        overEl.hidden = false;
        if (retryBtn) retryBtn.focus({ preventScroll: true });
      }
      return;
    }

    if (game.phase !== "playing") return;

    updatePlayer(dt);
    updateBullets(dt);
    updateEnemies(dt);
    updateEnemyFire(dt);
    updateSpawner(dt);
    checkCollisions();
  }

  /* ---------- player ---------- */

  function updatePlayer(dt) {
    const p = game.player;
    p.x += (p.targetX - p.x) * Math.min(1, dt * 18);
    p.x = clamp(p.x, PLAYER_HALF, W - PLAYER_HALF);
    p.cool -= dt;

    if (game.phase !== "playing" || p.cool > 0) return;
    p.cool = FIRE_RATE;
    game.bullets.push({ x: p.x - 4.5, y: p.y - 10, w: 1, h: 5, vy: -330 });
    game.bullets.push({ x: p.x + 3.5, y: p.y - 10, w: 1, h: 5, vy: -330 });
  }

  /* ---------- enemies ---------- */

  function spawnEnemy() {
    const w = 14;
    const h = 12;
    game.enemies.push({
      x: rand(8, W - 8 - w),
      y: -h - 2,
      w,
      h,
      color: pick(["#ff5964", "#ff8f4a", "#ff4fa3", "#ffcf5a"]),
      shoot: rand(0.9, 1.8)
    });
  }

  function updateSpawner(dt) {
    game.spawn -= dt;
    if (game.spawn > 0) return;

    spawnEnemy();
    const interval = Math.max(0.26, 0.95 - game.score * 0.009);
    game.spawn = interval * rand(0.8, 1.2);

    if (game.score >= 35 && Math.random() < 0.28) spawnEnemy();
  }

  function updateEnemies(dt) {
    const speed = Math.min(330, 58 + game.score * 2.6);

    for (let i = game.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = game.enemies[i];
      enemy.y += speed * dt;
      if (enemy.y > H + 20) game.enemies.splice(i, 1);
    }
  }

  function updateBullets(dt) {
    for (let i = game.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = game.bullets[i];
      bullet.y += bullet.vy * dt;
      if (bullet.y < -8) game.bullets.splice(i, 1);
    }
  }

  function updateEnemyFire(dt) {
    if (game.score >= ENEMY_FIRE_SCORE) {
      const bulletSpeed = Math.min(225, 108 + game.score * 1.4);
      const pressure = Math.max(0, game.score - ENEMY_FIRE_SCORE);
      const fireInterval = Math.max(0.38, 1.8 - pressure * 0.026);

      for (const enemy of game.enemies) {
        if (enemy.y < 0 || enemy.y > H - 24) continue;
        enemy.shoot -= dt;

        if (enemy.shoot <= 0 && game.enemyBullets.length < MAX_ENEMY_BULLETS) {
          enemy.shoot = fireInterval * rand(0.8, 1.2);
          game.enemyBullets.push({
            x: enemy.x + enemy.w / 2 - 1,
            y: enemy.y + enemy.h,
            w: 2,
            h: 5,
            vy: bulletSpeed
          });
        }
      }
    }

    for (let i = game.enemyBullets.length - 1; i >= 0; i -= 1) {
      const bullet = game.enemyBullets[i];
      bullet.y += bullet.vy * dt;
      if (bullet.y > H + 8) game.enemyBullets.splice(i, 1);
    }
  }

  /* ---------- collisions ---------- */

  function intersects(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function playerHitbox() {
    return {
      x: game.player.x - HITBOX.w / 2,
      y: game.player.y - HITBOX.h / 2,
      w: HITBOX.w,
      h: HITBOX.h
    };
  }

  function addScore(x, y, color) {
    game.score += 1;
    scoreEl.textContent = padScore(game.score);
    burst(x, y, [color, "#ffd36b", "#ffffff"], 14);
    game.shake = 2.2;

    if (game.score >= ENEMY_FIRE_SCORE && !game.fireAnnounced) {
      game.fireAnnounced = true;
      statusEl.textContent = "ENEMY FIRE ONLINE";
      statusEl.classList.add("is-live");
    }
  }

  function checkCollisions() {
    // player bullets vs enemies
    for (let i = game.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = game.bullets[i];

      for (let j = game.enemies.length - 1; j >= 0; j -= 1) {
        const enemy = game.enemies[j];
        if (!intersects(bullet, enemy)) continue;

        game.bullets.splice(i, 1);
        game.enemies.splice(j, 1);
        addScore(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, enemy.color);
        break;
      }
    }

    if (game.phase !== "playing") return;

    // player vs enemy bullets
    const hitbox = playerHitbox();
    for (const bullet of game.enemyBullets) {
      if (intersects(hitbox, bullet)) {
        destroyPlayer();
        return;
      }
    }

    // player vs enemy bodies
    for (const enemy of game.enemies) {
      const body = { x: enemy.x + 2, y: enemy.y + 2, w: enemy.w - 4, h: enemy.h - 4 };
      if (intersects(hitbox, body)) {
        destroyPlayer();
        return;
      }
    }
  }

  function destroyPlayer() {
    if (!game || game.phase !== "playing") return;

    game.phase = "dying";
    game.death = 0;
    game.shake = 9;
    game.bullets.length = 0;
    game.enemyBullets.length = 0;
    burst(game.player.x, game.player.y, ["#eaf8ff", "#66c7ff", "#8b7bff", "#ffd36b"], 30);
  }

  /* ---------- particles ---------- */

  function burst(x, y, colors, count) {
    for (let i = 0; i < count; i += 1) {
      const life = rand(0.24, 0.66);
      game.particles.push({
        x,
        y,
        vx: rand(-105, 105),
        vy: rand(-105, 105),
        life,
        max: life,
        size: Math.random() < 0.55 ? 1 : 2,
        color: pick(colors)
      });
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const particle = game.particles[i];
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.95;
      particle.vy *= 0.95;
      if (particle.life <= 0) game.particles.splice(i, 1);
    }
  }

  /* ---------- drawing ---------- */

  function draw() {
    if (!game) return;

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    if (game.shake > 0) {
      ctx.translate(rand(-game.shake, game.shake), rand(-game.shake, game.shake));
    }

    drawStars();
    drawEnemies();
    drawBullets();
    drawPlayer();
    drawParticles();
    ctx.restore();
  }

  function drawStars() {
    for (const star of game.stars) {
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = star.size === 2 ? "#9fdcff" : "#d9ecff";
      const streak = star.speed > 55 ? 3 : star.size;
      ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, streak);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    const x = Math.round(game.player.x);
    const y = game.player.y;
    const flicker = Math.random() < 0.5 ? 2 : 4;

    // engine glow
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#47d1ff";
    ctx.fillRect(x - 3, y + 7, 6, 6);
    ctx.globalAlpha = 1;

    // engine flame
    ctx.fillStyle = "#ff9a3c";
    ctx.fillRect(x - 2, y + 8, 4, 2 + flicker);
    ctx.fillStyle = "#ffe28a";
    ctx.fillRect(x - 1, y + 8, 2, 2);

    // wings
    ctx.fillStyle = "#eaf8ff";
    ctx.fillRect(x - 8, y + 1, 5, 4);
    ctx.fillRect(x + 3, y + 1, 5, 4);
    ctx.fillRect(x - 6, y + 5, 3, 2);
    ctx.fillRect(x + 3, y + 5, 3, 2);

    // wing tips
    ctx.fillStyle = "#8b7bff";
    ctx.fillRect(x - 9, y + 2, 1, 2);
    ctx.fillRect(x + 8, y + 2, 1, 2);

    // fuselage
    ctx.fillStyle = "#66c7ff";
    ctx.fillRect(x - 3, y - 6, 6, 10);
    ctx.fillRect(x - 2, y + 4, 4, 4);

    // nose
    ctx.fillStyle = "#eaf8ff";
    ctx.fillRect(x - 1, y - 9, 2, 3);

    // cockpit
    ctx.fillStyle = "#0b2a45";
    ctx.fillRect(x - 1, y - 5, 2, 3);
  }

  function drawEnemies() {
    for (const enemy of game.enemies) {
      const x = Math.round(enemy.x);
      const y = Math.round(enemy.y);

      // dark outline
      ctx.fillStyle = "#12060b";
      ctx.fillRect(x + 1, y, enemy.w - 2, 2);
      ctx.fillRect(x, y + 2, 2, enemy.h - 4);
      ctx.fillRect(x + enemy.w - 2, y + 2, 2, enemy.h - 4);
      ctx.fillRect(x + 2, y + enemy.h - 2, enemy.w - 4, 2);

      // body
      ctx.fillStyle = enemy.color;
      ctx.fillRect(x + 2, y + 1, enemy.w - 4, 2);
      ctx.fillRect(x + 1, y + 3, enemy.w - 2, enemy.h - 6);
      ctx.fillRect(x + 3, y + enemy.h - 3, enemy.w - 6, 2);

      // cockpit
      ctx.fillStyle = "#2a0b10";
      ctx.fillRect(x + 4, y + 3, enemy.w - 8, 2);
      ctx.fillStyle = "#ffe9c9";
      ctx.fillRect(x + 6, y + 5, 2, 2);

      // engine flicker
      ctx.fillStyle = "#ffb14a";
      ctx.fillRect(x + 5, y - 1, 4, 1);
    }
  }

  function drawBullets() {
    ctx.fillStyle = "#8ff0ff";
    for (const bullet of game.bullets) {
      ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), 1, 5);
    }
    ctx.fillStyle = "#ffffff";
    for (const bullet of game.bullets) {
      ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), 1, 2);
    }

    for (const bullet of game.enemyBullets) {
      ctx.fillStyle = "#ff5b4a";
      ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), 2, 5);
      ctx.fillStyle = "#ffd36b";
      ctx.fillRect(Math.round(bullet.x), Math.round(bullet.y), 1, 2);
    }
  }

  function drawParticles() {
    for (const particle of game.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.max);
      ctx.fillStyle = particle.color;
      ctx.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- open / close ---------- */

  function openGame() {
    if (isOpen) return;
    isOpen = true;
    lastFocused = document.activeElement;

    modal.hidden = false;
    document.body.classList.add("game-open");
    if (pageMain) pageMain.inert = true;
    if (pageHeader) pageHeader.inert = true;

    startGame();
    gameWindow.focus({ preventScroll: true });
  }

  function closeGame() {
    if (!isOpen) return;
    isOpen = false;
    cancelAnimationFrame(raf);
    raf = 0;
    modal.hidden = true;
    document.body.classList.remove("game-open");
    if (pageMain) pageMain.inert = false;
    if (pageHeader) pageHeader.inert = false;
    overEl.hidden = true;
    readyEl.classList.remove("is-hidden");

    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus({ preventScroll: true });
    }
  }

  if (launchBtn) launchBtn.addEventListener("click", openGame);
  closeButtons.forEach((button) => button.addEventListener("click", closeGame));
  if (backBtn) backBtn.addEventListener("click", closeGame);
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      startGame();
      gameWindow.focus({ preventScroll: true });
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeGame();
    }
  });
})();
