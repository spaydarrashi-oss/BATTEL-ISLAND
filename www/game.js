(() => {
  const app = document.getElementById("app");
  if (!app) return;

  app.innerHTML = `
    <div id="hud" style="position:fixed;top:12px;left:12px;right:12px;display:flex;gap:8px;align-items:center;z-index:20;font-weight:700;font-size:13px;flex-wrap:wrap;">
      <div style="background:rgba(15,23,42,0.85);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">HP: <span id="hpVal">100</span></div>
      <div style="background:rgba(15,23,42,0.85);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">Alive: <span id="aliveVal">8</span></div>
      <div style="background:rgba(15,23,42,0.85);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);">Kills: <span id="killVal">0</span></div>
      <div style="background:rgba(15,23,42,0.85);padding:6px 10px;border-radius:8px;border:1px solid rgba(250,204,21,0.45);color:#fde047;" id="gunVal">PISTOL</div>
      <button id="soundBtn" type="button" style="margin-left:auto;padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:rgba(15,23,42,0.85);color:#f8fafc;font-weight:700;">SFX: ON</button>
      <button id="restartBtn" type="button" style="padding:6px 12px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:800;">Restart</button>
    </div>
    <canvas id="gameCanvas" style="display:block;width:100vw;height:100vh;"></canvas>
    <div id="stickBase" style="position:fixed;left:24px;bottom:28px;width:124px;height:124px;border-radius:50%;background:rgba(255,255,255,0.14);border:2px solid rgba(255,255,255,0.35);display:flex;align-items:center;justify-content:center;z-index:20;touch-action:none;">
      <div id="stickKnob" style="width:52px;height:52px;border-radius:50%;background:rgba(56,189,248,0.9);"></div>
    </div>
    <button id="fireBtn" type="button" style="position:fixed;right:28px;bottom:38px;width:94px;height:94px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:18px;font-weight:800;z-index:20;touch-action:none;box-shadow:0 6px 20px rgba(239,68,68,0.45);">FIRE</button>
  `;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hpEl = document.getElementById("hpVal");
  const aliveEl = document.getElementById("aliveVal");
  const killEl = document.getElementById("killVal");
  const gunEl = document.getElementById("gunVal");
  const soundBtn = document.getElementById("soundBtn");
  const restartBtn = document.getElementById("restartBtn");
  const stickBase = document.getElementById("stickBase");
  const stickKnob = document.getElementById("stickKnob");
  const fireBtn = document.getElementById("fireBtn");

  const WORLD_SIZE = 2000;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let soundOn = true;
  let audioCtx = null;

  function playTone(freq, duration, type = "sine", vol = 0.08) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), audioCtx.currentTime + duration);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "SFX: ON" : "SFX: OFF";
  });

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
    const cx = WORLD_SIZE / 2;
    const cy = WORLD_SIZE / 2;

    const obstacles = [
      { x: cx - 260, y: cy - 220, w: 140, h: 70 },
      { x: cx + 140, y: cy - 240, w: 80, h: 150 },
      { x: cx - 280, y: cy + 160, w: 90, h: 140 },
      { x: cx + 170, y: cy + 150, w: 150, h: 75 },
      { x: cx - 540, y: cy - 80, w: 110, h: 160 },
      { x: cx + 440, y: cy - 90, w: 110, h: 160 },
      { x: cx - 90, y: cy - 520, w: 180, h: 90 },
      { x: cx - 90, y: cy + 440, w: 180, h: 90 },
    ];

    const trees = [];
    for (let i = 0; i < 24; i++) {
      trees.push({
        x: 160 + Math.random() * (WORLD_SIZE - 320),
        y: 160 + Math.random() * (WORLD_SIZE - 320),
        r: 26 + Math.random() * 14,
      });
    }

    const loots = [
      { x: cx - 120, y: cy - 60, type: "medkit" },
      { x: cx + 110, y: cy + 40, type: "shotgun" },
      { x: cx - 350, y: cy + 280, type: "rifle" },
      { x: cx + 340, y: cy - 280, type: "medkit" },
      { x: cx + 320, y: cy + 310, type: "medkit" },
      { x: cx - 330, y: cy - 310, type: "shotgun" },
      { x: cx, y: cy - 360, type: "rifle" },
      { x: cx, y: cy + 340, type: "medkit" },
    ];

    const bots = [];
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const dist = 420 + Math.random() * 340;
      bots.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        r: 18,
        hp: 100,
        speed: 105,
        cooldown: 1.0 + Math.random() * 1.0,
        dir: Math.random() * Math.PI * 2,
        turnTimer: 1 + Math.random() * 2,
      });
    }

    state = {
      over: false,
      victory: false,
      kills: 0,
      banner: "",
      bannerTimer: 0,
      zone: {
        x: cx,
        y: cy,
        radius: 960,
        minRadius: 150,
        shrinkSpeed: 5.5,
      },
      player: {
        x: cx,
        y: cy,
        r: 18,
        hp: 100,
        speed: 225,
        aimAngle: -Math.PI / 2,
        cooldown: 0,
        weapon: "PISTOL",
      },
      obstacles,
      trees,
      loots,
      bullets: [],
      bots,
      move: { x: 0, y: 0 },
      firing: false,
    };
    gunEl.textContent = "PISTOL";
  }
  initGame();

  function resolveCircleRect(entity, rect) {
    const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const dist = Math.hypot(dx, dy);
    if (dist < entity.r && dist > 0) {
      const overlap = entity.r - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
    }
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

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

  fireBtn.addEventListener("touchstart", (e) => { e.preventDefault(); state.firing = true; }, { passive: false });
  fireBtn.addEventListener("touchend", () => { state.firing = false; });
  fireBtn.addEventListener("touchcancel", () => { state.firing = false; });
  fireBtn.addEventListener("mousedown", () => { state.firing = true; });
  window.addEventListener("mouseup", () => { state.firing = false; });

  const keys = {};
  window.addEventListener("keydown", (e) => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  restartBtn.addEventListener("click", initGame);

  function fireWeapon(x, y, angle, fromPlayer, weapon = "PISTOL") {
    if (fromPlayer && weapon === "SHOTGUN") {
      for (const offset of [-0.16, 0, 0.16]) {
        state.bullets.push({
          x: x + Math.cos(angle + offset) * 24,
          y: y + Math.sin(angle + offset) * 24,
          vx: Math.cos(angle + offset) * 540,
          vy: Math.sin(angle + offset) * 540,
          dmg: 26,
          fromPlayer,
          life: 0.75,
        });
      }
      playTone(180, 0.12, "sawtooth", 0.09);
    } else {
      state.bullets.push({
        x: x + Math.cos(angle) * 24,
        y: y + Math.sin(angle) * 24,
        vx: Math.cos(angle) * 580,
        vy: Math.sin(angle) * 580,
        dmg: fromPlayer ? (weapon === "RIFLE" ? 28 : 34) : 10,
        fromPlayer,
        life: 1.2,
      });
      if (fromPlayer) playTone(weapon === "RIFLE" ? 420 : 320, 0.07, "square", 0.06);
    }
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

    if (state.bannerTimer > 0) state.bannerTimer -= dt;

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
    for (const obs of state.obstacles) resolveCircleRect(p, obs);

    // Loot pickups
    for (let i = state.loots.length - 1; i >= 0; i--) {
      const l = state.loots[i];
      if (Math.hypot(p.x - l.x, p.y - l.y) < p.r + 18) {
        if (l.type === "medkit") {
          p.hp = Math.min(100, p.hp + 35);
          state.banner = "+35 HP MEDKIT";
        } else if (l.type === "shotgun") {
          p.weapon = "SHOTGUN";
          gunEl.textContent = "SHOTGUN";
          state.banner = "EQUIPPED SHOTGUN";
        } else if (l.type === "rifle") {
          p.weapon = "RIFLE";
          gunEl.textContent = "RIFLE";
          state.banner = "EQUIPPED RAPID RIFLE";
        }
        state.bannerTimer = 1.6;
        playTone(680, 0.14, "triangle", 0.09);
        state.loots.splice(i, 1);
      }
    }

    // Auto-aim nearest bot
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
      fireWeapon(p.x, p.y, p.aimAngle, true, p.weapon);
      p.cooldown = p.weapon === "RIFLE" ? 0.13 : (p.weapon === "SHOTGUN" ? 0.45 : 0.24);
    }

    if (state.zone.radius > state.zone.minRadius) {
      state.zone.radius = Math.max(state.zone.minRadius, state.zone.radius - state.zone.shrinkSpeed * dt);
    }

    if (Math.hypot(p.x - state.zone.x, p.y - state.zone.y) > state.zone.radius) {
      p.hp -= 8 * dt;
    }

    // Bots AI
    for (let i = state.bots.length - 1; i >= 0; i--) {
      const b = state.bots[i];
      b.turnTimer -= dt;
      if (b.turnTimer <= 0) {
        // Move toward zone if outside, else wander
        const distZ = Math.hypot(b.x - state.zone.x, b.y - state.zone.y);
        if (distZ > state.zone.radius * 0.85) {
          b.dir = Math.atan2(state.zone.y - b.y, state.zone.x - b.x);
        } else {
          b.dir = Math.random() * Math.PI * 2;
        }
        b.turnTimer = 1 + Math.random() * 2;
      }
      b.x = Math.max(b.r, Math.min(WORLD_SIZE - b.r, b.x + Math.cos(b.dir) * b.speed * dt));
      b.y = Math.max(b.r, Math.min(WORLD_SIZE - b.r, b.y + Math.sin(b.dir) * b.speed * dt));
      for (const obs of state.obstacles) resolveCircleRect(b, obs);

      const dPlayer = Math.hypot(p.x - b.x, p.y - b.y);
      b.cooldown -= dt;
      if (dPlayer < 410 && b.cooldown <= 0) {
        const ang = Math.atan2(p.y - b.y, p.x - b.x) + (Math.random() - 0.5) * 0.3;
        fireWeapon(b.x, b.y, ang, false);
        b.cooldown = 1.25 + Math.random() * 0.8;
      }

      if (Math.hypot(b.x - state.zone.x, b.y - state.zone.y) > state.zone.radius) {
        b.hp -= 10 * dt;
      }
      if (b.hp <= 0) {
        state.loots.push({ x: b.x, y: b.y, type: "medkit" });
        state.bots.splice(i, 1);
        state.kills += 1;
        state.banner = `ELIMINATED BOT (${state.kills} KILLS)`;
        state.bannerTimer = 1.5;
        playTone(520, 0.18, "sawtooth", 0.08);
      }
    }

    // Bullets
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const bl = state.bullets[i];
      bl.x += bl.vx * dt;
      bl.y += bl.vy * dt;
      bl.life -= dt;

      let hit = false;
      for (const obs of state.obstacles) {
        if (pointInRect(bl.x, bl.y, obs)) { hit = true; break; }
      }

      if (!hit) {
        if (bl.fromPlayer) {
          for (const b of state.bots) {
            if (Math.hypot(bl.x - b.x, bl.y - b.y) < b.r + 5) {
              b.hp -= bl.dmg;
              hit = true;
              break;
            }
          }
        } else if (Math.hypot(bl.x - p.x, bl.y - p.y) < p.r + 5) {
          p.hp -= bl.dmg;
          hit = true;
        }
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

    ctx.fillStyle = "#16291e";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Island border & grid
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_SIZE; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_SIZE); ctx.stroke();
    }
    for (let y = 0; y <= WORLD_SIZE; y += 100) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_SIZE, y); ctx.stroke();
    }
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

    // Loots
    for (const l of state.loots) {
      ctx.fillStyle = l.type === "medkit" ? "#10b981" : (l.type === "shotgun" ? "#f59e0b" : "#38bdf8");
      ctx.beginPath(); ctx.arc(l.x, l.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(l.type === "medkit" ? "+" : (l.type === "shotgun" ? "S" : "R"), l.x, l.y + 1);
    }

    // Cover buildings/blocks
    for (const obs of state.obstacles) {
      ctx.fillStyle = "#475569";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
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

    // Trees canopy (semi-transparent cover)
    for (const t of state.trees) {
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    }

    // Bullets
    for (const bl of state.bullets) {
      ctx.fillStyle = bl.fromPlayer ? "#fde047" : "#fb7185";
      ctx.beginPath(); ctx.arc(bl.x, bl.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();

    // Minimap (top-right below HUD)
    const mapSize = 104;
    const mapX = w - mapSize - 14;
    const mapY = 66;
    const scale = mapSize / WORLD_SIZE;

    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(mapX, mapY, mapSize, mapSize);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mapX, mapY, mapSize, mapSize);

    // Zone on minimap
    ctx.strokeStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(mapX + state.zone.x * scale, mapY + state.zone.y * scale, state.zone.radius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Bots on minimap
    ctx.fillStyle = "#ef4444";
    for (const b of state.bots) {
      ctx.beginPath();
      ctx.arc(mapX + b.x * scale, mapY + b.y * scale, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player on minimap
    ctx.fillStyle = "#22c55e";
    ctx.beginPath();
    ctx.arc(mapX + p.x * scale, mapY + p.y * scale, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Pickup / Kill banner
    if (state.bannerTimer > 0) {
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.banner, w / 2, 108);
    }

    if (state.over) {
      ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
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
