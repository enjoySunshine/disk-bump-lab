// 第八格双圆盘场地记录 —— 页面逻辑。
// 直接调用仓库 src/ 的步进（forceSimulation + forceCollide），
// 节拍器关闭（.stop()），手动 tick 八格；画面、逐拍表、校验都来自这次实跑。
import {forceSimulation, forceCollide} from "../src/index.js";

const NS = "http://www.w3.org/2000/svg";

const LEFT_START = {x: 0, y: 0, r: 10};
const RIGHT_START = {x: 12, y: 9, r: 16};
const TOUCH_DISTANCE = 26; // 半径之和，仅用于状态判定与备注，不画进画面
const STEPS = 8;

const EXPECTED = {
  lx: -9.3327, ly: -6.9995, rx: 15.6456, ry: 11.7342, d: 31.2229,
  moveLeft: 11.6659, moveRight: 4.5570
};

const PALETTE = {
  ink: "#211d19",
  muted: "#78716c",
  grid: "#e9e3d6",
  axis: "#b3ab9c",
  left: {stroke: "#1d4ed8", fill: "#dbeafe", text: "#1e3a8a"},
  right: {stroke: "#c2410c", fill: "#ffedd5", text: "#7c2d12"},
  cross: "#dc2626",
  leader: "#78716c",
  faint: "#8d8578"
};

const round4 = v => Math.round(v * 1e4) / 1e4;
const f4 = v => v.toFixed(4);

// ---------- 引擎 ----------
function createEngine() {
  const left = {x: LEFT_START.x, y: LEFT_START.y, r: LEFT_START.r, vx: 0, vy: 0};
  const right = {x: RIGHT_START.x, y: RIGHT_START.y, r: RIGHT_START.r, vx: 0, vy: 0};
  const collide = forceCollide(d => d.r).strength(1).iterations(1);
  const simulation = forceSimulation([left, right]).stop().force("collide", collide);
  return {left, right, simulation};
}

function snapshot(engine, k) {
  const {left: a, right: b} = engine;
  return {
    k,
    lx: a.x, ly: a.y, rx: b.x, ry: b.y,
    d: Math.hypot(b.x - a.x, b.y - a.y)
  };
}

function runEightCells() {
  const engine = createEngine();
  const frames = [snapshot(engine, 0)];
  for (let k = 1; k <= STEPS; k++) {
    engine.simulation.tick();
    frames.push(snapshot(engine, k));
  }
  const moveLeft = Math.hypot(engine.left.x - LEFT_START.x, engine.left.y - LEFT_START.y);
  const moveRight = Math.hypot(engine.right.x - RIGHT_START.x, engine.right.y - RIGHT_START.y);
  return {engine, frames, moveLeft, moveRight};
}

// ---------- SVG 小工具 ----------
function svgEl(tag, attrs, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    node.setAttribute(key, String(value));
  }
  if (parent) parent.appendChild(node);
  return node;
}

function svgText(parent, x, y, content, attrs = {}) {
  const t = svgEl("text", {x, y, ...attrs}, parent);
  t.textContent = content;
  return t;
}

function withHalo(attrs = {}) {
  return {
    stroke: "#fffdf8",
    "stroke-width": 4,
    "paint-order": "stroke",
    "stroke-linejoin": "round",
    ...attrs
  };
}

