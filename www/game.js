(() => {
  const app = document.getElementById("app");
  if (!app) return;

  app.innerHTML = `
    <!-- PUBG Style HUD -->
    <div id="hud" style="position:fixed;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;z-index:25;font-family:'Trebuchet MS', sans-serif;pointer-events:none;">
      <div style="display:flex;gap:6px;pointer-events:auto;">
        <div style="background:rgba(20,24,30,0.88);padding:5px 9px;border-radius:4px;border:1px solid #eab308;color:#fef08a;font-size:11px;font-weight:bold;">ALIVE: <span id="aliveVal" style="color:#fff;">8</span></div>
        <div style="background:rgba(20,24,30,0.88);padding:5px 9px;border-radius:4px;border:1px solid #ef4444;color:#fca5a5;font-size:11px;font-weight:bold;">KILLS: <span id="killVal" style="color:#fff;">0</span></div>
      </div>
      <div style="display:flex;gap:6px;pointer-events:auto;">
        <div id="gunVal" style="background:rgba(20,24,30,0.88);padding:5px 9px;border-radius:4px;border:1px solid #38bdf8;color:#38bdf8;font-size:11px;font-weight:bold;text-transform:uppercase;">M416 (AR)</div>
        <button id="soundBtn" type="button" style="padding:5px 8px;border-radius:4px;border:1px solid rgba(255,255,255,0.25);background:rgba(20,24,30,0.88);color:#fff;font-size:10px;font-weight:bold;cursor:pointer;">SFX: ON</button>
        <button id="restartBtn" type="button" style="padding:5px 10px;border-radius:4px;border:none;background:#eab308;color:#000;font-size:11px;font-weight:bold;cursor:pointer;">RESTART</button>
      </div>
    </div>

    <!-- Health Bar HUD bottom-center -->
    <div id="hpContainer" style="position:fixed;bottom:135px;left:50%;transform:translateX(-50%);width:160px;background:rgba(15,20,25,0.85);border:1px solid #475569;border-radius:3px;padding:3px;z-index:25;pointer-events:none;">
      <div id="hpBar" style="width:100%;height:10px;background:#eab308;border-radius:1px;transition:width 0.1s ease;"></div>
      <div style="font-size:9px;color:#fff;text-align:center;font-weight:bold;margin-top:2px;">HEALTH: <span id="hpVal">100</span>/100</div>
    </div>

    <canvas id="gameCanvas" style="display:block;width:100vw;height:100vh;"></canvas>

    <!-- PUBG Style Controls -->
    <div id="stickBase" style="position:fixed;left:24px;bottom:24px;width:115px;height:115px;border-radius:50%;background:rgba(30,35,45,0.5);border:2px solid rgba(255,255,255,0.3);display:flex;align-items:center;justify-content:center;z-index:25;touch-action:none;box-shadow:inset 0 0 15px rgba(0,0,0,0.6);">
      <div id="stickKnob" style="width:48px;height:48px;border-radius:50%;background:rgba(234,179,8,0.75);border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.4);"></div>
    </div>

    <button id="fireBtn" type="button" style="position:fixed;right:24px;bottom:28px;width:90px;height:90
