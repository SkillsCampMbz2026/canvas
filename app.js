// لوحة الرسم — Canvas drawing app
// Vanilla JS + Canvas. No dependencies.

(() => {
  "use strict";

  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const stage = document.getElementById("stage");
  const $ = (id) => document.getElementById(id);

  const AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const toAr = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);

  // ---------- State ----------
  const state = { tool: "brush", color: "#e83f3f", size: 8 };
  let drawing = false;
  let startX = 0, startY = 0;
  let snapshot = null;          // ImageData taken at stroke start (for shape preview)
  const undoStack = [];
  const redoStack = [];
  const MAX_HISTORY = 40;

  // ---------- Canvas sizing (preserve drawing on resize) ----------
  function fitCanvas() {
    const pad = 40;
    const availW = stage.clientWidth - pad;
    const availH = stage.clientHeight - pad;
    // keep a 4:3 drawing surface that fits the stage
    let w = availW, h = availW * 0.75;
    if (h > availH) { h = availH; w = availH / 0.75; }
    w = Math.max(320, Math.floor(w));
    h = Math.max(240, Math.floor(h));

    const prev = canvas.width ? canvas.toDataURL() : null;
    canvas.width = w;
    canvas.height = h;
    // white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    if (prev) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, w, h);
      img.src = prev;
    }
  }

  // ---------- History ----------
  function pushHistory() {
    undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack.length = 0;
    updateButtons();
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.putImageData(undoStack.pop(), 0, 0);
    updateButtons();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    ctx.putImageData(redoStack.pop(), 0, 0);
    updateButtons();
  }
  function updateButtons() {
    $("undo").disabled = undoStack.length === 0;
    $("redo").disabled = redoStack.length === 0;
  }

  // ---------- Pointer helpers ----------
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return {
      x: (src.clientX - r.left) * (canvas.width / r.width),
      y: (src.clientY - r.top) * (canvas.height / r.height),
    };
  }

  // ---------- Drawing ----------
  function beginStroke(e) {
    const p = pos(e);
    startX = p.x; startY = p.y;

    if (state.tool === "fill") {
      pushHistory();
      floodFill(Math.round(p.x), Math.round(p.y), state.color);
      return;
    }

    drawing = true;
    pushHistory();
    snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (state.tool === "brush" || state.tool === "eraser") {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      // dot on click
      ctx.lineTo(p.x + 0.01, p.y);
      strokeStyle();
      ctx.stroke();
    }
  }

  function strokeStyle() {
    ctx.lineWidth = state.size;
    if (state.tool === "eraser") {
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#ffffff";
    } else {
      ctx.strokeStyle = state.color;
      ctx.fillStyle = state.color;
    }
  }

  function moveStroke(e) {
    if (!drawing) return;
    const p = pos(e);

    if (state.tool === "brush" || state.tool === "eraser") {
      strokeStyle();
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    } else {
      // shape preview: restore snapshot then draw shape
      ctx.putImageData(snapshot, 0, 0);
      strokeStyle();
      drawShape(startX, startY, p.x, p.y);
    }
  }

  function drawShape(x0, y0, x1, y1) {
    ctx.lineWidth = state.size;
    ctx.beginPath();
    if (state.tool === "line") {
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    } else if (state.tool === "rect") {
      ctx.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    } else if (state.tool === "circle") {
      const rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function endStroke() {
    if (!drawing) return;
    drawing = false;
    snapshot = null;
  }

  // ---------- Flood fill (bucket) ----------
  function floodFill(x, y, hex) {
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;
    const w = canvas.width, h = canvas.height;
    const idx = (px, py) => (py * w + px) * 4;

    const target = idx(x, y);
    const tr = data[target], tg = data[target + 1], tb = data[target + 2], ta = data[target + 3];

    const fill = hexToRgb(hex);
    if (tr === fill.r && tg === fill.g && tb === fill.b && ta === 255) return; // same color

    const tol = 24;
    const match = (i) =>
      Math.abs(data[i] - tr) <= tol &&
      Math.abs(data[i + 1] - tg) <= tol &&
      Math.abs(data[i + 2] - tb) <= tol &&
      Math.abs(data[i + 3] - ta) <= tol;

    const stack = [[x, y]];
    while (stack.length) {
      const [px, py] = stack.pop();
      const i = idx(px, py);
      if (!match(i)) continue;
      data[i] = fill.r; data[i + 1] = fill.g; data[i + 2] = fill.b; data[i + 3] = 255;
      if (px > 0) stack.push([px - 1, py]);
      if (px < w - 1) stack.push([px + 1, py]);
      if (py > 0) stack.push([px, py - 1]);
      if (py < h - 1) stack.push([px, py + 1]);
    }
    ctx.putImageData(img, 0, 0);
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  // ---------- Events ----------
  canvas.addEventListener("mousedown", beginStroke);
  window.addEventListener("mousemove", moveStroke);
  window.addEventListener("mouseup", endStroke);

  canvas.addEventListener("touchstart", (e) => { e.preventDefault(); beginStroke(e); }, { passive: false });
  canvas.addEventListener("touchmove", (e) => { e.preventDefault(); moveStroke(e); }, { passive: false });
  window.addEventListener("touchend", endStroke);

  // ---------- Toolbar ----------
  document.querySelectorAll(".tool").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tool").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.tool = btn.dataset.tool;
      canvas.style.cursor = state.tool === "fill" ? "cell" : "crosshair";
    });
  });

  // palette
  const PALETTE = [
    "#000000", "#ffffff", "#e83f3f", "#f5a623", "#ffd54a", "#7ed321",
    "#417505", "#4a90e2", "#0b3d91", "#9013fe", "#d0189b", "#8b572a",
  ];
  const paletteEl = $("palette");
  PALETTE.forEach((c, i) => {
    const sw = document.createElement("div");
    sw.className = "swatch" + (c === state.color ? " active" : "");
    sw.style.background = c;
    sw.addEventListener("click", () => {
      state.color = c;
      $("color").value = c;
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
    });
    paletteEl.appendChild(sw);
  });

  $("color").addEventListener("input", (e) => {
    state.color = e.target.value;
    document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
  });

  const sizeInput = $("size");
  sizeInput.addEventListener("input", (e) => {
    state.size = parseInt(e.target.value, 10);
    $("size-val").textContent = toAr(state.size);
  });

  $("undo").addEventListener("click", undo);
  $("redo").addEventListener("click", redo);
  $("clear").addEventListener("click", () => {
    pushHistory();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  });
  $("save").addEventListener("click", () => {
    const a = document.createElement("a");
    a.download = "لوحتي.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  });

  // keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    if (e.ctrlKey && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) { e.preventDefault(); redo(); }
  });

  // resize (debounced) — preserve current art
  let rt = null;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(fitCanvas, 150);
  });

  // ---------- Boot ----------
  fitCanvas();
  updateButtons();
})();
