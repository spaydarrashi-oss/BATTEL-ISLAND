(() => {
  const app = document.getElementById("app");
  if (!app) return;

  if (typeof THREE === "undefined") {
    app.innerHTML = `<div style="padding:24px;color:#fff;font-family:system-ui;">Three.js load nahi hua. Internet check karke app restart karein.</div>`;
    return;
  }

  app.innerHTML = `
    <div id="hud" style="position:fixed;top:10px;left:10px;right:10px;display:flex;gap:6px;align-items:center;z-index:20;font-weight:700;font-size:12px;">
      <div style="background:rgba(15,23,42,0.84);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">HP: <span id="hpVal">100</span></div>
      <div style="background:rgba(15,23,42,0.84);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Alive: <span id="aliveVal">6</span></div>
      <div style="background:rgba(15,23,42,0.84);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Kills: <span id="killVal">0</span></div>
      <button id="restartBtn" type="button" style="margin-left:auto;padding:5px 10px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:800;font-size:12px;">Restart</button>
    </div>

    <div id="overlay" style="display:none;position:fixed;inset:0;background:rgba(2,6,23,0.82);z-index:30;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:20px;">
      <div id="overlayTitle" style="font-size:28px;font-weight:900;color:#facc15;letter-spacing:1px;">WINNER WINNER CHICKEN DINNER!</div>
      <div id="overlaySub" style="font-size:15px;color:#e2e8f0;font-weight:600;">Kills: 0</div>
      <button id="overlayRestart" type="button" style="padding:10px 22px;border-radius:10px;border:none;background:#22c55e;color:#052e16;font-size:15px;font-weight:800;">Play Again</button>
    </div>

    <div id="canvasWrap" style="width:100vw;height:100vh;overflow:hidden;touch-action:none;"></div>

    <div id="stickBase" style="position:fixed;left:22px;bottom:28px;width:118px;height:118px;border-radius:50%;background:rgba(255,255,255,0.14);border:2px solid rgba(255,255,255,0.35);display:flex;align-items:center;justify-content:center;z-index:20;touch-action:none;">
      <div id="stickKnob" style="width:48px;height:48px;border-radius:50%;background:rgba(56,189,248,0.9);"></div>
    </div>

    <button id="fireBtn" type="button" style="position:fixed;right:24px;bottom:36px;width:90px;height:90px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:17px;font-weight:800;z-index:20;touch-action:none;box-shadow:0 6px 20px rgba(239,68,68,0.45);">FIRE</button>
  `;

  const wrap = document.getElementById("canvasWrap");
  const hpEl = document.getElementById("hpVal");
  const aliveEl = document.getElementById("aliveVal");
  const killEl = document.getElementById("killVal");
  const restartBtn = document.getElementById("restartBtn");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlaySub = document.getElementById("overlaySub");
  const overlayRestart = document.getElementById("overlayRestart");
  const stickBase = document.getElementById("stickBase");
  const stickKnob = document.getElementById("stickKnob");
  const fireBtn = document.getElementById("fireBtn");

  // Scene & Renderer
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7cc4e8);
  scene.fog = new THREE.FogExp2(0x7cc4e8, 0.011);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  wrap.appendChild(renderer.domElement);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Lighting
  scene.add(new THREE.HemisphereLight(0xeef8ff, 0x2f4b2b, 0.95));
  const sun = new THREE.DirectionalLight(0xfff5e0, 0.85);
  sun.position.set(30, 50, 25);
  scene.add(sun);

  // Island Ground
  const MAP_SIZE = 100;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x45733b, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Houses (walls + pitched roof + windows) for collision
  const houseColliders = [];
  function createHouse(x, z, w, d, wallColor = 0xd6cfc2, roofColor = 0x7c3f2c) {
    const g = new THREE.Group();
    const h = 3.6;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85 })
    );
    body.position.y = h / 2;
    g.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8 })
    );
    roof.position.y = h + 1.05;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const winMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.14), winMat);
    win1.position.set(-w * 0.22, 2.0, d / 2 + 0.04);
    const win2 = win1.clone();
    win2.position.x = w * 0.22;
    g.add(win1, win2);

    g.position.set(x, 0, z);
    scene.add(g);
    houseColliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  createHouse(-14, -12, 7.5, 6.0, 0xd8d2c5, 0x7a3b2e);
  createHouse(16, -10, 6.5, 7.5, 0xc8c2b6, 0x5c4033);
  createHouse(-17, 15, 8.0, 6.5, 0xd2cbbd, 0x6b3e2e);
  createHouse(15, 16, 7.0, 6.0, 0xc2bcb0, 0x4b5563);
  createHouse(0, -24, 9.0, 6.5, 0xdfd8ca, 0x8b4513);

  // Layered Trees
  for (let i = 0; i < 28; i++) {
    const tx = (Math.random() - 0.5) * (MAP_SIZE - 16);
    const tz = (Math.random() - 0.5) * (MAP_SIZE - 16);
    if (Math.hypot(tx, tz) < 8) continue;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.42, 3.0, 6),
      new THREE.MeshStandardMaterial({ color: 0x5a3e2b })
    );
    trunk.position.set(tx, 1.5, tz);
    scene.add(trunk);

    const c1 = new THREE.Mesh(
      new THREE.ConeGeometry(2.3, 4.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x245d32, roughness: 0.9 })
    );
    c1.position.set(tx, 4.3, tz);
    const c2 = new THREE.Mesh(
      new THREE.ConeGeometry(1.7, 3.4, 7),
      new THREE.MeshStandardMaterial({ color: 0x2f733e, roughness: 0.9 })
    );
    c2.position.set(tx, 6.2, tz);
    scene.add(c1, c2);
  }

  // Safe Zone Ring
  const zoneMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 12, 44, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  zoneMesh.position.y = 6;
  scene.add(zoneMesh);

  // Soldier Rig
  function createSoldier(isPlayer) {
    const group = new THREE.Group();
    const vestColor = isPlayer ? 0x15803d : 0xb91c1c;
    const pantsColor = isPlayer ? 0x1f2937 : 0x3f2d2d;

    const legGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
    const legMat = new THREE.MeshStandardMaterial({ color: pantsColor });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.22, 0.45, 0);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.22, 0.45, 0);
    group.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.0, 0.5),
      new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.7 })
    );
    torso.position.y = 1.4;
    group.add(torso);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xdcb390 })
    );
    head.position.y = 2.15;
    group.add(head);

    const helmet = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.28, 0.58),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
    );
    helmet.position.y = 2.38;
    group.add(helmet);

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.65, roughness: 0.3 })
    );
    gun.position.set(0.52, 1.45, 0.78);
    group.add(gun);

    group.userData = { leftLeg, rightLeg, walkPhase: 0 };
    return group;
  }

  function resolveHouseCollision(pos, radius) {
    for (const h of houseColliders) {
      const closestX = Math.max(h.minX, Math.min(pos.x, h.maxX));
      const closestZ = Math.max(h.minZ, Math.min(pos.z, h.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          pos.z = h.maxZ + radius;
        }
      }
    }
  }

  let playerMesh, state;
  function initGame() {
    if (playerMesh) scene.remove(playerMesh);
    if (state?.bots) state.bots.forEach((b) => scene.remove(b.mesh));
    if (state?.bullets) state.bullets.forEach((bl) => scene.remove(bl.mesh));
    if (state?.medkits) state.medkits.forEach((m) => scene.remove(m.mesh));

    playerMesh = createSoldier(true);
    playerMesh.position.set(0, 0, 4);
    scene.add(playerMesh);

    const medkits = [];
    for (const [mx, mz] of [[-7, -4], [8, 6], [0, -14], [-10, 10]]) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.55, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x052e16 })
      );
      mesh.position.set(mx, 0.35, mz);
      scene.add(mesh);
      medkits.push({ mesh, active: true });
    }

    const bots = [];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const dist = 18 + Math.random() * 14;
      const mesh = createSoldier(false);
      mesh.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      resolveHouseCollision(mesh.position, 1.2);
      scene.add(mesh);
      bots.push({
        mesh,
        hp: 100,
        speed: 4.4,
        cooldown: 1.2 + Math.random(),
        dir: Math.random() * Math.PI * 2,
        turnTimer: 1 + Math.random() * 2,
      });
    }

    state = {
      over: false,
      victory: false,
      hp: 100,
      kills: 0,
      cooldown: 0,
      zoneRadius: 46,
      bots,
      bullets: [],
      medkits,
      move: { x: 0, y: 0 },
      firing: false,
      yaw: 0,
      camPitch: 0.36,
    };

    overlay.style.display = "none";
  }
  initGame();

  // Touch joystick (left)
  let stickId = null;
  let stickCenter = { x: 0, y: 0 };
  const maxRadius = 40;

  function updateStick(cx, cy) {
    let dx = cx - stickCenter.x;
    let dy = cy - stickCenter.y;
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
    const r = stickBase.getBoundingClientRect();
    stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    updateStick(t.clientX, t.clientY);
  }, { passive: false });

  // Touch camera look drag (canvas area)
  let lookId = null;
  let lastLookX = 0;
  let lastLookY = 0;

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
        state.yaw -= dx * 0.0085;
        state.camPitch = Math.max(0.14, Math.min(0.75, state.camPitch + dy * 0.004));
      }
    }
  }, { passive: false });

  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null;
        stickKnob.style.transform = "translate(0px, 0px)";
        state.move.x = 0;
        state.move.y = 0;
      }
      if (t.identifier === lookId) {
        lookId = null;
      }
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

  function shootBullet(fromPos, dirVec, fromPlayer) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 6, 6),
      new THREE.MeshBasicMaterial({ color: fromPlayer ? 0xfde047 : 0xfb7185 })
    );
    mesh.position.set(fromPos.x, 1.45, fromPos.z).addScaledVector(dirVec, 1.1);
    scene.add(mesh);
    state.bullets.push({ mesh, vel: dirVec.clone().multiplyScalar(34), fromPlayer, life: 1.4 });
  }

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!state.over) {
      const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
      const moveDir = new THREE.Vector3()
        .addScaledVector(right, state.move.x)
        .addScaledVector(forward, -state.move.y);

      if (moveDir.lengthSq() > 0.01) {
        moveDir.normalize();
        const speed = 9.8;
        playerMesh.position.addScaledVector(moveDir, speed * dt);
        playerMesh.position.x = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.x));
        playerMesh.position.z = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.z));
        resolveHouseCollision(playerMesh.position, 0.9);

        playerMesh.userData.walkPhase += dt * 11;
        const swing = Math.sin(playerMesh.userData.walkPhase) * 0.55;
        playerMesh.userData.leftLeg.rotation.x = swing;
        playerMesh.userData.rightLeg.rotation.x = -swing;
      } else {
        playerMesh.userData.leftLeg.rotation.x = 0;
        playerMesh.userData.rightLeg.rotation.x = 0;
      }

      // Auto-aim nearest bot if close, else face camera yaw
      let aimYaw = state.yaw;
      let nearest = null;
      let bestDist = 26;
      for (const b of state.bots) {
        const d = playerMesh.position.distanceTo(b.mesh.position);
        if (d < bestDist) { bestDist = d; nearest = b; }
      }
      if (nearest) {
        aimYaw = Math.atan2(nearest.mesh.position.x - playerMesh.position.x, nearest.mesh.position.z - playerMesh.position.z);
      }
      playerMesh.rotation.y = aimYaw;

      // Medkits
      for (const m of state.medkits) {
        if (!m.active) continue;
        m.mesh.rotation.y += dt * 1.6;
        if (playerMesh.position.distanceTo(m.mesh.position) < 2.1 && state.hp < 100) {
          state.hp = Math.min(100, state.hp + 35);
          m.active = false;
          scene.remove(m.mesh);
        }
      }

      state.cooldown = Math.max(0, state.cooldown - dt);
      if (state.firing && state.cooldown <= 0) {
        const dir = new THREE.Vector3(Math.sin(aimYaw), 0, Math.cos(aimYaw));
        shootBullet(playerMesh.position, dir, true);
        state.cooldown = 0.22;
      }

      // Zone shrink
      state.zoneRadius = Math.max(9, state.zoneRadius - dt * 0.35);
      zoneMesh.scale.set(state.zoneRadius, 1, state.zoneRadius);
      if (Math.hypot(playerMesh.position.x, playerMesh.position.z) > state.zoneRadius) {
        state.hp -= 5 * dt;
      }

      // Bots
      for (let i = state.bots.length - 1; i >= 0; i--) {
        const b = state.bots[i];
        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
          b.dir = Math.random() * Math.PI * 2;
          b.turnTimer = 1.5 + Math.random() * 2;
        }
        b.mesh.position.x += Math.cos(b.dir) * b.speed * dt;
        b.mesh.position.z += Math.sin(b.dir) * b.speed * dt;
        resolveHouseCollision(b.mesh.position, 0.9);

        const toPlayer = new THREE.Vector3().subVectors(playerMesh.position, b.mesh.position);
        const d = toPlayer.length();
        b.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        b.mesh.userData.walkPhase += dt * 7;
        b.mesh.userData.leftLeg.rotation.x = Math.sin(b.mesh.userData.walkPhase) * 0.35;
        b.mesh.userData.rightLeg.rotation.x = -Math.sin(b.mesh.userData.walkPhase) * 0.35;

        b.cooldown -= dt;
        if (d < 24 && b.cooldown <= 0) {
          shootBullet(b.mesh.position, toPlayer.normalize(), false);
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
          if (
            bl.mesh.position.x >= h.minX && bl.mesh.position.x <= h.maxX &&
            bl.mesh.position.z >= h.minZ && bl.mesh.position.z <= h.maxZ &&
            bl.mesh.position.y <= 3.7
          ) { hit = true; break; }
        }

        if (!hit) {
          if (bl.fromPlayer) {
            for (const b of state.bots) {
              if (bl.mesh.position.distanceTo(new THREE.Vector3(b.mesh.position.x, 1.4, b.mesh.position.z)) < 1.15) {
                b.hp -= 35; hit = true; break;
              }
            }
          } else if (bl.mesh.position.distanceTo(new THREE.Vector3(playerMesh.position.x, 1.4, playerMesh.position.z)) < 1.0) {
            state.hp -= 7; hit = true;
          }
        }
        if (hit || bl.life <= 0) {
          scene.remove(bl.mesh);
          state.bullets.splice(i, 1);
        }
      }

      if (state.hp <= 0) {
        state.hp = 0;
        state.over = true;
        state.victory = false;
        overlayTitle.textContent = "ELIMINATED";
        overlayTitle.style.color = "#f87171";
        overlaySub.textContent = `Kills: ${state.kills}`;
        overlay.style.display = "flex";
      } else if (state.bots.length === 0) {
        state.over = true;
        state.victory = true;
        overlayTitle.textContent = "WINNER WINNER CHICKEN DINNER!";
        overlayTitle.style.color = "#facc15";
        overlaySub.textContent = `Kills: ${state.kills} — Match Won`;
        overlay.style.display = "flex";
      }

      hpEl.textContent = Math.ceil(state.hp);
      aliveEl.textContent = state.bots.length + (state.hp > 0 ? 1 : 0);
      killEl.textContent = state.kills;
    }

    // Smooth Third-Person Camera with drag yaw/pitch
    const distBack = 11.5;
    const camX = playerMesh.position.x + Math.sin(state.yaw) * distBack * Math.cos(state.camPitch);
    const camZ = playerMesh.position.z + Math.cos(state.yaw) * distBack * Math.cos(state.camPitch);
    const camY = playerMesh.position.y + 2.2 + distBack * Math.sin(state.camPitch);
    camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.14);
    camera.lookAt(playerMesh.position.x, 1.6, playerMesh.position.z);

    renderer.render(scene, camera);
  }
  animate(performance.now());
})();
