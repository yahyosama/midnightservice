import * as T from "three";
import { makeDish } from "./sushi.js";

const dishes = [
  {
    title: "Salmon",
    name: "Sake nigiri",
    price: 12,
    color: "#d33820",
    layers: ["Sushi rice", "Wasabi", "Atlantic salmon", "Roe & cress"],
  },
  {
    title: "Tuna",
    name: "Maguro nigiri",
    price: 15,
    color: "#81243b",
    layers: ["Sushi rice", "Wasabi", "Bluefin tuna", "Spring onion"],
  },
  {
    title: "Tamago",
    name: "Tamago nigiri",
    price: 9,
    color: "#476449",
    layers: ["Sushi rice", "Wasabi", "Sweet omelette", "Sesame"],
  },
];
const $ = (selector) => document.querySelector(selector);
const stage = $("#stage"),
  dialog = $("dialog"),
  scene = new T.Scene();
const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80);
camera.position.z = 12;
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$("#scene").append(renderer.domElement);
const light = new T.DirectionalLight(0xfff1dc, 2.2);
light.position.set(-3, 6, 4);
const rim = new T.DirectionalLight(0xffebca, 2.7);
rim.position.set(1, 3, -4);
scene.add(light, rim, new T.HemisphereLight(0xfff9ee, 0xbd7053, 1.45));
const models = dishes.map((_, i) => makeDish(i));
const rig = new T.Group();
scene.add(rig);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const small = matchMedia("(max-aspect-ratio:4/5),(max-width:650px)");
let current = 0,
  open = false,
  spread = 0,
  angle = 0,
  turn = 0,
  tilt = 0,
  mouseX = 0,
  mouseY = 0;
let busy = false,
  width,
  height,
  unit,
  frame;
