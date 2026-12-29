(() => {
  const app = document.getElementById("app");
  if (!app) return;

  if (typeof THREE === "undefined") {
    app.innerHTML = `<div style="padding:24px;color:#fff;font-family:system-ui;">Three.js load nahi hua. Internet check karke app restart karein.</div>`;
    return;
  }

  app.innerHTML = `
    <div id="hud" style="position:fixed;top:10px;left:10px;right:10px;display:flex;gap:6px;align-items:center;z-index:20;font-weight:700;font-size:12px;">
      <div style="background:rgba(15,23,42,0.85);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Alive: <span id="aliveVal">7</span></div>
      <div style="background:rgba(15,23,42,0.85);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Kills: <span id="killVal">0</span></div>
      <div id="statusBadge" style="background:rgba(56,189,248,0.2);color:#7dd3fc;padding:5px 8px;border-radius:8px;border:1px solid rgba(56,189,248,0.4);">DROP</div>
      <button id="restartBtn" type="button" style="margin-left:auto;padding:5px 10px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:800;font-size:12px;">Restart</button>
    </div>

    <!-- Center Aim Crosshair + 4X Scope Ring -->
    <div id="crosshair" style="position:fixed;left:50%;top:50%;width:32px;height:32px;transform:translate(-50%,-50%);pointer-events:none;z-index:22;border-radius:50%;border:1px solid transparent;transition:all 0.15s;">
      <div class="ch-bar" style="position:absolute;left:50%;top:0;width:2px;height:8px;margin-left:-1px;background:#fef08a;"></div>
      <div class="ch-bar" style="position:absolute;left:50%;bottom:0;width:2px;height:8px;margin-left:-1px;background:#fef08a;"></div>
      <div class="ch-bar" style="position:absolute;top:50%;left:0;width:8px;height:2px;margin-top:-1px;background:#fef08a;"></div>
      <div class="ch-bar" style="position:absolute;top:50%;right:0;width:8px;height:2px;margin-top:-1px;background:#fef08a;"></div>
      <div id="chDot" style="position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#ef4444;"></div>
    </div>

    <!-- Health Bar -->
    <div style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:170px;z-index:22;background:rgba(15,23,42,0.88);padding:5px 8px;border-radius:10px;border:1px solid rgba(255,255,255,0.22);">
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-bottom:3px;">
        <span>HP</span><span id="hpVal">100</span>
      </div>
      <div style="width:100%;height:8px;background:#334155;border-radius:6px;overflow:hidden;">
        <div id="hpBar" style="width:100%;height:100%;background:#22c55e;transition:width 0.12s;"></div>
      </div>
    </div>

    <div id="toast" style="position:fixed;top:52px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.9);color:#fde047;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;z-index:25;display:none;"></div>

    <div id="overlay" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,0.84);z-index:35;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:20px;">
      <div id="overlayTitle" style="font-size:28px;font-weight:900;color:#facc15;letter-spacing:1px;">WINNER WINNER CHICKEN DINNER!</div>
      <div id="overlaySub" style="font-size:15px;color:#e2e8f0;font-weight:600;">Kills: 0</div>
      <button id="overlayRestart" type="button" style="padding:10px 22px;border-radius:10px;border:none;background:#22c55e;color:#052e16;font-size:15px;font-weight:800;">Play Again</button>
    </div>

    <div id="canvasWrap" style="width:100vw;height:100vh;overflow:hidden;touch-action:none;"></div>

    <div id="stickBase" style="position:fixed;left:22px;bottom:34px;width:116px;height:116px;border-radius:50%;background:rgba(255,255,255,0.14);border:2px solid rgba(255,255,255,0.35);display:flex;align-items:center;justify-content:center;z-index:20;touch-action:none;">
      <div id="stickKnob" style="width:46px;height:46px;border-radius:50%;background:rgba(56,189,248,0.9);"></div>
    </div>

    <!-- Gun & Scope Controls -->
    <button id="gunBtn" type="button" style="position:fixed;right:24px;bottom:188px;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.25);background:rgba(15,23,42,0.9);color:#fde047;font-size:12px;font-weight:800;z-index:22;touch-action:none;">GUN: PISTOL</button>
    <button id="scopeBtn" type="button" style="position:fixed;right:24px;bottom:146px;padding:8px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.25);background:rgba(15,23,42,0.9);color:#7dd3fc;font-size:12px;font-weight:800;z-index:22;touch-action:none;">SCOPE: 1X</button>
    <button id="fireBtn" type="button" style="position:fixed;right:24px;bottom:38px;width:90px;height:90px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:17px;font-weight:800;z-index:22;touch-action:none;box-shadow:0 6px 20px rgba(239,68,68,0.45);">FIRE</button>
  `;

  const wrap = document.getElementById("canvasWrap");
  const crosshair = document.getElementById("crosshair");
  const chBars = Array.from(document.querySelectorAll(".ch-bar"));
  const chDot = document.getElementById("chDot");
  const hpEl = document.getElementById("hpVal");
  const hpBar = document.getElementById("hpBar");
  const aliveEl = document.getElementById("aliveVal");
  const killEl = document.getElementById("killVal");
  const statusBadge = document.getElementById("statusBadge");
  const toastEl = document.getElementById("toast");
  const gunBtn = document.getElementById("gunBtn");
  const scopeBtn = document.getElementById("scopeBtn");
  const fireBtn = document.getElementById("fireBtn");
  const restartBtn = document.getElementById("restartBtn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlaySub = document.getElementById("overlaySub");
  const overlayRestart = document.getElementById("overlayRestart");
  const stickBase = document.getElementById("stickBase");
  const stickKnob = document.getElementById("stickKnob");

  const GUN_SPECS = {
    PISTOL: { rate: 0.28, dmg: 26, pellets: 1, spread: 0.015, speed: 46, color: 0xfde047 },
    SHOTGUN: { rate: 0.58, dmg: 20, pellets: 4, spread: 0.12, speed: 40, color: 0xfb923c },
    RIFLE: { rate: 0.14, dmg: 22, pellets: 1, spread: 0.025, speed: 54, color: 0x38bdf8 },
  };
  const SCOPES = [
    { label: "1X", fov: 62, size: 32, border: "1px solid transparent" },
    { label: "2X", fov: 42, size: 52, border: "1px dashed rgba(125,211,252,0.75)" },
    { label: "4X", fov: 22, size: 96, border: "2px solid rgba(250,204,21,0.9)" },
  ];

  // Scene & Renderer
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7cc4e8);
  scene.fog = new THREE.FogExp2(0x7cc4e8, 0.0095);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 260);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  wrap.appendChild(renderer.domElement);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  scene.add(new THREE.HemisphereLight(0xeef8ff, 0x2f4b2b, 0.95));
  const sun = new THREE.DirectionalLight(0xfff5e0, 0.85);
  sun.position.set(30, 55, 25);
  scene.add(sun);

  const MAP_SIZE = 110;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x45733b, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Houses
  const houseColliders = [];
  function createHouse(x, z, w, d, wallColor = 0xd6cfc2, roofColor = 0x7c3f2c) {
    const g = new THREE.Group();
    const h = 3.6;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 }));
    body.position.y = h / 2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.2, 4), new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8 }));
    roof.position.y = h + 1.05;
    roof.rotation.y = Math.PI / 4;
    g.add(body, roof);
    g.position.set(x, 0, z);
    scene.add(g);
    houseColliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  createHouse(-14, -12, 7.5, 6.0, 0xd8d2c5, 0x7a3b2e);
  createHouse(16, -10, 6.5, 7.5, 0xc8c2b6, 0x5c4033);
  createHouse(-17, 15, 8.0, 6.5, 0xd2cbbd, 0x6b3e2e);
  createHouse(15, 16, 7.0, 6.0, 0xc2bcb0, 0x4b5563);
  createHouse(0, -25, 9.0, 6.5, 0xdfd8ca, 0x8b4513);

  // Trees
  for (let i = 0; i < 30; i++) {
    const tx = (Math.random() - 0.5) * (MAP_SIZE - 18);
    const tz = (Math.random() - 0.5) * (MAP_SIZE - 18);
    if (Math.hypot(tx, tz) < 8) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x5a3e2b }));
    trunk.position.set(tx, 1.5, tz);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.2, 7), new THREE.MeshStandardMaterial({ color: 0x245d32 }));
    c1.position.set(tx, 4.3, tz);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.4, 7), new THREE.MeshStandardMaterial({ color: 0x2f733e }));
    c2.position.set(tx, 6.2, tz);
    scene.add(trunk, c1, c2);
  }

  // Safe Zone
  const zoneMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 14, 44, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
  );
  zoneMesh.position.y = 7;
  scene.add(zoneMesh);

  function createSoldier(role) {
    const group = new THREE.Group();
    const vestColor = role === "player" ? 0x15803d : (role === "mate" ? 0x2563eb : 0xb91c1c);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.32), legMat);
    leftLeg.position.set(-0.22, 0.45, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.32), legMat);
    rightLeg.position.set(0.22, 0.45, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.7 }));
    torso.position.y = 1.4;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xdcb390 }));
    head.position.y = 2.15;

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.58), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    helmet.position.y = 2.38;

    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.05), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 }));
    gun.position.set(0.52, 1.45, 0.78);

    group.add(leftLeg, rightLeg, torso, head, helmet, gun);
    group.userData = { leftLeg, rightLeg, walkPhase: 0 };
    return group;
  }

  function createParachute() {
    const g = new THREE.Group();
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf97316, side: THREE.DoubleSide })
    );
    canopy.position.y = 5.4;
    g.add(canopy);
    return g;
  }

  function resolveHouseCollision(pos, radius) {
    for (const h of houseColliders) {
      const cx = Math.max(h.minX, Math.min(pos.x, h.maxX));
      const cz = Math.max(h.minZ, Math.min(pos.z, h.maxZ));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist > 0.0001) {
          pos.x += (dx / dist) * (radius - dist);
          pos.z += (dz / dist) * (radius - dist);
        } else {
          pos.z = h.maxZ + radius;
        }
      }
    }
  }

  let toastTimer = 0;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.style.display = "block";
    toastTimer = 1.8;
  }

  function applyScopeUI(locked = false) {
    const sc = SCOPES[state.scopeIndex];
    scopeBtn.textContent = `SCOPE: ${sc.label}`;
    crosshair.style.width = `${sc.size}px`;
    crosshair.style.height = `${sc.size}px`;
    crosshair.style.border = locked ? "2px solid #ef4444" : sc.border;
    const barColor = locked ? "#ef4444" : "#fef08a";
    chBars.forEach((b) => { b.style.background = barColor; });
    chDot.style.background = locked ? "#22c55e" : "#ef4444";
  }

  let playerMesh, chuteMesh, mateMesh, state;
  function initGame() {
    if (playerMesh) scene.remove(playerMesh);
    if (mateMesh) scene.remove(mateMesh);
    if (state?.bots) state.bots.forEach((b) => scene.remove(b.mesh));
    if (state?.bullets) state.bullets.forEach((bl) => scene.remove(bl.mesh));
    if (state?.pickups) state.pickups.forEach((p) => scene.remove(p.mesh));

    playerMesh = createSoldier("player");
    playerMesh.position.set(0, 26, 6);
    chuteMesh = createParachute();
    playerMesh.add(chuteMesh);
    scene.add(playerMesh);

    mateMesh = createSoldier("mate");
    mateMesh.position.set(3.5, 26, 8);
    mateMesh.add(createParachute());
    scene.add(mateMesh);

    const lootSpots = [
      [-6, 2, "SHOTGUN"],
      [6, -3, "RIFLE"],
      [-12, -9, "RIFLE"],
      [14, -7, "SHOTGUN"],
      [-14, 12, "MEDKIT"],
      [13, 13, "MEDKIT"],
      [0, -21, "RIFLE"],
      [4, 10, "MEDKIT"],
    ];

    const pickups = lootSpots.map(([x, z, type]) => {
      const color = type === "MEDKIT" ? 0x22c55e : (type === "SHOTGUN" ? 0xf97316 : 0x38bdf8);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.75), new THREE.MeshStandardMaterial({ color }));
      mesh.position.set(x, 0.35, z);
      scene.add(mesh);
      return { x, z, type, active: true, mesh };
    });

    const bots = [];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const dist = 20 + Math.random() * 14;
      const mesh = createSoldier("enemy");
      mesh.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      resolveHouseCollision(mesh.position, 1.0);
      scene.add(mesh);
      bots.push({
        mesh,
        hp: 100,
        speed: 4.3,
        cooldown: 1.3 + Math.random(),
        dir: Math.random() * Math.PI * 2,
        turnTimer: 1.5 + Math.random() * 2,
      });
    }

    state = {
      over: false,
      dropping: true,
      hp: 100,
      kills: 0,
      mateHp: 100,
      mateCooldown: 0,
      cooldown: 0,
      zoneRadius: 50,
      inventory: ["PISTOL"],
      gunIndex: 0,
      scopeIndex: 0,
      yaw: 0,
      camPitch: 0.34,
      move: { x: 0, y: 0 },
      firing: false,
      bots,
      bullets: [],
      pickups,
    };

    camera.fov = SCOPES[0].fov;
    camera.updateProjectionMatrix();
    applyScopeUI(false);
    gunBtn.textContent = "GUN: PISTOL";
    statusBadge.textContent = "DROP";
    overlay.style.display = "none";
    showToast("Parachute landing... zameen par guns loot karein!");
  }
  initGame();

  // Gun swap (touch + click)
  let lastGunToggle = 0;
  function toggleGun(e) {
    if (e) e.preventDefault();
    const now = performance.now();
    if (now - lastGunToggle < 220) return;
    lastGunToggle = now;
    if (!state.inventory.length) return;
    state.gunIndex = (state.gunIndex + 1) % state.inventory.length;
    const g = state.inventory[state.gunIndex];
    gunBtn.textContent = `GUN: ${g}`;
    showToast(`Equipped ${g}`);
  }
  gunBtn.addEventListener("touchstart", toggleGun, { passive: false });
  gunBtn.addEventListener("click", toggleGun);

  // Scope toggle (touch + click)
  let lastScopeToggle = 0;
  function toggleScope(e) {
    if (e) e.preventDefault();
    const now = performance.now();
    if (now - lastScopeToggle < 220) return;
    lastScopeToggle = now;
    state.scopeIndex = (state.scopeIndex + 1) % SCOPES.length;
    applyScopeUI(false);
    showToast(`Scope: ${SCOPES[state.scopeIndex].label}`);
  }
  scopeBtn.addEventListener("touchstart", toggleScope, { passive: false });
  scopeBtn.addEventListener("click", toggleScope);

  // Joystick
  let stickId = null, stickCenter = { x: 0, y: 0 };
  const maxRadius = 40;
  function updateStick(cx, cy) {
    let dx = cx - stickCenter.x, dy = cy - stickCenter.y;
    const d = Math.hypot(dx, dy);
    if (d > maxRadius) { dx = (dx / d) * maxRadius; dy = (dy / d) * maxRadius; }
    stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    state.move.x = d > 6 ? dx / maxRadius : 0;
    state.move.y = d > 6 ? dy / maxRadius : 0;
  }

  stickBase.addEventListener("touchstart", (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    stickId = t.identifier;
    const r = stickBase.getBoundingClientRect();
    stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    updateStick(t.clientX, t.clientY);
  }, { passive: false });

  // Camera drag look
  let lookId = null, lastLookX = 0, lastLookY = 0;
  wrap.addEventListener("touchstart", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier !== stickId && lookId === null) {
        lookId = t.identifier;
        lastLookX = t.clientX;
        lastLookY = t.clientY;
      }
    }
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        e.preventDefault();
        updateStick(t.clientX, t.clientY);
      } else if (t.identifier === lookId) {
        const dx = t.clientX - lastLookX;
        const dy = t.clientY - lastLookY;
        lastLookX = t.clientX;
        lastLookY = t.clientY;
        const sens = state.scopeIndex === 2 ? 0.004 : (state.scopeIndex === 1 ? 0.006 : 0.0085);
        state.yaw -= dx * sens;
        state.camPitch = Math.max(0.12, Math.min(0.75, state.camPitch + dy * 0.004));
      }
    }
  }, { passive: false });

  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) { stickId = null; stickKnob.style.transform = "translate(0px,0px)"; state.move.x = 0; state.move.y = 0; }
      if (t.identifier === lookId) lookId = null;
    }
  }
  window.addEventListener("touchend", onTouchEnd);
  window.addEventListener("touchcancel", onTouchEnd);

  fireBtn.addEventListener("touchstart", (e) => { e.preventDefault(); state.firing = true; }, { passive: false });
  fireBtn.addEventListener("touchend", () => { state.firing = false; });
  fireBtn.addEventListener("touchcancel", () => { state.firing = false; });
  fireBtn.addEventListener("mousedown", () => { state.firing = true; });
  window.addEventListener("mouseup", () => { state.firing = false; });

  restartBtn.addEventListener("click", initGame);
  overlayRestart.addEventListener("click", initGame);

  function shootBullet(fromPos, dirVec, owner, spec) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 6, 6),
      new THREE.MeshBasicMaterial({ color: spec.color })
    );
    const spreadYaw = (Math.random() - 0.5) * spec.spread;
    const d = dirVec.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadYaw).normalize();
    mesh.position.set(fromPos.x, 1.48, fromPos.z).addScaledVector(d, 1.15);
    scene.add(mesh);
    state.bullets.push({ mesh, vel: d.multiplyScalar(spec.speed), owner, dmg: spec.dmg, life: 1.4 });
  }

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.style.display = "none";
    }

    // Smooth Scope FOV transition
    const targetFov = SCOPES[state.scopeIndex].fov;
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov += (targetFov - camera.fov) * 0.25;
      camera.updateProjectionMatrix();
    }

    // 4X Scope: find nearest enemy bot to zoom & lock onto
    let focusBot = null;
    if (state.scopeIndex === 2 && !state.dropping && !state.over && state.bots.length > 0) {
      let best = 55;
      for (const b of state.bots) {
        const d = playerMesh.position.distanceTo(b.mesh.position);
        if (d < best) { best = d; focusBot = b; }
      }
      if (focusBot) {
        const dx = focusBot.mesh.position.x - playerMesh.position.x;
        const dz = focusBot.mesh.position.z - playerMesh.position.z;
        state.yaw = Math.atan2(-dx, -dz);
      }
    }
    applyScopeUI(Boolean(focusBot));

    if (!state.over) {
      // Parachute drop
      if (state.dropping) {
        playerMesh.position.y = Math.max(0, playerMesh.position.y - 12 * dt);
        mateMesh.position.y = Math.max(0, mateMesh.position.y - 12 * dt);
        if (playerMesh.position.y <= 0.01) {
          state.dropping = false;
          statusBadge.textContent = "LIVE";
          if (chuteMesh) playerMesh.remove(chuteMesh);
          mateMesh.children.forEach((c, idx) => { if (idx >= 6) mateMesh.remove(c); });
          showToast("Landed! Guns loot karein aur enemy squad ko khatam karein.");
        }
      }

      // Movement along camera yaw
      const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
      const moveDir = new THREE.Vector3().addScaledVector(right, state.move.x).addScaledVector(forward, -state.move.y);

      if (moveDir.lengthSq() > 0.01) {
        moveDir.normalize();
        playerMesh.position.addScaledVector(moveDir, 10.2 * dt);
        playerMesh.position.x = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.x));
        playerMesh.position.z = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.z));
        resolveHouseCollision(playerMesh.position, 0.9);
        playerMesh.userData.walkPhase += dt * 11;
        const sw = Math.sin(playerMesh.userData.walkPhase) * 0.55;
        playerMesh.userData.leftLeg.rotation.x = sw;
        playerMesh.userData.rightLeg.rotation.x = -sw;
      }

      // Aim direction (locked onto 4X bot if found, else camera forward)
      const aimDir = focusBot
        ? new THREE.Vector3(focusBot.mesh.position.x - playerMesh.position.x, 0, focusBot.mesh.position.z - playerMesh.position.z).normalize()
        : new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
      playerMesh.rotation.y = Math.atan2(aimDir.x, aimDir.z);

      // Ground loot pickup
      if (!state.dropping) {
        for (const p of state.pickups) {
          if (!p.active) continue;
          p.mesh.rotation.y += dt * 2;
          if (Math.hypot(playerMesh.position.x - p.x, playerMesh.position.z - p.z) < 3.2) {
            p.active = false;
            scene.remove(p.mesh);
            if (p.type === "MEDKIT") {
              state.hp = Math.min(100, state.hp + 35);
              showToast("+35 HP Medkit looted");
            } else {
              if (!state.inventory.includes(p.type)) state.inventory.push(p.type);
              state.gunIndex = state.inventory.indexOf(p.type);
              gunBtn.textContent = `GUN: ${p.type}`;
              showToast(`Looted ${p.type}! Tap GUN to switch.`);
            }
          }
        }
      }

      // Fire weapon
      const activeGun = state.inventory[state.gunIndex] || "PISTOL";
      const spec = GUN_SPECS[activeGun];
      state.cooldown = Math.max(0, state.cooldown - dt);
      if (!state.dropping && state.firing && state.cooldown <= 0) {
        for (let i = 0; i < spec.pellets; i++) shootBullet(playerMesh.position, aimDir, "player", spec);
        state.cooldown = spec.rate;
      }

      // Teammate AI
      if (state.mateHp > 0 && !state.dropping) {
        const toPlayer = new THREE.Vector3().subVectors(playerMesh.position, mateMesh.position);
        if (toPlayer.length() > 6.5) {
          toPlayer.y = 0;
          toPlayer.normalize();
          mateMesh.position.addScaledVector(toPlayer, 7.5 * dt);
          resolveHouseCollision(mateMesh.position, 0.9);
        }
        state.mateCooldown = Math.max(0, state.mateCooldown - dt);
        for (const b of state.bots) {
          const d = mateMesh.position.distanceTo(b.mesh.position);
          if (d < 24 && state.mateCooldown <= 0) {
            const dir = new THREE.Vector3().subVectors(b.mesh.position, mateMesh.position).setY(0).normalize();
            mateMesh.rotation.y = Math.atan2(dir.x, dir.z);
            shootBullet(mateMesh.position, dir, "mate", GUN_SPECS.RIFLE);
            state.mateCooldown = 0.55;
            break;
          }
        }
      }

      // Zone
      state.zoneRadius = Math.max(10, state.zoneRadius - dt * 0.3);
      zoneMesh.scale.set(state.zoneRadius, 1, state.zoneRadius);
      if (!state.dropping && Math.hypot(playerMesh.position.x, playerMesh.position.z) > state.zoneRadius) {
        state.hp -= 5 * dt;
      }

      // Bots
      for (let i = state.bots.length - 1; i >= 0; i--) {
        const b = state.bots[i];
        b.turnTimer -= dt;
        if (b.turnTimer <= 0) { b.dir = Math.random() * Math.PI * 2; b.turnTimer = 1.5 + Math.random() * 2; }
        if (!state.dropping) {
          b.mesh.position.x += Math.cos(b.dir) * b.speed * dt;
          b.mesh.position.z += Math.sin(b.dir) * b.speed * dt;
          resolveHouseCollision(b.mesh.position, 0.9);
        }
        const toP = new THREE.Vector3().subVectors(playerMesh.position, b.mesh.position);
        const d = toP.length();
        b.mesh.rotation.y = Math.atan2(toP.x, toP.z);
        b.cooldown -= dt;
        if (!state.dropping && d < 25 && b.cooldown <= 0) {
          shootBullet(b.mesh.position, toP.setY(0).normalize(), "enemy", { rate: 1.5, dmg: 6, pellets: 1, spread: 0.08, speed: 30, color: 0xfb7185 });
          b.cooldown = 1.6 + Math.random();
        }
        if (b.hp <= 0) {
          scene.remove(b.mesh);
          state.bots.splice(i, 1);
          state.kills += 1;
        }
      }

      // Bullets
      for (let i = state.bullets.length - 1; i >= 0; i--) {
        const bl = state.bullets[i];
        bl.mesh.position.addScaledVector(bl.vel, dt);
        bl.life -= dt;
        let hit = false;

        for (const h of houseColliders) {
          if (bl.mesh.position.x >= h.minX && bl.mesh.position.x <= h.maxX && bl.mesh.position.z >= h.minZ && bl.mesh.position.z <= h.maxZ && bl.mesh.position.y <= 3.7) {
            hit = true; break;
          }
        }
        if (!hit) {
          if (bl.owner === "player" || bl.owner === "mate") {
            for (const b of state.bots) {
              if (bl.mesh.position.distanceTo(new THREE.Vector3(b.mesh.position.x, 1.45, b.mesh.position.z)) < 1.25) {
                b.hp -= bl.dmg; hit = true; break;
              }
            }
          } else {
            if (bl.mesh.position.distanceTo(new THREE.Vector3(playerMesh.position.x, 1.45, playerMesh.position.z)) < 1.05) {
              state.hp -= bl.dmg; hit = true;
            } else if (state.mateHp > 0 && bl.mesh.position.distanceTo(new THREE.Vector3(mateMesh.position.x, 1.45, mateMesh.position.z)) < 1.05) {
              state.mateHp -= bl.dmg; hit = true;
            }
          }
        }
        if (hit || bl.life <= 0) { scene.remove(bl.mesh); state.bullets.splice(i, 1); }
      }

      // Win / Loss
      if (state.hp <= 0) {
        state.hp = 0; state.over = true;
        overlayTitle.textContent = "ELIMINATED";
        overlayTitle.style.color = "#f87171";
        overlaySub.textContent = `Kills: ${state.kills}`;
        overlay.style.display = "flex";
      } else if (state.bots.length === 0) {
        state.over = true;
        overlayTitle.textContent = "WINNER WINNER CHICKEN DINNER!";
        overlayTitle.style.color = "#facc15";
        overlaySub.textContent = `Kills: ${state.kills} — Squad Victory`;
        overlay.style.display = "flex";
      }

      const hpPct = Math.max(0, Math.min(100, state.hp));
      hpEl.textContent = Math.ceil(hpPct);
      hpBar.style.width = `${hpPct}%`;
      hpBar.style.background = hpPct > 50 ? "#22c55e" : (hpPct > 25 ? "#f59e0b" : "#ef4444");
      aliveEl.textContent = state.bots.length + (state.mateHp > 0 ? 1 : 0) + (state.hp > 0 ? 1 : 0);
      killEl.textContent = state.kills;
    }

    // Hide own soldier in 4X scope so head doesn't block view
    playerMesh.visible = state.scopeIndex !== 2;

    // Camera over-shoulder third-person (or 4X enemy zoom)
    const distBack = state.scopeIndex === 2 ? 2.6 : (state.scopeIndex === 1 ? 8.5 : 11.2);
    const camX = playerMesh.position.x + Math.sin(state.yaw) * distBack * Math.cos(state.camPitch);
    const camZ = playerMesh.position.z + Math.cos(state.yaw) * distBack * Math.cos(state.camPitch);
    const camY = playerMesh.position.y + (state.scopeIndex === 2 ? 1.85 : 2.3) + distBack * Math.sin(state.camPitch);
    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.18);

    const lookTarget = focusBot
      ? new THREE.Vector3(focusBot.mesh.position.x, 1.55, focusBot.mesh.position.z)
      : new THREE.Vector3(
          playerMesh.position.x - Math.sin(state.yaw) * 4,
          playerMesh.position.y + 1.65,
          playerMesh.position.z - Math.cos(state.yaw) * 4
        );
    camera.lookAt(lookTarget);

    renderer.render(scene, camera);
  }
  animate(performance.now());
})();
