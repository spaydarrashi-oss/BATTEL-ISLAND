(() => {
  const app = document.getElementById("app");
  if (!app) return;

  app.innerHTML = `
    <div id="hud" style="position:fixed;top:12px;left:12px;right:12px;display:flex;gap:8px;align-items:center;z-index:20;font-weight:700;font-size:13px;flex-wrap:wrap;">
      <div style="background:rgba(15,23,42,0.82);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">HP: <span id="hpVal">100</span></div>
      <div style="background:rgba(15,23,42,0.82);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">Alive: <span id="aliveVal">6</span></div>
      <div style="background:rgba(15,23,42,0.82);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">Kills: <span id="killVal">0</span></div>
      <button id="restartBtn" type="button" style="margin-left:auto;padding:6px 12px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:800;">Restart</button>
    </div>
    <canvas id="gameCanvas" style="display:block;width:100vw;height:100vh;"></canvas>
    <div id="stickBase" style="position:fixed;left:24px;bottom:28px;width:124px;height:124px;border-radius:50%;background:rgba(255,255,255,0.14);border:2px solid rgba(255,255,255,0.35);display:flex;align-items:center;justify-content:center;z-index:20;touch-action:none;">
      <div id="stickKnob" style="width:52px;height:52px;border-radius:50%;background:rgba(56,189,248,0.9);"></div>
    </div>
    <button id="fireBtn" type="button" style="position:fixed;right:28px;bottom:38px;width:94px;height:94px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:18px;font-weight:800;z-index:20;touch-action:none;">FIRE</button>
  `;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hpEl = document.getElementById("hpVal");
  const aliveEl = document.getElementById("aliveVal");
  const killEl = document.getElementById("killVal");
  const restartBtn = document.getElementById("restartBtn");
  const stickBase = document.getElementById("stickBase");
  const stickKnob = document.getElementById("stickKnob");
  const fireBtn = document.getElementById("fireBtn");

  const WORLD_SIZE = 1800;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  let state;
  function initGame() {
    const zone = {
      x: WORLD_SIZE / 2,
      y: WORLD_SIZE / 2,
      radius: 950,
      minRadius: 160,
      shrinkSpeed: 6,
    };

    const bots = [];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const dist = 180 + Math.random() * 220;
      bots.push({
        x: zone.x + Math.cos(ang) * dist,
        y: zone.y + Math.sin(ang) * dist,
        r: 18,
        hp: 100,
        speed: 110,
        cooldown: 0.7 + Math.random() * 0.8,
        dir: Math.random() * Math.PI * 2,
        turnTimer: 1 + Math.random() * 2,
      });
    }

    state = {
      over: false,
      victory: false,
      kills: 0,
      zone,
      player: {
        x: zone.x,
        y: zone.y + 80,
        r: 18,
        hp: 100,
        speed: 220,
        aimAngle: -Math.PI / 2,
        cooldown: 0,
      },
      bullets: [],
      bots,
      move: { x: 0, y: 0 },
      firing: false,
    };
  }
  initGame();

  // Touch joystick
  let stickId = null;
  let stickCenter = { x: 0, y: 0 };
  const maxRadius = 42;

  function updateStick(clientX, clientY) {
    let dx = clientX - stickCenter.x;
    let dy = clientY - stickCenter.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    state.move.x = dist > 6 ? dx / maxRadius : 0;
    state.move.y = dist > 6 ? dy / maxRadius : 0;
  }

  stickBase.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    stickId = t.identifier;
    const rect = stickBase.getBoundingClientRect();
    stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(t.clientX, t.clientY);
  }, { passive: false });

  window.addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        e.preventDefault();
        updateStick(t.clientX, t.clientY);
      }
    }
  }, { passive: false });

  function resetStick(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null;
        stickKnob.style.transform = "translate(0px, 0px)";
        state.move.x = 0;
        state.move.y = 0;
      }
    }
  }
  window.addEventListener("touchend", resetStick);
  window.addEventListener("touchcancel", resetStick);

  // Fire button
  fireBtn.addEventListener("touchstart", (e) => { e.preventDefault(); state.firing = true; }, { passive: false });
  fireBtn.addEventListener("touchend", () => { state.firing = false; });
  fireBtn.addEventListener("touchcancel", () => { state.firing = false; });
  fireBtn.addEventListener("mousedown", () => { state.firing = true; });
  window.addEventListener("mouseup", () => { state.firing = false; });

  // Keyboard fallback
  const keys = {};
  window.addEventListener("keydown", (e) => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  restartBtn.addEventListener("click", initGame);

  function shoot(x, y, angle, fromPlayer) {
    state.bullets.push({
      x: x + Math.cos(angle) * 24,
      y: y + Math.sin(angle) * 24,
      vx: Math.cos(angle) * 560,
      vy: Math.sin(angle) * 560,
      fromPlayer,
      life: 1.2,
    });
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function update(dt) {
    if (state.over) return;

    const p = state.player;
    let mx = state.move.x;
    let my = state.move.y;
    if (keys["w"] || keys["arrowup"]) my -= 1;
    if (keys["s"] || keys["arrowdown"]) my += 1;
    if (keys["a"] || keys["arrowleft"]) mx -= 1;
    if (keys["d"] || keys["arrowright"]) mx += 1;
    const mLen = Math.hypot(mx, my);
    if (mLen > 1) { mx /= mLen; my /= mLen; }

    p.x = Math.max(p.r, Math.min(WORLD_SIZE - p.r, p.x + mx * p.speed * dt));
    p.y = Math.max(p.r, Math.min(WORLD_SIZE - p.r, p.y + my * p.speed * dt));

    let nearest = null;
    let bestDist = 540;
    for (const b of state.bots) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < bestDist) { bestDist = d; nearest = b; }
    }
    if (nearest) {
      p.aimAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    } else if (mLen > 0.1) {
      p.aimAngle = Math.atan2(my, mx);
    }

    p.cooldown = Math.max(0, p.cooldown - dt);
    if ((state.firing || keys[" "]) && p.cooldown <= 0) {
      shoot(p.x, p.y, p.aimAngle, true);
      p.cooldown = 0.22;
    }

    if (state.zone.radius > state.zone.minRadius) {
      state.zone.radius = Math.max(state.zone.minRadius, state.zone.radius - state.zone.shrinkSpeed * dt);
    }

    if (Math.hypot(p.x - state.zone.x, p.y - state.zone.y) > state.zone.radius) {
      p.hp -= 8 * dt;
    }

    for (let i = state.bots.length - 1; i >= 0; i--) {
      const b = state.bots[i];
      b.turnTimer -= dt;
      if (b.turnTimer <= 0) {
        b.dir = Math.random() * Math.PI * 2;
        b.turnTimer = 1 + Math.random() * 2;
      }
      b.x = Math.max(b.r, Math.min(WORLD_SIZE - b.r, b.x + Math.cos(b.dir) * b.speed * dt));
      b.y = Math.max(b.r, Math.min(WORLD_SIZE - b.r, b.y + Math.sin(b.dir) * b.speed * dt));

      const dPlayer = Math.hypot(p.x - b.x, p.y - b.y);
      b.cooldown -= dt;
      if (dPlayer < 420 && b.cooldown <= 0) {
        const ang = Math.atan2(p.y - b.y, p.x - b.x) + (Math.random() - 0.5) * 0.25;
        shoot(b.x, b.y, ang, false);
        b.cooldown = 1.1 + Math.random() * 0.8;
      }

      if (Math.hypot(b.x - state.zone.x, b.y - state.zone.y) > state.zone.radius) {
        b.hp -= 10 * dt;
      }
      if (b.hp <= 0) {
        state.bots.splice(i, 1);
        state.kills += 1;
      }
    }

    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const bl = state.bullets[i];
      bl.x += bl.vx * dt;
      bl.y += bl.vy * dt;
      bl.life -= dt;

      let hit = false;
      if (bl.fromPlayer) {
        for (const b of state.bots) {
          if (Math.hypot(bl.x - b.x, bl.y - b.y) < b.r + 5) { b.hp -= 34; hit = true; break; }
        }
      } else if (Math.hypot(bl.x - p.x, bl.y - p.y) < p.r + 5) {
        p.hp -= 12; hit = true;
      }
      if (hit || bl.life <= 0) state.bullets.splice(i, 1);
    }

    if (p.hp <= 0) { p.hp = 0; state.over = true; state.victory = false; }
    else if (state.bots.length === 0) { state.over = true; state.victory = true; }

    hpEl.textContent = Math.ceil(p.hp);
    aliveEl.textContent = state.bots.length + (p.hp > 0 ? 1 : 0);
    killEl.textContent = state.kills;
  }

  function draw() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const p = state.player;
    const camX = p.x - w / 2;
    const camY = p.y - h / 2;

    ctx.fillStyle = "#16261d";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-camX, -camY);

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_SIZE; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_SIZE); ctx.stroke();
    }
    for (let y = 0; y <= WORLD_SIZE; y += 100) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_SIZE, y); ctx.stroke();
    }

    // Safe zone ring
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(state.zone.x, state.zone.y, state.zone.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Bots
    for (const b of state.bots) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(b.x - 20, b.y - 28, 40, 5);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(b.x - 20, b.y - 28, 40 * Math.max(0, b.hp / 100), 5);
    }

    // Player
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ecfdf5";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(p.aimAngle) * 28, p.y + Math.sin(p.aimAngle) * 28);
    ctx.stroke();

    // Bullets
    for (const bl of state.bullets) {
      ctx.fillStyle = bl.fromPlayer ? "#fde047" : "#fb7185";
      ctx.beginPath(); ctx.arc(bl.x, bl.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();

    // Zone direction indicator if outside
    const distZone = Math.hypot(p.x - state.zone.x, p.y - state.zone.y);
    if (distZone > state.zone.radius) {
      const ang = Math.atan2(state.zone.y - p.y, state.zone.x - p.x);
      ctx.save();
      ctx.translate(w / 2, 95);
      ctx.rotate(ang);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (state.over) {
      ctx.fillStyle = "rgba(2, 6, 23, 0.75)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.victory ? "BOOYAH! VICTORY" : "ELIMINATED", w / 2, h / 2 - 10);
      ctx.font = "18px system-ui, sans-serif";
      ctx.fillText(`Kills: ${state.kills} — Tap Restart`, w / 2, h / 2 + 28);
    }
  }

  requestAnimationFrame(loop);
})();