let arrival = reduced.matches ? 1 : 0;
const order = dishes.map(() => 0);
const notes = dishes[0].layers.map(() => {
  const el = document.createElement("span");
  el.className = "note";
  $("#notes").append(el);
  return el;
});
function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  unit = small.matches
    ? Math.min(width * 0.18, height * 0.119)
    : Math.min(width * 0.116, height * 0.158);
  camera.left = -width / unit / 2;
  camera.right = -camera.left;
  camera.top = height / unit / 2;
  camera.bottom = -camera.top;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  draw();
}
function draw() {
  const dish = models[current];
  rig.position.y =
    (height / unit) * (small.matches ? 0.083 : 0.002) +
    spread * (small.matches ? 0.04 : 0.115);
  rig.rotation.order = "ZXY";
  rig.rotation.set(
    0.51 + tilt + mouseY * 0.14 - spread * 0.365,
    angle + mouseX * 0.29 - 0.43 + spread * 0.22,
    0.08 - spread * 0.08,
  );
  rig.scale.setScalar(1 - spread * (small.matches ? 0.34 : 0.235));
  light.position.set(-3 + mouseX * 6, 6, 4 + mouseY * 2);
  dish.separate(
    spread,
    small.matches ? Math.min(1.9, (height / unit) * 0.148) : 1.08,
    arrival,
  );
  renderer.render(scene, camera);
  if (open) {
    dish.layers.forEach((layer, i) => {
      const pos = layer.getWorldPosition(new T.Vector3()).project(camera);
      const top = ((1 - pos.y) * height) / 2;
      const lift = small.matches && i === 2 ? unit * 0.54 : 0;
      notes[i].style.top = top - lift + "px";
    });
  }
}
function enter(start) {
  function step(now) {
    if (arrival === 1) return;
    arrival = T.MathUtils.clamp((now - start) / 1150, 0, 1);
    draw();
    if (arrival < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function move() {
  cancelAnimationFrame(frame);
  const step = () => {
    const k = reduced.matches ? 1 : 0.115;
    angle += (turn - angle) * k;
    spread += (Number(open) - spread) * k;
    draw();
    if (Math.abs(turn - angle) + Math.abs(Number(open) - spread) > 0.001)
      frame = requestAnimationFrame(step);
  };
  step();
}
function refresh() {
  const dish = dishes[current];
  rig.clear();
  rig.add(models[current].model);
  stage.style.backgroundColor = dish.color;
  stage.dataset.dish = dish.title;
  updateCount();
  $("h1").textContent = dish.title;
  $("h2").textContent = dish.name;
  $(".copy p").textContent = dish.layers.slice(2).join(" · ") + " · Sushi rice";
  $("strong").textContent = "£" + dish.price;
  $("#scene").ariaLabel = "Interactive " + dish.name;
  notes.forEach((note, i) => (note.textContent = dish.layers[i]));
  document
    .querySelectorAll(".pager button")
    .forEach((el, i) => el.setAttribute("aria-current", String(i === current)));
  draw();
}
function layers(value) {
  arrival = 1;
  open = value;
  turn = 0;
  tilt = mouseX = mouseY = 0;
  stage.classList.toggle("open", open);
  $("#layers span").textContent = open ? "Put together" : "Pull apart";
  $("#layers").setAttribute("aria-pressed", String(open));
  $("#notes").hidden = !open;
  if (open && !reduced.matches)
    $("#notes").animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 420,
      delay: 160,
      fill: "backwards",
    });
  move();
}
function change(target) {
  const next = (target + dishes.length) % dishes.length;
  if (busy || dialog.open || current === next) return;
  drag = null;
  busy = true;
  layers(false);
  const direction = target > current ? 1 : -1;
  const start = performance.now();
  const text = [$("h1"), $(".copy")];
  if (!reduced.matches)
    for (const e of text)
      e.animate(
        [
          { opacity: 1 },
          { opacity: 0, offset: 0.48 },
          { opacity: 0, offset: 0.52 },
          { opacity: 1 },
        ],
        740,
      );
  function tick(time) {
    const t = reduced.matches ? 1 : Math.min(1, (time - start) / 740);
    if (t >= 0.5 && current !== next) {
      current = next;
      refresh();
    }
    const fraction = t < 0.5 ? t * 2 : t * 2 - 2;
    rig.position.x = (-direction * Math.pow(fraction, 3) * width) / unit;
    turn = angle = direction * fraction * 1.6;
    draw();
    if (t < 1) requestAnimationFrame(tick);
    else busy = false;
  }
  requestAnimationFrame(tick);
}
dishes.forEach((dish, i) => {
  const button = document.createElement("button");
  button.ariaLabel = dish.name;
  button.onclick = () => change(i);
  $(".pager").append(button);
});
$("#prev").onclick = () => change(current - 1);
$("#next").onclick = () => change(current + 1);
$("#layers").onclick = () => {
  if (!busy) {
    layers(!open);
  }
};
let drag;
const surface = $("#scene");
surface.onpointerdown = (e) => {
  if (busy) return;
  arrival = 1;
  surface.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, angle, tilt };
};
surface.onpointermove = (e) => {
  if (busy) return;
  if (drag) {
    turn = drag.angle + (e.clientX - drag.x) * 0.009;
    tilt = T.MathUtils.clamp(
      drag.tilt + (e.clientY - drag.y) * 0.006,
      open ? -0.22 : -0.9,
      open ? 0.22 : 0.9,
    );
    move();
  } else if (!reduced.matches && !open) {
    mouseX = e.clientX / width - 0.5;
    mouseY = e.clientY / height - 0.5;
    draw();
  }
};
surface.onpointerup = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag = null;
  if (Math.hypot(dx, dy) < 5) {
    layers(!open);
  } else if (e.pointerType === "touch" && Math.abs(dx) > width * 0.25)
    change(current - Math.sign(dx));
};
surface.onpointercancel = () => {
  drag = null;
};
window.onkeydown = (e) => {
  if (dialog.open) return;
  if (e.key === "ArrowRight") change(current + 1);
  if (e.key === "ArrowLeft") change(current - 1);
  if (e.key === "Escape") layers(false);
};
let wheelTimer,
  scroll = 0,
  locked = false;
