(()=>{
const c=document.getElementById('game'),ctx=c.getContext('2d'),stats=document.getElementById('stats'),overlay=document.getElementById('overlay');
let w,h,player,enemies=[],bullets=[],running=false,last=0,move={x:0,y:0},speedUntil=0,fireHeld=false,zone=0;
function resize(){w=c.width=innerWidth*devicePixelRatio;h=c.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);w=innerWidth;h=innerHeight}
addEventListener('resize',resize);resize();
function reset(){player={x:0,y:0,hp:100,r:13};enemies=[];bullets=[];zone=0;for(let i=0;i<8;i++){let a=Math.random()*Math.PI*2,d=180+Math.random()*260;enemies.push({x:Math.cos(a)*d,y:Math.sin(a)*d,hp:40,r:12,step:Math.random()*6})}}
function start(){reset();running=true;overlay.style.display='none';last=performance.now();requestAnimationFrame(loop)}
document.getElementById('start').onclick=start;
function bindPad(){const pad=document.getElementById('stick'),nub=document.getElementById('nub');let active=false;
function set(e){let r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),m=Math.min(34,len);if(len){move.x=dx/len*(m/34);move.y=dy/len*(m/34)}nub.style.transform=`translate(${move.x*34}px,${move.y*34}px)`}
pad.addEventListener('pointerdown',e=>{active=true;pad.setPointerCapture(e.pointerId);set(e)});pad.addEventListener('pointermove',e=>{if(active)set(e)});function end(){active=false;move={x:0,y:0};nub.style.transform=''}pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end)}
bindPad();
const fire=document.getElementById('fire');fire.addEventListener('pointerdown',e=>{fireHeld=true;e.preventDefault()});['pointerup','pointercancel','pointerleave'].forEach(x=>fire.addEventListener(x,()=>fireHeld=false));
document.getElementById('speed').addEventListener('pointerdown',()=>{speedUntil=performance.now()+1800});
function loop(t){if(!running)return;let dt=Math.min(.035,(t-last)/1000);last=t;update(dt,t);draw();requestAnimationFrame(loop)}
function update(dt,t){let fast=t<speedUntil?2.2:1;player.x+=move.x*190*fast*dt;player.y+=move.y*190*fast*dt;
if(fireHeld&&t-(player.lastShot||0)>260){let target=enemies.filter(e=>e.hp>0).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];if(target){let dx=target.x-player.x,dy=target.y-player.y,d=Math.hypot(dx,dy)||1;bullets.push({x:player.x,y:player.y,vx:dx/d*520,vy:dy/d*520,life:1.1});player.lastShot=t}}
for(let e of enemies){if(e.hp<=0)continue;let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*42*dt;e.y+=dy/d*42*dt;if(d<25)player.hp-=9*dt}
for(let b of bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(let e of enemies)if(e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<e.r+5){e.hp-=20;b.life=0}}
bullets=bullets.filter(b=>b.life>0);zone+=dt*.6;if(zone>1)player.hp-=1.5*dt;
let alive=enemies.filter(e=>e.hp>0).length;stats.textContent=`HP ${Math.max(0,Math.ceil(player.hp))} | ENEMIES ${alive}`;
if(player.hp<=0||alive===0){running=false;overlay.style.display='flex';overlay.querySelector('h1').textContent=player.hp<=0?'MATCH OVER':'VICTORY!';overlay.querySelector('p').textContent=player.hp<=0?'SHADOW was eliminated. Try again.':'All targets cleared!';overlay.querySelector('#start').textContent='PLAY AGAIN'}}
function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle='#294437';ctx.fillRect(0,0,w,h);let camX=player.x-w/2,camY=player.y-h/2;ctx.save();ctx.translate(-camX,-camY);
for(let x=Math.floor(camX/90)*90;x<camX+w+90;x+=90)for(let y=Math.floor(camY/90)*90;y<camY+h+90;y+=90){ctx.fillStyle=((x+y)/90)%2?'#31513b':'#2c4937';ctx.fillRect(x,y,88,88);if((Math.abs(x*7+y*3)%11)<2){ctx.fillStyle='#526b45';ctx.beginPath();ctx.arc(x+45,y+42,8,0,7);ctx.fill()}}
ctx.strokeStyle='#f4c95d';ctx.lineWidth=4;ctx.setLineDash([12,10]);ctx.beginPath();ctx.arc(0,0,430-zone*80,0,7);ctx.stroke();ctx.setLineDash([]);
for(let e of enemies)if(e.hp>0){ctx.fillStyle='#c84a3b';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(e.x-12,e.y-20,24,3);ctx.fillStyle='#67d36b';ctx.fillRect(e.x-12,e.y-20,24*e.hp/40,3)}
for(let b of bullets){ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(b.x,b.y,4,0,7);ctx.fill()}
ctx.fillStyle='#42b8ff';ctx.beginPath();ctx.arc(player.x,player.y,player.r,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText('SHADOW',player.x,player.y-21);ctx.restore()}
})();