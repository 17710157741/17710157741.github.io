"use strict";
// 单指从卡片拖到花圃。预览和落种共用固定俯视投影，快速甩放不受镜头过渡影响。
let cardDrag = null;
const plantingCam = new T.PerspectiveCamera(49, 1, 0.08, 134);
function resizePlantView() {
  const aspect = cam.aspect,
    narrow = aspect < 0.82;
  plantingCam.aspect = aspect;
  plantingCam.fov = narrow ? 66 : 49;
  const high = narrow
    ? Math.max(13.2, 4.91 / (aspect * Math.tan((plantingCam.fov * pi) / 360)))
    : 11.82;
  plantingCam.position.set(0, high, 8.94);
  plantingCam.lookAt(0, 0.15, 0);
  plantingCam.updateProjectionMatrix();
  plantingCam.updateMatrixWorld();
}
const targetFrame = group(scene);
const edgeInk = unlit(0xa6ffba);
for (let s of [-1, 1]) {
  box(targetFrame, edgeInk, s * 0.985, 0, 0, 0.052, 0.025, 1.81);
  box(targetFrame, edgeInk, 0, 0, s * 0.885, 1.98, 0.025, 0.052);
}
targetFrame.visible = false;
function bindPlantCard(btn, id, model) {
  // 卡图绘制完后复用模型作为预览，不加入实际战斗和扣费逻辑。
  model.visible = false;
  scene.add(model);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.material = o.material.clone();
    o.material.transparent = true;
    o.material.opacity = 0.8;
    o.material.depthWrite = false;
    if (o.material.emissive) o.material.emissive.setHex(0x1d4715);
  });
  btn.oncontextmenu = (e) => e.preventDefault();
  btn.ondragstart = (e) => e.preventDefault();
  btn.onpointerdown = (e) => {
    if (e.button !== 0 || cardDrag || paused || mode !== "game" || giant?.dead) return;
    e.preventDefault();
    const wasSelected = selected === id;
    if (!wasSelected) choose(id);
    if (selected !== id) return;
    held = null;
    btn.setPointerCapture(e.pointerId);
    cardDrag = {
      id,
      btn,
      model,
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      wasSelected,
      moving: false,
      bed: null,
      dockTop: $("dock").getBoundingClientRect().top,
    };
  };
  btn.onpointermove = trackCard;
  btn.onpointerup = (e) => {
    if (cardDrag?.pointer !== e.pointerId) return;
    trackCard(e);
    const d = cardDrag;
    if (!d) return;
    if (!d.moving) {
      clearDrag();
      if (d.wasSelected) choose(id);
      return;
    }
    const b = d.bed;
    clearDrag();
    if (plantSelected(b)) return;
    selected = -1;
    hud();
    if (mode === "game" && !paused)
      msg(b?.plant ? "这里已有植物" : b ? "暂时无法种植" : "已取消种植", 1);
  };
  btn.onlostpointercapture = btn.onpointercancel = (e) => {
    if (cardDrag?.pointer === e.pointerId) cancelDrag();
  };
  // 键盘与辅助功能产生的 click 没有配套的指针事件。
  btn.onclick = (e) => {
    if (!e.pointerType && e.detail === 0 && !cardDrag) choose(id);
  };
}
function clearDrag() {
  const d = cardDrag;
  if (!d) return;
  cardDrag = null;
  d.model.visible = targetFrame.visible = false;
  $("dragHint").hidden = true;
  $("game").classList.remove("dragging");
  if (d.btn.hasPointerCapture(d.pointer)) d.btn.releasePointerCapture(d.pointer);
}
function cancelDrag() {
  if (!cardDrag) return;
  clearDrag();
  selected = -1;
  msg("");
  hud();
}
function trackCard(e) {
  const d = cardDrag;
  if (!d || d.pointer !== e.pointerId) return;
  if (paused || mode !== "game" || giant?.dead || selected !== d.id) {
    cancelDrag();
    return;
  }
  const x = e.clientX,
    y = e.clientY;
  if (!d.moving) {
    if (Math.hypot(x - d.x, y - d.y) < (e.pointerType === "mouse" ? 5 : 9)) return;
    d.moving = true;
    $("game").classList.add("dragging");
    raised = 1;
    viewBlend = 0;
    $("dragHint").querySelector("img").src = d.btn.querySelector("img").src;
  }
  d.x = x;
  d.y = y;
  const hint = $("dragHint");
  hint.style.left = Math.max(78, Math.min(innerWidth - 78, x)) + "px";
  hint.style.top = Math.max(52, y - (e.pointerType === "touch" ? 43 : 32)) + "px";
  const overDock = y >= d.dockTop - 8;
  const bed = overDock || x < 0 || x >= innerWidth || y < 0 ? null : bedAt(x, y, plantingCam);
  if (d.bed !== bed && bed && !bed.plant) sound(410 + bed.row * 34, 570, 0.055, 0.034);
  d.bed = bed;
  updatePreview();
}
function updatePreview() {
  const d = cardDrag;
  if (!d?.moving) return;
  const b = d.bed,
    hint = $("dragHint");
  const valid = b && !b.plant && dew >= P[d.id].cost;
  const kind = !b ? "outside" : !valid ? "blocked" : b.danger ? "danger" : "ready";
  const label = !b
    ? d.y >= d.dockTop - 8 || d.visited
      ? "松手取消"
      : "移到花圃"
    : b.plant
      ? "已有植物"
      : !valid
        ? "露水不足"
        : b.danger
          ? "危险区 · 可种植"
          : "松手种植 · " + P[d.id].cost;
  if (hint.lastElementChild.textContent !== label) hint.lastElementChild.textContent = label;
  if (hint.dataset.state !== kind) hint.dataset.state = kind;
  hint.hidden = false;
  d.model.visible = !!valid;
  targetFrame.visible = !!b;
  if (!b) return;
  d.visited = true;
  targetFrame.position.set(b.x, 0.135, b.z);
  edgeInk.color.setHex(!valid ? 0xff654b : b.danger ? 0xffb548 : 0xaaff8d);
  if (valid) d.model.position.set(b.x, 0.09, b.z);
}
function plantSelected(b) {
  if (
    !b ||
    b.plant ||
    selected < 0 ||
    dew < P[selected].cost ||
    mode !== "game" ||
    paused ||
    giant?.dead
  )
    return false;
  const id = selected;
  selected = -1;
  place(b, id);
  msg(P[id].name + " 已种下", 1);
  return true;
}