window.addEventListener(
  "wheel",
  (e) => {
    if (dialog.open || e.ctrlKey || height > innerHeight) return;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      locked = false;
      scroll = 0;
    }, 180);
    if (busy || locked) return;
    scroll += e.deltaY;
    if (Math.abs(scroll) < 35) return;
    locked = true;
    if ((scroll > 0 && !open) || (scroll < 0 && open)) layers(!open);
    else change(current + Math.sign(scroll));
  },
  { passive: true },
);
function panel(title, body) {
  $("article").innerHTML = '<h2 id="paneltitle">' + title + "</h2>" + body;
  if (!dialog.open) dialog.showModal();
}
const previews = [];
function preview(i) {
  if (previews[i]) return previews[i];
  const thumb = document.createElement("canvas");
  thumb.width = 680;
  thumb.height = 408;
  const lens = new T.OrthographicCamera(-2.85, 2.85, 1.71, -1.71, 0.1, 80);
  lens.position.z = 12;
  // Render a square-pixel crop with the existing WebGL context.
  const w = Math.min(width, (height * 5) / 3),
    h = w * 0.6;
  rig.clear();
  rig.add(models[i].model);
  models[i].separate(0);
  rig.position.set(0, 0, 0);
  rig.scale.setScalar(1);
  rig.rotation.set(0.49, -0.44, 0.31);
  renderer.setViewport(0, 0, w, h);
  renderer.render(scene, lens);
  const src = renderer.domElement,
    dpr = renderer.getPixelRatio();
  thumb
    .getContext("2d")
    .drawImage(src, 0, src.height - h * dpr, w * dpr, h * dpr, 0, 0, 680, 408);
  renderer.setViewport(0, 0, width, height);
  rig.clear();
  rig.add(models[current].model);
  draw();
  return (previews[i] = thumb);
}
let closing = false;
async function dismiss(target) {
  if (closing) return;
  closing = true;
  if (!reduced.matches) {
    const panels = dialog.classList.contains("selection")
      ? [...dialog.querySelectorAll("article button")].reverse()
      : [dialog];
    await Promise.all(
      panels.map(
        (el, i) =>
          el.animate(
            [
              { translate: "0 0" },
              {
                translate: dialog.classList.contains("basket")
                  ? "105% 0"
                  : "0 105%",
                opacity: 0,
              },
            ],
            {
              duration: 320,
              delay: i * 45,
              easing: "cubic-bezier(.55,0,.85,.4)",
              fill: "forwards",
            },
          ).finished,
      ),
    );
  }
  clearPoster();
  dialog.close();
  dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  dialog.classList.remove("selection", "basket");
  closing = false;
  if (typeof target === "number") change(target);
}
dialog.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
$("#menu").onclick = () => {
  if (busy) return;
  dialog.classList.add("selection");
  panel(
    "Nigiri",
    dishes
      .map(
        (d, i) =>
          `<button style="--dish:${d.color}" aria-current="${i === current}"><small>0${i + 1} / 03</small><b>${d.title}</b><span>${d.name} · £${d.price}</span></button>`,
      )
      .join(""),
  );
  dialog.querySelectorAll("article button").forEach((el, i) => {
    el.insertBefore(preview(i), el.lastChild);
    el.onclick = () => dismiss(i);
    if (!reduced.matches)
      el.animate([{ translate: "0 105%" }, { translate: "0 0" }], {
        duration: 580,
        delay: i * 75,
        fill: "backwards",
        easing: "cubic-bezier(.19,1,.22,1)",
      });
  });
};
function updateCount() {
  const count = order[current];
  $("#add").hidden = count > 0;
  $("#stepper").hidden = !count;
  $("output").textContent = count;
  const total = order.reduce((a, b) => a + b, 0);
  $("#bag").ariaLabel =
    "View order, " + total + (total === 1 ? " item" : " items");
  $("#count").textContent = total;
}
function receipt() {
  let total = 0;
  const rows = dishes
    .map((dish, i) => {
      if (!order[i]) return "";
      total += dish.price * order[i];
      return `<section class="portion" data-dish="${i}" style="--tone:${dish.color}">
      <div><h3>${dish.title}</h3><small>${dish.name} · £${dish.price} each</small>
      <div class="adjust"><button data-step="-1" aria-label="Remove one ${dish.name}">−</button>
      <output>${order[i]}</output><button data-step="1" aria-label="Add one ${dish.name}">+</button></div></div>
      <b>£${dish.price * order[i]}</b></section>`;
    })
    .join("");
  panel(
    "Your bag",
    total
      ? `<section class="items">${rows}</section>
    <section class="summary"><div aria-live="polite">Total <b>£${total}</b></div>
    <button class="action" id="save">Save my order</button></section>`
      : '<section class="empty"><h3>Your bag is empty</h3><button class="action" id="browse">Explore the menu →</button></section>',
  );
  if (!total) {
    $(".empty").prepend(preview(current));
    $("#browse").onclick = async () => {
      await dismiss();
      $("#menu").click();
    };
    return;
  }
  $("#save").onclick = () => showPoster(total);
  for (const row of dialog.querySelectorAll(".portion")) {
    const i = Number(row.dataset.dish);
    row.prepend(preview(i));
    for (const button of row.querySelectorAll("button"))
      button.onclick = () => {
        if (closing) return;
        const step = button.dataset.step;
        const scroll = $(".items").scrollTop;
        order[i] += Number(step);
        updateCount();
        receipt();
        if ($(".items")) $(".items").scrollTop = scroll;
        (
          dialog.querySelector(`[data-dish="${i}"] [data-step="${step}"]`) ||
          $("#browse") ||
          $("#close")
        ).focus({ preventScroll: true });
      };
  }
}
$("#bag").onclick = () => {
  if (busy) return;
  dialog.classList.add("basket");
  dialog.style.setProperty("--tone", dishes[current].color);
  dialog.style.setProperty(
    "--texture",
    stage.style.getPropertyValue("--texture"),
  );
  receipt();
  if (!reduced.matches)
    dialog.animate([{ translate: "100% 0" }, { translate: "0 0" }], {
      duration: 510,
      easing: "cubic-bezier(.19,1,.22,1)",
    });
};
$("#minus").onclick = () => {
  order[current] = Math.max(0, order[current] - 1);
  updateCount();
  if (!order[current]) $("#add").focus({ preventScroll: true });
};
$("#plus").onclick = $("#add").onclick = () => {
  const from = $("#quantity").getBoundingClientRect();
  order[current]++;
  updateCount();
  if (order[current] === 1) $("#plus").focus({ preventScroll: true });
  if (!reduced.matches) {
    $("output").animate([{ scale: 1.4 }, { scale: 1 }], 260);
    const to = $("#bag").getBoundingClientRect();
    const token = document.createElement("span");
    token.className = "token";
    token.textContent = "+1";
    stage.append(token);
    const x = from.right - 42,
      y = from.top - 17;
    const tx = to.left - 5,
      ty = to.top + 6;
    token.animate(
      [
        {
          transform: "translate(" + x + "px," + y + "px) scale(.5)",
          opacity: 0,
        },
        {
          transform: "translate(" + (x - 28) + "px," + (y - 65) + "px)",
          opacity: 1,
          offset: 0.25,
        },
        {
          transform: "translate(" + tx + "px," + ty + "px) scale(.35)",
          opacity: 0,
        },
      ],
      { duration: 1050, easing: "cubic-bezier(.3,0,.45,1)" },
    ).onfinish = () => {
      token.remove();
      $("#bag").animate([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], 320);
    };
  }
};
$("#close").onclick = () => dismiss();
dialog.onclick = (e) => {
  if (e.target === dialog) dismiss();
};
new ResizeObserver(resize).observe(stage);
resize();
refresh();
async function reveal() {
  await Promise.race([
    Promise.allSettled(
      ["400 1em Anton", '500 1em "DM Sans"', '700 1em "DM Sans"'].map((font) =>
        document.fonts.load(font),
      ),
    ),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
  stage.inert = false;
  if (reduced.matches) return;
  enter(performance.now());
  [
    "header",
    "h1",
    "#prev",
    "#next",
    "#layers",
    ".pager",
    ".copy h2",
    ".copy p",
    ".buy strong",
    "#quantity",
  ].forEach((selector, i) => {
    const offset =
      i === 2 ? "-40px 0" : i === 3 ? "40px 0" : i === 0 ? "0 -24px" : "0 32px";
    $(selector).animate(
      [
        { opacity: 0, translate: offset },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: 630,
        delay: i * 62,
        fill: "backwards",
        easing: "cubic-bezier(.2,.85,.22,1)",
      },
    );
  });
}
reveal();

const paper = document.createElement("canvas");
paper.width = paper.height = 160;
const ctx = paper.getContext("2d");
const data = ctx.createImageData(160, 160);
for (let i = 0; i < data.data.length; i += 4) {
  data.data[i] = data.data[i + 1] = data.data[i + 2] = Math.random() * 255;
  data.data[i + 3] = 255;
}
ctx.putImageData(data, 0, 0);
stage.style.setProperty("--texture", "url(" + paper.toDataURL() + ")");

let posterFrame, posterUrl;
function clearPoster() {
  cancelAnimationFrame(posterFrame);
  if (posterUrl) URL.revokeObjectURL(posterUrl);
  posterUrl = null;
}
function renderPieces(ids) {
  const ratio = renderer.getPixelRatio();
  const lens = new T.OrthographicCamera(-2.85, 2.85, 1.71, -1.71, 0.1, 80);
  lens.position.z = 12;
  try {
    renderer.setSize(1800 / ratio, 1080 / ratio, false);
    rig.position.set(0, 0, 0);
    rig.scale.setScalar(1);
    return ids.map((id, j) => {
      rig.clear();
      rig.add(models[id].model);
      models[id].separate(0);
      rig.rotation.set(0.52, j === 1 ? 0.43 : -0.44, j === 1 ? -0.38 : 0.4);
      renderer.render(scene, lens);
      const piece = document.createElement("canvas");
      piece.width = 1800;
      piece.height = 1080;
      piece.getContext("2d").drawImage(renderer.domElement, 0, 0, 1800, 1080);
      return piece;
    });
  } finally {
    rig.clear();
    rig.add(models[current].model);
    resize();
  }
}
function showPoster(total) {
  if (closing) return;
  const ids = dishes.map((_, i) => i).filter((i) => order[i]);
  const number = crypto
    .getRandomValues(new Uint32Array(1))[0]
    .toString(16)
    .padStart(8, "0")
    .toUpperCase();
  const date = new Date()
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
  panel(
    "Your poster",
    '<div class="art"><canvas width="640" height="800"></canvas></div><section class="posterActions"><button id="back">← Back to bag</button><a class="action" id="download" aria-disabled="true">Preparing PNG…</a></section>',
  );
  const canvas = $(".art canvas");
  $("#back").onclick = () => {
    clearPoster();
    receipt();
    $("#save").focus();
  };
  $("#back").focus();
  const pieces = renderPieces(ids);
  const slots = [
    [[400, 535, 843]],
    [
      [320, 427, 618],
      [493, 638, 608],
    ],
    [
      [260, 394, 490],
      [556, 526, 490],
      [305, 686, 484],
    ],
  ][ids.length - 1];
  function paint(target, t) {
    const ctx = target.getContext("2d"),
      s = target.width / 800;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const bg = ctx.createLinearGradient(100, 0, 700, 1000);
    ids.forEach((id, i) => bg.addColorStop(i / ids.length, dishes[id].color));
    bg.addColorStop(1, "#240e14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 800, 1000);
    const ease = (delay) =>
      1 - Math.pow(1 - Math.max(0, Math.min(1, (t - delay) / 0.56)), 4);
    function label(text, x, y, font, align = "left", max = 710) {
      ctx.fillStyle = "#fff4d9";
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillText(text, x, y, max);
    }
    const small = '700 21px "DM Sans"';
    label("NIGIRI   /   COLLECTION", 44, 57, small);
    label("#" + number, 756, 57, small, "right");
    ctx.globalAlpha = ease(0);
    ["MIDNIGHT", "SERVICE"].forEach((line, i) => {
      const font = "400 210px Anton";
      ctx.font = font;
      ctx.save();
      ctx.translate(400, 274 + i * 195 + (1 - ease(i * 0.1)) * 55);
      ctx.scale(716 / ctx.measureText(line).width, 1);
      label(line, 0, 0, font, "center", 2000);
      ctx.restore();
    });
    pieces.forEach((piece, j) => {
      const [x, y, w] = slots[j],
        p = ease(0.1 + j * 0.14);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(x + (j % 2 ? 180 : -180) * (1 - p), y + 190 * (1 - p));
      ctx.rotate((1 - p) * 0.45);
      ctx.shadowColor = "#18070688";
      ctx.shadowBlur = 29 * s;
      ctx.shadowOffsetY = 28 * s;
      ctx.drawImage(piece, -w / 2, -w * 0.3, w, w * 0.6);
      ctx.restore();
    });
    ctx.globalAlpha = ease(0.42);
    label(
      ids.map((i) => order[i] + " × " + dishes[i].title).join("     /     "),
      400,
      847,
      '700 30px "DM Sans"',
      "center",
    );
    ctx.fillStyle = "#fff4d998";
    ctx.fillRect(44, 881, 712, 1);
    label(date, 44, 947, small);
    label("£" + total, 756, 958, "400 64px Anton", "right");
    ctx.globalAlpha = 0.075;
    ctx.fillStyle = ctx.createPattern(paper, "repeat");
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillRect(0, 0, 800, 1000);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  const start = performance.now();
  function tick(now) {
    const t = reduced.matches ? 1 : Math.min(1, (now - start) / 1150);
    paint(canvas, t);
    if (t < 1) {
      posterFrame = requestAnimationFrame(tick);
      return;
    }
    const png = document.createElement("canvas");
    png.width = 2400;
    png.height = 3000;
    paint(png, 1);
    png.toBlob((blob) => {
      if (!canvas.isConnected || !dialog.open || closing) return;
      if (!blob) {
        $("#download").textContent = "Export failed";
        return;
      }
      posterUrl = URL.createObjectURL(blob);
      const link = $("#download");
      link.href = posterUrl;
      link.download = "midnight-service-" + number + ".png";
      link.removeAttribute("aria-disabled");
      link.textContent = "Download PNG ↓";
    }, "image/png");
  }
  posterFrame = requestAnimationFrame(tick);
}
