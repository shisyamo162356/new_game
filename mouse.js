// CSSで縮小表示してもCanvas座標を正しく取得する。
const mouse = { x: 0, y: 0, active: false };
function trackAim(e) {
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  mouse.x = (e.clientX - bounds.left) * WORLD.width / bounds.width;
  mouse.y = (e.clientY - bounds.top) * WORLD.height / bounds.height;
  mouse.active = true;
  controls.keyboardAim();
}
canvas.addEventListener("pointermove", trackAim);
canvas.addEventListener("pointerleave", () => { mouse.active = false; });
function drawAim() {
  const a=controls.aim();
  if (!mouse.active&&a===null) return;
  const x=a===null?mouse.x:Math.max(9,Math.min(WORLD.width-9,player.x+player.w/2+Math.cos(a)*58));
  const y=a===null?mouse.y:Math.max(9,Math.min(floor.y-9,player.y+player.h/2+Math.sin(a)*58));
  ctx.save();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 1, y - 1, 2, 2);
  ctx.restore();
}