// ---------- 画面 ----------
function renderScene(mount, run) {
  mount.innerHTML = "";
  const {engine} = run;
  const A = engine.left; // 第八格左盘（r=10）
  const B = engine.right; // 第八格右盘（r=16）

  // 世界坐标窗口（数学坐标，y 向上），四周留标注余量。
  const view = {x0: -22, x1: 35, y0: -20, y1: 31};
  const W = 1040;
  const H = 800;
  const s = Math.min((W - 150) / (view.x1 - view.x0), (H - 140) / (view.y1 - view.y0));
  const plotW = (view.x1 - view.x0) * s;
  const plotH = (view.y1 - view.y0) * s;
  const ox = (W - plotW) / 2 - view.x0 * s; // screenX = ox + x*s
  const oy = (H - plotH) / 2 + view.y1 * s; // screenY = oy - y*s
  const X = x => ox + x * s;
  const Y = y => oy - y * s;

  const svg = svgEl("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": "第八格两个圆盘的位置：左盘圆心(-9.3327,-6.9995)半径10，右盘圆心(15.6456,11.7342)半径16，两心距离31.2229；红色十字为出发圆心(0,0)与(12,9)"
  }, mount);

  const defs = svgEl("defs", {}, svg);
  const shadow = svgEl("filter", {
    id: "disk-shadow", x: "-25%", y: "-25%", width: "150%", height: "150%"
  }, defs);
  svgEl("feDropShadow", {
    dx: 0, dy: 3, stdDeviation: 5, "flood-color": "#211d19", "flood-opacity": 0.16
  }, shadow);
  const arrow = svgEl("marker", {
    id: "leader-arrow", viewBox: "0 0 10 10", refX: 8, refY: 5,
    markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse"
  }, defs);
  svgEl("path", {d: "M0,0 L10,5 L0,10 z", fill: PALETTE.leader}, arrow);

  // 背景绘图区
  svgEl("rect", {x: 0, y: 0, width: W, height: H, fill: "transparent"}, svg);

  const grid = svgEl("g", {class: "grid"}, svg);
  const xTicks = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30];
  const yTicks = [-20, -15, -10, -5, 0, 5, 10, 15, 20, 25, 30];

  for (const t of xTicks) {
    svgEl("line", {
      x1: X(t), y1: Y(view.y0), x2: X(t), y2: Y(view.y1),
      stroke: t === 0 ? "none" : PALETTE.grid, "stroke-width": 1
    }, grid);
  }
  for (const t of yTicks) {
    svgEl("line", {
      x1: X(view.x0), y1: Y(t), x2: X(view.x1), y2: Y(t),
      stroke: t === 0 ? "none" : PALETTE.grid, "stroke-width": 1
    }, grid);
  }

  // 坐标轴 x=0 / y=0
  const axes = svgEl("g", {class: "axes"}, svg);
  svgEl("line", {
    x1: X(view.x0), y1: Y(0), x2: X(view.x1), y2: Y(0),
    stroke: PALETTE.axis, "stroke-width": 1.6
  }, axes);
  svgEl("line", {
    x1: X(0), y1: Y(view.y0), x2: X(0), y2: Y(view.y1),
    stroke: PALETTE.axis, "stroke-width": 1.6
  }, axes);
  // 轴箭头
  svgEl("path", {
    d: `M ${X(view.x1) - 2} ${Y(0) - 5} L ${X(view.x1) + 9} ${Y(0)} L ${X(view.x1) - 2} ${Y(0) + 5} Z`,
    fill: PALETTE.axis
  }, axes);
  svgEl("path", {
    d: `M ${X(0) - 5} ${Y(view.y1) + 2} L ${X(0)} ${Y(view.y1) - 9} L ${X(0) + 5} ${Y(view.y1) + 2} Z`,
    fill: PALETTE.axis
  }, axes);
  svgText(axes, X(view.x1) + 18, Y(0) + 6, "x", {
    "font-size": 17, "font-style": "italic", fill: PALETTE.ink, "font-family": "var(--sans)"
  });
  svgText(axes, X(0) - 12, Y(view.y1) - 14, "y", {
    "font-size": 17, "font-style": "italic", fill: PALETTE.ink, "text-anchor": "end",
    "font-family": "var(--sans)"
  });

  // 刻度数字
  const tickStyle = {"font-size": 12.5, fill: PALETTE.muted, "font-family": "var(--mono)"};
  for (const t of xTicks) {
    svgText(grid, X(t), Y(view.y0) + 26, String(t), {...tickStyle, "text-anchor": "middle"});
  }
  for (const t of yTicks) {
    svgText(grid, X(view.x0) - 12, Y(t) + 4.5, String(t), {...tickStyle, "text-anchor": "end"});
  }

  // 图内角注
  svgText(svg, X(view.x0) + 6, Y(view.y1) - 14, "坐标单位 · 等比例绘制", {
    "font-size": 12.5, fill: PALETTE.faint, "font-family": "var(--sans)"
  });
  svgText(svg, X(view.x1) - 6, Y(view.y1) - 14, "第八格 · 第 8 拍", {
    "font-size": 14, "font-weight": 700, fill: PALETTE.ink, "text-anchor": "end",
    "font-family": "var(--sans)"
  });

  // 连心虚线（圆盘用不透明浅色填充，线在圆内被盖住，只在缝里可见）
  svgEl("line", {
    x1: X(A.x), y1: Y(A.y), x2: X(B.x), y2: Y(B.y),
    stroke: "#57534e", "stroke-width": 1.6, "stroke-dasharray": "7 7", opacity: 0.75
  }, svg);

  // 两个第八格圆盘
  const disks = svgEl("g", {class: "disks"}, svg);
  svgEl("circle", {
    cx: X(A.x), cy: Y(A.y), r: A.r * s,
    fill: PALETTE.left.fill, stroke: PALETTE.left.stroke, "stroke-width": 2.8,
    filter: "url(#disk-shadow)"
  }, disks);
  svgEl("circle", {
    cx: X(B.x), cy: Y(B.y), r: B.r * s,
    fill: PALETTE.right.fill, stroke: PALETTE.right.stroke, "stroke-width": 2.8,
    filter: "url(#disk-shadow)"
  }, disks);

  // 第八格圆心点
  for (const [c, color] of [[A, PALETTE.left.stroke], [B, PALETTE.right.stroke]]) {
    svgEl("circle", {cx: X(c.x), cy: Y(c.y), r: 5.5, fill: "#fffdf8"}, svg);
    svgEl("circle", {cx: X(c.x), cy: Y(c.y), r: 3.2, fill: color}, svg);
  }

  // 圆盘内标签：名称 + 第八格坐标
  const mono = {"font-family": "var(--mono)"};
  const aLabel = svgEl("g", {}, svg);
  svgText(aLabel, X(A.x), Y(A.y) + 34, "左圆盘 · 半径 10", {
    "font-size": 15.5, "font-weight": 700, fill: PALETTE.left.text, "text-anchor": "middle",
    ...withHalo({"stroke-width": 3})
  });
  svgText(aLabel, X(A.x), Y(A.y) + 56, "(-9.3327, -6.9995)", {
    "font-size": 13.5, fill: PALETTE.left.text, "text-anchor": "middle", ...mono,
    ...withHalo({"stroke-width": 3})
  });
  const bLabel = svgEl("g", {}, svg);
  svgText(bLabel, X(B.x), Y(B.y) - 30, "右圆盘 · 半径 16", {
    "font-size": 15.5, "font-weight": 700, fill: PALETTE.right.text, "text-anchor": "middle",
    ...withHalo({"stroke-width": 3})
  });
  svgText(bLabel, X(B.x), Y(B.y) - 10, "(15.6456, 11.7342)", {
    "font-size": 13.5, fill: PALETTE.right.text, "text-anchor": "middle", ...mono,
    ...withHalo({"stroke-width": 3})
  });

  // 出发圆心小十字（画在最上层，带白色描边光晕）
  function drawCross(worldX, worldY, label, labelDx, labelDy, anchor) {
    const cx = X(worldX);
    const cy = Y(worldY);
    const arm = 11;
    const g = svgEl("g", {class: "start-cross"}, svg);
    for (const [w, color] of [[5, "#fffdf8"], [2.6, PALETTE.cross]]) {
      svgEl("line", {
        x1: cx - arm, y1: cy, x2: cx + arm, y2: cy,
        stroke: color, "stroke-width": w, "stroke-linecap": "round"
      }, g);
      svgEl("line", {
        x1: cx, y1: cy - arm, x2: cx, y2: cy + arm,
        stroke: color, "stroke-width": w, "stroke-linecap": "round"
      }, g);
    }
    svgText(g, cx + labelDx, cy + labelDy, label, {
      "font-size": 13, "font-weight": 700, fill: PALETTE.cross,
      "text-anchor": anchor || "start", ...withHalo({"stroke-width": 3.5})
    });
  }
  drawCross(LEFT_START.x, LEFT_START.y, "出发 (0, 0)", 14, 30, "start");
  drawCross(RIGHT_START.x, RIGHT_START.y, "出发 (12, 9)", 14, 22, "start");

  // 缝上的距离标注：沿连心线的缝中点，向法线方向偏移出胶囊，引线指向缝
  const ux = 0.8, uy = 0.6; // 出发轴单位方向（(12,9)/15）
  const eA = {x: A.x + A.r * ux, y: A.y + A.r * uy}; // 左盘朝右的边缘点
  const eB = {x: B.x - B.r * ux, y: B.y - B.r * uy}; // 右盘朝左的边缘点
  const gp = {x: X((eA.x + eB.x) / 2), y: Y((eA.y + eB.y) / 2)};
  const offset = 60;
  const pc = {x: gp.x - 0.6 * offset, y: gp.y - 0.8 * offset}; // 屏幕法线左上

  const anno = svgEl("g", {class: "distance-anno"}, svg);
  svgEl("line", {
    x1: pc.x, y1: pc.y, x2: gp.x, y2: gp.y,
    stroke: PALETTE.leader, "stroke-width": 1.4, "marker-end": "url(#leader-arrow)"
  }, anno);
  svgText(anno, pc.x, pc.y - 25, "两心距离", {
    "font-size": 12.5, "font-weight": 600, fill: PALETTE.muted, "text-anchor": "middle",
    "font-family": "var(--sans)", ...withHalo({"stroke-width": 3})
  });
  const pillW = 122, pillH = 36;
  svgEl("rect", {
    x: pc.x - pillW / 2, y: pc.y - pillH / 2, width: pillW, height: pillH, rx: pillH / 2,
    fill: "#ffffff", stroke: "#44403c", "stroke-width": 1.6,
    filter: "url(#disk-shadow)"
  }, anno);
  svgText(anno, pc.x, pc.y + 1, f4(run.frames[STEPS].d), {
    "font-size": 22, "font-weight": 700, fill: PALETTE.ink, "text-anchor": "middle",
    "dominant-baseline": "middle", ...mono
  });

  return svg;
}

