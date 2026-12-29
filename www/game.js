(() => {
  const app = document.getElementById("app");
  if (!app) return;

  if (typeof THREE === "undefined") {
    app.innerHTML = `<div style="padding:24px;color:#fff;font-family:system-ui;">Three.js load nahi hua. Internet check karke app restart karein.</div>`;
    return;
  }

  app.innerHTML = `
    <div id="hud" style="position:fixed;top:10px;left:10px;right:10px;display:flex;gap:6px;align-items:center;z-index:20;font-weight:700;font-size:12px;">
      <div style="background:rgba(15,23,42,0.82);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">HP: <span id="hpVal">100</span></div>
      <div style="background:rgba(15,23,42,0.82);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Alive: <span id="aliveVal">6</span></div>
      <div style="background:rgba(15,23,42,0.82);padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);">Kills: <span id="killVal">0</span></div>
      <button id="restartBtn" type="button" style="margin-left:auto;padding:5px 10px;border-radius:8px;border:none;background:#38bdf8;color:#0f172a;font-weight:800;font-size:12px;">Restart</button>
    </div>
    <div id="canvasWrap" style="width:100vw;height:100vh;overflow:hidden;"></div>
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
  const stickBase = document.getElementById("stickBase");
  const stickKnob = document.getElementById("stickKnob");
  const fireBtn = document.getElementById("fireBtn");

  // Scene & Renderer
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 45, 130);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  wrap.appendChild(renderer.domElement);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0x2f4f2f, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.8);
  sun.position.set(25, 45, 20);
  scene.add(sun);

  // Island Ground
  const MAP_SIZE = 90;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new THREE.GridHelper(MAP_SIZE, 30, 0x274c28, 0x2d5a2e);
  grid.position.y = 0.02;
  scene.add(grid);

  // Create 3D Soldier Mesh
  function createSoldier(isPlayer) {
    const group = new THREE.Group();
    const vestColor = isPlayer ? 0x16a34a : 0xdc2626;
    const pantsColor = isPlayer ? 0x1f2937 : 0x374151;
    const skinColor = 0xdcb390;

    // Legs
    const legGeo = new THREE.BoxGeometry(0.32, 0.9, 0.32);
    const legMat = new THREE.MeshStandardMaterial({ color: pantsColor });
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.22, 0.45, 0);
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.22, 0.45, 0);
    group.add(leftLeg, rightLeg);

    // Torso / Tactical Vest
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.0, 0.48),
      new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.7 })
    );
    torso.position.y = 1.4;
    group.add(torso);

    // Head
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: skinColor })
    );
    head.position.y = 2.15;
    group.add(head);

    // Helmet
    const helmet = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.28, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    helmet.position.y = 2.38;
    group.add(helmet);

    // Arms + Gun
    const armGeo = new THREE.BoxGeometry(0.24, 0.75, 0.24);
    const armMat = new THREE.MeshStandardMaterial({ color: vestColor });
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.56, 1.42, 0);
    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.position.set(0.56, 1.42, 0.25);
    rightArm.rotation.x = -Math.PI / 2.2;
    group.add(leftArm, rightArm);

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.18, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6, roughness: 0.3 })
    );
    gun.position.set(0.56, 1.45, 0.75);
    group.add(gun);

    group.userData = { leftLeg, rightLeg, walkPhase: 0 };
    return group;
  }

  // Cover Blocks & Trees
  const coverMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const coverCoords = [
    [-12, -10, 5, 3, 2],
    [14, -8, 3, 3.5, 6],
    [-14, 12, 6, 3, 2.5],
    [12, 14, 4, 3, 4],
    [0, -18, 8, 3.5, 2],
  ];
  for (const [x, z, w, h, d] of coverCoords) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coverMat);
    box.position.set(x, h / 2, z);
    scene.add(box);
  }

  for (let i = 0; i < 18; i++) {
    const tx = (Math.random() - 0.5) * (MAP_SIZE - 14);
    const tz = (Math.random() - 0.5) * (MAP_SIZE - 14);
    if (Math.hypot(tx, tz) < 7) continue;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.38, 2.6, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c4033 })
    );
    trunk.position.set(tx, 1.3, tz);
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 4.2, 7),
      new THREE.MeshStandardMaterial({ color: 0x1e5631 })
    );
    leaves.position.set(tx, 4.1, tz);
    scene.add(trunk, leaves);
  }

  // Safe Zone Ring
  const zoneGeo = new THREE.CylinderGeometry(1, 1, 10, 40, 1, true);
  const zoneMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
  const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
  zoneMesh.position.y = 5;
  scene.add(zoneMesh);

  let playerMesh, state;
  function initGame() {
    if (playerMesh) scene.remove(playerMesh);
    if (state && state.bots) state.bots.forEach((b) => scene.remove(b.mesh));
    if (state && state.bullets) state.bullets.forEach((bl) => scene.remove(bl.mesh));

    playerMesh = createSoldier(true);
    scene.add(playerMesh);

    const bots = [];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const dist = 16 + Math.random() * 12;
      const mesh = createSoldier(false);
      mesh.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      scene.add(mesh);
      bots.push({
        mesh,
        hp: 100,
        speed: 4.5,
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
      zoneRadius: 42,
      bots,
      bullets: [],
      move: { x: 0, y: 0 },
      firing: false,
      facing: 0,
    };
  }
  initGame();

  // Touch joystick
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

  restartBtn.addEventListener("click", initGame);

  function shootBullet(fromPos, dirVec, fromPlayer) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 6, 6),
      new THREE.MeshBasicMaterial({ color: fromPlayer ? 0xfde047 : 0xfb7185 })
    );
    mesh.position.set(fromPos.x, 1.45, fromPos.z).addScaledVector(dirVec, 1.1);
    scene.add(mesh);
    state.bullets.push({
      mesh,
      vel: dirVec.clone().multiplyScalar(32),
      fromPlayer,
      life: 1.4,
    });
  }

  let last = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!state.over) {
      const mx = state.move.x;
      const mz = state.move.y;
      const moving = Math.hypot(mx, mz) > 0.1;

      if (moving) {
        const speed = 9.5;
        playerMesh.position.x = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.x + mx * speed * dt));
        playerMesh.position.z = Math.max(-MAP_SIZE / 2 + 2, Math.min(MAP_SIZE / 2 - 2, playerMesh.position.z + mz * speed * dt));
        playerMesh.userData.walkPhase += dt * 10;
        const swing = Math.sin(playerMesh.userData.walkPhase) * 0.5;
        playerMesh.userData.leftLeg.rotation.x = swing;
        playerMesh.userData.rightLeg.rotation.x = -swing;
      } else {
        playerMesh.userData.leftLeg.rotation.x = 0;
        playerMesh.userData.rightLeg.rotation.x = 0;
      }

      // Auto-aim nearest bot
      let nearest = null;
      let bestDist = 28;
      for (const b of state.bots) {
        const d = playerMesh.position.distanceTo(b.mesh.position);
        if (d < bestDist) { bestDist = d; nearest = b; }
      }
      if (nearest) {
        state.facing = Math.atan2(nearest.mesh.position.x - playerMesh.position.x, nearest.mesh.position.z - playerMesh.position.z);
      } else if (moving) {
        state.facing = Math.atan2(mx, mz);
      }
      playerMesh.rotation.y = state.facing;

      state.cooldown = Math.max(0, state.cooldown - dt);
      if (state.firing && state.cooldown <= 0) {
        const dir = new THREE.Vector3(Math.sin(state.facing), 0, Math.cos(state.facing));
        shootBullet(playerMesh.position, dir, true);
        state.cooldown = 0.22;
      }

      // Zone shrink
      state.zoneRadius = Math.max(8, state.zoneRadius - dt * 0.45);
      zoneMesh.scale.set(state.zoneRadius, 1, state.zoneRadius);
      if (Math.hypot(playerMesh.position.x, playerMesh.position.z) > state.zoneRadius) {
        state.hp -= 6 * dt;
      }

      // Bots AI
      for (let i = state.bots.length - 1; i >= 0; i--) {
        const b = state.bots[i];
        b.turnTimer -= dt;
        if (b.turnTimer <= 0) {
          b.dir = Math.random() * Math.PI * 2;
          b.turnTimer = 1.5 + Math.random() * 2;
        }
        b.mesh.position.x += Math.cos(b.dir) * b.speed * dt;
        b.mesh.position.z += Math.sin(b.dir) * b.speed * dt;
        const toPlayer = new THREE.Vector3().subVectors(playerMesh.position, b.mesh.position);
        const d = toPlayer.length();
        b.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
        b.mesh.userData.walkPhase += dt * 7;
        b.mesh.userData.leftLeg.rotation.x = Math.sin(b.mesh.userData.walkPhase) * 0.35;
        b.mesh.userData.rightLeg.rotation.x = -Math.sin(b.mesh.userData.walkPhase) * 0.35;

        b.cooldown -= dt;
        if (d < 24 && b.cooldown <= 0) {
          shootBullet(b.mesh.position, toPlayer.normalize(), false);
          b.cooldown = 1.5 + Math.random();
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
        if (bl.fromPlayer) {
          for (const b of state.bots) {
            if (bl.mesh.position.distanceTo(new THREE.Vector3(b.mesh.position.x, 1.4, b.mesh.position.z)) < 1.1) {
              b.hp -= 35;
              hit = true;
              break;
            }
          }
        } else if (bl.mesh.position.distanceTo(new THREE.Vector3(playerMesh.position.x, 1.4, playerMesh.position.z)) < 1.0) {
          state.hp -= 8;
          hit = true;
        }
        if (hit || bl.life <= 0) {
          scene.remove(bl.mesh);
          state.bullets.splice(i, 1);
        }
      }

      if (state.hp <= 0) { state.hp = 0; state.over = true; state.victory = false; }
      else if (state.bots.length === 0) { state.over = true; state.victory = true; }

      hpEl.textContent = Math.ceil(state.hp);
      aliveEl.textContent = state.bots.length + (state.hp > 0 ? 1 : 0);
      killEl.textContent = state.kills;
    }

    // Smooth Third-Person Camera follow
    const camTarget = new THREE.Vector3(playerMesh.position.x, 10, playerMesh.position.z + 13);
    camera.position.lerp(camTarget, 0.12);
    camera.lookAt(playerMesh.position.x, 1.5, playerMesh.position.z);

    renderer.render(scene, camera);
  }
  animate(performance.now());
})();
