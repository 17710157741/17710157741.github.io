"use strict";
// 浏览器锁定竖屏时，整个游戏顺时针旋转。渲染、摇杆、瞄准和试装均采用横向坐标。
const DuelView = (() => {
  const rotated = matchMedia("(orientation: portrait)");
  function point(e) {
    return rotated.matches
      ? { x: e.clientY, y: innerWidth - e.clientX }
      : { x: e.clientX, y: e.clientY };
  }
  function rect(el) {
    const r = el.getBoundingClientRect();
    return rotated.matches ? new DOMRect(r.y, innerWidth - r.right, r.height, r.width) : r;
  }
  return { point, rect };
})();