// ---------- 逐拍表 ----------
function statusFor(frame) {
  if (frame.k === 0) return {text: "出发 · 重叠 11", cls: "start"};
  if (frame.d < TOUCH_DISTANCE) return {text: `仍重叠（d ${f4(frame.d)}）`, cls: "overlap"};
  return {text: `已分开（d ${f4(frame.d)}）`, cls: "separated"};
}

function renderSteps(run) {
  const body = document.getElementById("steps-body");
  body.innerHTML = "";
  for (const fr of run.frames) {
    const tr = document.createElement("tr");
    tr.dataset.k = String(fr.k);
    if (fr.k === STEPS) tr.classList.add("row-final");
    const st = statusFor(fr);
    tr.innerHTML =
      `<td>${fr.k === 0 ? "0（出发）" : fr.k}</td>` +
      `<td>${f4(fr.lx)}</td>` +
      `<td>${f4(fr.ly)}</td>` +
      `<td>${f4(fr.rx)}</td>` +
      `<td>${f4(fr.ry)}</td>` +
      `<td><b>${f4(fr.d)}</b></td>` +
      `<td><span class="status ${st.cls}">${st.text}</span></td>`;
    body.appendChild(tr);
  }
}

function markCurrent(k) {
  document.querySelectorAll("#steps-body tr").forEach(tr => {
    tr.classList.toggle("is-current", Number(tr.dataset.k) === k);
  });
}

// ---------- 引擎校验 ----------
function runCheck(run) {
  const el = document.getElementById("engine-check");
  const f8 = run.frames[STEPS];
  const checks = [
    ["左心 x", round4(f8.lx) === EXPECTED.lx],
    ["左心 y", round4(f8.ly) === EXPECTED.ly],
    ["右心 x", round4(f8.rx) === EXPECTED.rx],
    ["右心 y", round4(f8.ry) === EXPECTED.ry],
    ["两心距离", round4(f8.d) === EXPECTED.d],
    ["左盘路程", round4(run.moveLeft) === EXPECTED.moveLeft],
    ["右盘路程", round4(run.moveRight) === EXPECTED.moveRight]
  ];
  const ok = checks.every(([, pass]) => pass);
  el.className = `check ${ok ? "ok" : "bad"}`;
  el.textContent = ok
    ? `✓ 引擎复算一致：第 8 拍左心 (${f4(f8.lx)}, ${f4(f8.ly)})，右心 (${f4(f8.rx)}, ${f4(f8.ry)})，` +
      `d = ${f4(f8.d)}；位移 ${f4(run.moveLeft)} / ${f4(run.moveRight)}。与场地记录四位小数全部相符。`
    : `✗ 引擎复算与记录不符：${checks.filter(([, p]) => !p).map(([n]) => n).join("、")}`;
}

// ---------- 手动步进控件（独立引擎，同样先关节拍器） ----------
function initManualStepper() {
  let engine = createEngine();
  let k = 0;
  const readout = document.getElementById("manual-readout");
  const stepBtn = document.getElementById("manual-step");
  const resetBtn = document.getElementById("manual-reset");

  function update() {
    markCurrent(k);
    const f = snapshot(engine, k);
    stepBtn.disabled = k >= STEPS;
    if (k === 0) {
      readout.textContent = "手动步进器已就位：当前第 0 格（出发）。节拍器保持关闭，不会在背后自动跑。";
    } else {
      readout.textContent =
        `当前第 ${k} 格：左心 (${f4(f.lx)}, ${f4(f.ly)})，右心 (${f4(f.rx)}, ${f4(f.ry)})，两心距离 d = ${f4(f.d)}。` +
        (k === STEPS ? " 已到叫停的第八格。" : "");
    }
  }

  stepBtn.addEventListener("click", () => {
    if (k >= STEPS) return;
    engine.simulation.tick(); // 一格一拍
    k += 1;
    update();
  });
  resetBtn.addEventListener("click", () => {
    engine = createEngine();
    k = 0;
    update();
  });
  update();
}

// ---------- 启动 ----------
function boot() {
  const run = runEightCells();
  renderScene(document.getElementById("scene"), run);
  renderSteps(run);
  runCheck(run);
  initManualStepper();
  document.getElementById("rerun").addEventListener("click", () => {
    const fresh = runEightCells();
    renderScene(document.getElementById("scene"), fresh);
    renderSteps(fresh);
    runCheck(fresh);
    markCurrent(STEPS);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

// 供冒烟测试 / 控制台使用
window.BumpLab = {runEightCells, createEngine, EXPECTED};
