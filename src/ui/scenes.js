// The landscapes of the in-between worlds, one per world. Everything is drawn with simple shapes
// on the 2D canvas of src/ui/screens/flight.js – no image files.
//
// A scene has
//   backdrop(env)   sky, horizon and the ground beside the path
//   road            [band colour, band colour] of the path
//   step, offset    distance between the things along the path, and how far beside it they stand
//   prop(env, x, y, u, side, k)   one thing beside the path: (x, y) is its foot on the ground,
//                                 u its size (one unit = the picture's height at that distance)
//   overlay(env)    optional, drawn over everything else (mist, fireflies, stalactites)
//
// env: { g, W, H, hz (horizon y), t (seconds), heading, pos, farbe (world colour), calm }

const wrap01 = (v) => ((v % 1) + 1) % 1;
const rnd = (i, k = 0.6180339887) => (i * k) % 1; // fixed "random" numbers, the same on every frame

/** Screen x of something far away at compass position `a` (0 … 1); it drifts when the path turns. */
const far = (env, a, k = 0.08) => (wrap01(a - env.heading * k) * 1.3 - 0.15) * env.W;

function band(env, y0, y1, c0, c1) {
  const { g, W } = env;
  const grad = g.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, c0);
  grad.addColorStop(1, c1);
  g.fillStyle = grad;
  g.fillRect(0, y0, W, y1 - y0 + 1);
}

function stars(env, n = 70) {
  const { g, W, hz, t, heading } = env;
  g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.7 + i);
    g.beginPath();
    g.arc(wrap01(rnd(i) - heading * 0.06) * W, rnd(i, 0.7548776662) * hz * 0.92, 0.6 + rnd(i, 0.3819660113) * 1.3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** The light of the world on the horizon – that is where the flight is heading. */
function worldGlow(env, strength = 'aa') {
  const { g, W, hz, farbe } = env;
  const light = g.createRadialGradient(W / 2, hz, 0, W / 2, hz, W * 0.5);
  light.addColorStop(0, farbe + strength);
  light.addColorStop(1, farbe + '00');
  g.fillStyle = light;
  g.fillRect(0, 0, W, hz + 1);
}

/** A row of hills (or, with `jag`, of jagged rocks) along the horizon. */
function ridge(env, color, height, rough, k, seed, jag = 0) {
  const { g, W, H, hz, heading } = env;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, hz + 1);
  for (let x = 0; x <= W; x += 8) {
    const u = x / W + heading * k + seed;
    let n = Math.sin(u * 6.3) * 0.5 + Math.sin(u * 14.9 + 1) * 0.3 + Math.sin(u * 31 + 2) * 0.12;
    if (jag) n = n * 0.35 + (1 - Math.abs(((u * jag) % 1) - 0.5) * 2) * 1.2 - 0.5;
    g.lineTo(x, hz - height * H - n * rough * H);
  }
  g.lineTo(W, hz + 1);
  g.fill();
}

function glow(g, x, y, r, color, blur = 3) {
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = r * blur;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  g.shadowBlur = 0;
}

function poly(g, color, points) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
}

function clouds(env, color, n, speed) {
  const { g, W, H, hz, t, heading, calm } = env;
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = (wrap01(rnd(i, 0.37) + (calm ? 0 : t * speed * 0.004) - heading * 0.05) * 1.4 - 0.2) * W;
    const y = hz * (0.18 + rnd(i, 0.61) * 0.55);
    for (const [dx, rx] of [[0, 0.07], [0.045, 0.05], [-0.04, 0.045]]) {
      g.beginPath();
      g.ellipse(x + dx * W, y, rx * W, 0.028 * H, 0, 0, 7);
      g.fill();
    }
  }
}

/** Little lights on water that slide towards the camera. */
function glints(env, color) {
  const { g, W, H, hz, pos } = env;
  g.fillStyle = color;
  for (let i = 0; i < 30; i++) {
    const u = wrap01(rnd(i) + pos * 0.012);
    g.globalAlpha = 0.12 + u * 0.3;
    g.fillRect(rnd(i, 0.37) * W, hz + (H - hz) * u * u, 6 + u * 34, 1 + u * 2);
  }
  g.globalAlpha = 1;
}

function post(g, x, y, height, width, color) {
  g.strokeStyle = color;
  g.lineWidth = Math.max(1, width);
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - height);
  g.stroke();
}

// --- things on the horizon ------------------------------------------------------------------

function lighthouse(env, x, size, phase) {
  const { g, H, hz, t, calm } = env;
  const h = size * H;
  poly(g, '#e9e4f5', [[x - h * 0.11, hz], [x + h * 0.11, hz], [x + h * 0.07, hz - h], [x - h * 0.07, hz - h]]);
  poly(g, '#d0445f', [[x - h * 0.095, hz - h * 0.35], [x + h * 0.095, hz - h * 0.35], [x + h * 0.085, hz - h * 0.6], [x - h * 0.085, hz - h * 0.6]]);
  const swing = calm ? 0.4 : Math.sin(t * 0.7 + phase);
  g.globalAlpha = 0.22;
  poly(g, '#fff3b0', [[x, hz - h * 1.08], [x + swing * h * 3.2, hz - h * 1.5], [x + swing * h * 3.2, hz - h * 0.7]]);
  g.globalAlpha = 1;
  glow(g, x, hz - h * 1.08, h * 0.09, '#fff3b0', 4);
}

function house(env, x, size, color) {
  const { g, H, hz } = env;
  const s = size * H;
  g.fillStyle = color;
  g.fillRect(x - s, hz - s * 1.1, s * 2, s * 1.1 + 1);
  poly(g, color, [[x - s * 1.25, hz - s * 1.1], [x + s * 1.25, hz - s * 1.1], [x, hz - s * 2.1]]);
  g.fillStyle = '#ffd95a';
  g.fillRect(x - s * 0.55, hz - s * 0.8, s * 0.45, s * 0.45);
  g.fillRect(x + s * 0.2, hz - s * 0.8, s * 0.45, s * 0.45);
}

function windmill(env, x, size, phase) {
  const { g, H, hz, t, calm } = env;
  const h = size * H;
  poly(g, '#1a2a4a', [[x - h * 0.16, hz], [x + h * 0.16, hz], [x + h * 0.08, hz - h], [x - h * 0.08, hz - h]]);
  g.strokeStyle = '#c9d8f0';
  g.lineWidth = Math.max(1.5, h * 0.05);
  const turn = calm ? phase : t * 0.9 + phase;
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2;
    g.beginPath();
    g.moveTo(x, hz - h);
    g.lineTo(x + Math.cos(a) * h * 0.7, hz - h + Math.sin(a) * h * 0.7);
    g.stroke();
  }
}

function island(env, x, size) {
  const { g, H, hz } = env;
  const s = size * H;
  g.fillStyle = '#2a1c4a';
  g.beginPath();
  g.ellipse(x, hz, s * 2.2, s * 0.6, 0, Math.PI, 0);
  g.fill();
  g.strokeStyle = '#2a1c4a';
  g.lineWidth = Math.max(1.5, s * 0.16);
  g.beginPath();
  g.moveTo(x, hz - s * 0.5);
  g.quadraticCurveTo(x + s * 0.4, hz - s * 1.4, x + s * 0.2, hz - s * 2.2);
  g.stroke();
  for (const a of [-2.6, -2, -1.2, -0.5, 0.1]) {
    g.beginPath();
    g.moveTo(x + s * 0.2, hz - s * 2.2);
    g.quadraticCurveTo(x + s * 0.2 + Math.cos(a) * s * 0.6, hz - s * 2.5 + Math.sin(a) * s * 0.3, x + s * 0.2 + Math.cos(a) * s * 1.1, hz - s * 2.0 + Math.sin(a) * s * 0.5);
    g.stroke();
  }
}

function peak(env, x, size, color) {
  const { g, H, hz } = env;
  const h = size * H;
  poly(g, color, [[x - h * 0.9, hz + 1], [x, hz - h], [x + h * 0.9, hz + 1]]);
  poly(g, '#e8ecff', [[x - h * 0.22, hz - h * 0.75], [x, hz - h], [x + h * 0.22, hz - h * 0.75], [x + h * 0.08, hz - h * 0.68], [x - h * 0.05, hz - h * 0.78]]);
}

function castle(env, x, size) {
  const { g, H, hz } = env;
  const s = size * H;
  g.fillStyle = '#1a0d22';
  for (const [dx, w, h] of [[-1.5, 0.5, 1.5], [-0.75, 0.6, 1.0], [0, 0.7, 2.1], [0.75, 0.6, 1.2], [1.5, 0.5, 1.7]]) {
    g.fillRect(x + (dx - w / 2) * s, hz - h * s, w * s, h * s + 1);
    poly(g, '#1a0d22', [[x + (dx - w / 2 - 0.08) * s, hz - h * s], [x + (dx + w / 2 + 0.08) * s, hz - h * s], [x + dx * s, hz - (h + 0.55) * s]]);
  }
  g.fillStyle = '#ff9d5a';
  for (const [dx, dy] of [[-1.5, 1.0], [0, 1.6], [0, 1.0], [0.75, 0.7], [1.5, 1.2], [-0.75, 0.6]]) {
    g.fillRect(x + (dx - 0.08) * s, hz - dy * s, 0.16 * s, 0.22 * s);
  }
}

// --- things beside the path -----------------------------------------------------------------

const lampPost = (color) => (env, x, y, u) => {
  post(env.g, x, y, u * 0.16, u * 0.012, '#0c0926');
  glow(env.g, x, y - u * 0.16, Math.max(1.2, u * 0.015), color || env.farbe);
};

function flower(env, x, y, u, side, k) {
  const { g } = env;
  const color = ['#ffe066', '#ff9d7a', '#fff3b0'][k % 3];
  post(g, x, y, u * 0.1, u * 0.008, '#2f6a3a');
  glow(g, x, y - u * 0.1, Math.max(1.2, u * 0.02), color, 2.5);
}

function flag(env, x, y, u, side, k) {
  const { g, t, calm } = env;
  post(g, x, y, u * 0.22, u * 0.01, '#c9d8f0');
  const wave = calm ? 0 : Math.sin(t * 5 + k) * u * 0.012;
  poly(g, ['#5fd6e8', '#ffe066', '#ff7a90'][k % 3], [[x, y - u * 0.22], [x + u * 0.09, y - u * 0.19 + wave], [x, y - u * 0.16]]);
}

function crystal(env, x, y, u, side, k) {
  const { g } = env;
  const color = ['#ffa64d', '#5fd6e8', '#f58bd8'][k % 3];
  const h = u * (0.1 + rnd(k) * 0.08);
  g.shadowColor = color;
  g.shadowBlur = h * 0.8;
  poly(g, color, [[x - h * 0.28, y], [x - h * 0.2, y - h * 0.7], [x, y - h], [x + h * 0.2, y - h * 0.7], [x + h * 0.28, y]]);
  g.shadowBlur = 0;
}

function tree(env, x, y, u, side, k) {
  const { g } = env;
  const w = u * 0.07;
  g.fillStyle = '#0d1f1c';
  g.fillRect(x - w / 2, y - u * 1.6, w, u * 1.6);
  g.beginPath();
  g.ellipse(x - side * u * 0.1, y - u * 1.1, u * 0.3, u * 0.22, 0, 0, 7);
  g.fill();
  glow(g, x - side * w * 0.2, y - u * (0.2 + rnd(k) * 0.3), Math.max(1, u * 0.012), '#9be7c0', 3); // a glow-worm
}

function buoy(env, x, y, u, side, k) {
  const { g, t, calm } = env;
  const bob = calm ? 0 : Math.sin(t * 2 + k) * u * 0.01;
  g.fillStyle = '#d0445f';
  g.beginPath();
  g.arc(x, y - u * 0.03 + bob, Math.max(1.5, u * 0.035), 0, 7);
  g.fill();
  post(g, x, y - u * 0.05 + bob, u * 0.07, u * 0.008, '#e9e4f5');
  glow(g, x, y - u * 0.12 + bob, Math.max(1, u * 0.012), '#fff3b0', 4);
}

function dotRock(env, x, y, u, side, k) {
  const { g } = env;
  const h = u * (0.16 + rnd(k) * 0.1);
  poly(g, '#3a2058', [[x - h * 0.35, y], [x - h * 0.1, y - h], [x + h * 0.15, y - h * 0.8], [x + h * 0.38, y]]);
  // two little dots above, like on ä, ö and ü
  glow(g, x - h * 0.16, y - h * 1.25, Math.max(1, h * 0.09), '#f58bd8', 3);
  glow(g, x + h * 0.16, y - h * 1.25, Math.max(1, h * 0.09), '#f58bd8', 3);
}

function pillar(env, x, y, u, side, k) {
  const { g } = env;
  const h = u * (0.5 + rnd(k) * 0.5);
  const w = u * 0.09;
  poly(g, '#2a2c5e', [[x - w / 2, y], [x - w * 0.38, y - h], [x + w * 0.38, y - h], [x + w / 2, y]]);
  poly(g, '#e8ecff', [[x - w * 0.38, y - h], [x + w * 0.38, y - h], [x + w * 0.3, y - h * 0.92], [x - w * 0.3, y - h * 0.94]]);
}

function torch(env, x, y, u, side, k) {
  const { g, t, calm } = env;
  post(g, x, y, u * 0.18, u * 0.014, '#1a0d22');
  const flick = calm ? 1 : 0.85 + 0.25 * Math.sin(t * 11 + k * 2);
  glow(g, x, y - u * 0.2, Math.max(1.2, u * 0.02 * flick), '#ff9d5a', 4);
}

// --- the ten landscapes -------------------------------------------------------------------------

const SCENES = {
  // Leuchtturm-Bucht: a pier over the sea, two lighthouses
  bucht: {
    road: ['#6b4a35', '#5c3f2d'],
    step: 6.5,
    offset: 0.18,
    prop: lampPost('#fff3b0'),
    backdrop(env) {
      band(env, 0, env.hz, '#0d1038', '#1c3566');
      stars(env);
      worldGlow(env, '66');
      glow(env.g, far(env, 0.78, 0.03), env.hz * 0.3, env.H * 0.04, '#fff7d6', 1.5);
      ridge(env, '#152a52', 0.02, 0.02, 0.06, 2);
      lighthouse(env, far(env, 0.2), 0.17, 0);
      lighthouse(env, far(env, 0.84), 0.12, 2);
      band(env, env.hz, env.H, '#0c1c44', '#12386a');
      glints(env, '#bfe9ff');
    },
  },
  // Grundreihen-Tal: green hills and a little village
  tal: {
    road: ['#5a4a35', '#4e402e'],
    step: 6.5,
    offset: 0.2,
    prop: lampPost(),
    backdrop(env) {
      band(env, 0, env.hz, '#0f1a3a', '#24485a');
      stars(env, 50);
      worldGlow(env, '77');
      ridge(env, '#1b4a36', 0.09, 0.05, 0.05, 1);
      ridge(env, '#143a2a', 0.03, 0.035, 0.09, 4);
      [0.12, 0.3, 0.62, 0.74, 0.9].forEach((a, i) => house(env, far(env, a, 0.09), 0.022 + (i % 2) * 0.008, '#0f2a22'));
      band(env, env.hz, env.H, '#0f2a22', '#18402e');
    },
  },
  // Glühwiesen: meadows full of glowing flowers and fireflies
  wiesen: {
    road: ['#4f5a2e', '#455027'],
    step: 3.2,
    offset: 0.3,
    prop: flower,
    backdrop(env) {
      band(env, 0, env.hz, '#1a1040', '#4a2f6a');
      stars(env, 45);
      worldGlow(env, '88');
      ridge(env, '#2a3f2a', 0.06, 0.04, 0.05, 3);
      ridge(env, '#1f3322', 0.02, 0.03, 0.09, 7);
      band(env, env.hz, env.H, '#16301f', '#20462a');
    },
    overlay(env) {
      const { g, W, H, t, calm } = env;
      for (let i = 0; i < 16; i++) {
        const x = wrap01(rnd(i) + (calm ? 0 : Math.sin(t * 0.3 + i) * 0.02)) * W;
        const y = H * (0.3 + rnd(i, 0.71) * 0.6) + (calm ? 0 : Math.sin(t * 0.9 + i * 2) * 8);
        g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i);
        glow(g, x, y, 1.8, '#ffe066', 4);
      }
      g.globalAlpha = 1;
    },
  },
  // Windhöhen: mountains, drifting clouds, windmills
  wind: {
    road: ['#4a5878', '#42506e'],
    step: 6.5,
    offset: 0.22,
    prop: flag,
    backdrop(env) {
      band(env, 0, env.hz, '#0f1a44', '#2b5d86');
      stars(env, 40);
      worldGlow(env, '66');
      clouds(env, '#ffffff26', 6, 1);
      ridge(env, '#22406a', 0.1, 0.05, 0.04, 5, 4);
      ridge(env, '#1a3156', 0.04, 0.04, 0.08, 2);
      [0.18, 0.55, 0.8].forEach((a, i) => windmill(env, far(env, a, 0.085), 0.11 - i * 0.02, i * 1.3));
      band(env, env.hz, env.H, '#1a2c45', '#263e5a');
    },
  },
  // Murmelhöhlen: a cave with glowing crystals and stalactites
  hoehle: {
    road: ['#4a3a44', '#40323c'],
    step: 4.4,
    offset: 0.26,
    prop: crystal,
    backdrop(env) {
      band(env, 0, env.hz, '#0e0914', '#2c1b22');
      worldGlow(env, '55');
      ridge(env, '#1c1220', 0.07, 0.05, 0.05, 6, 5);
      ridge(env, '#150d18', 0.02, 0.04, 0.09, 1, 7);
      band(env, env.hz, env.H, '#150d18', '#261a2a');
    },
    overlay(env) {
      const { g, W, H } = env;
      for (let i = 0; i < 14; i++) {
        const x = far(env, rnd(i), 0.12);
        const len = H * (0.06 + rnd(i, 0.41) * 0.14);
        const w = W * (0.012 + rnd(i, 0.83) * 0.016);
        poly(g, '#0a0610', [[x - w, 0], [x + w, 0], [x, len]]);
      }
    },
  },
  // Wolkenwald: tall trunks on both sides, mist on the ground
  wald: {
    road: ['#3e4a3a', '#364232'],
    step: 5.5,
    offset: 0.34,
    prop: tree,
    backdrop(env) {
      band(env, 0, env.hz, '#0c1a2e', '#1f4250');
      stars(env, 35);
      worldGlow(env, '66');
      clouds(env, '#ffffff1f', 5, 0.6);
      ridge(env, '#12302c', 0.1, 0.03, 0.05, 2, 14);
      ridge(env, '#0d2420', 0.04, 0.03, 0.09, 5, 9);
      band(env, env.hz, env.H, '#0f2420', '#17342c');
    },
    overlay(env) {
      const { g, W, H, hz } = env;
      const mist = g.createLinearGradient(0, hz - H * 0.06, 0, hz + H * 0.12);
      mist.addColorStop(0, '#cfe9ff00');
      mist.addColorStop(0.5, '#cfe9ff26');
      mist.addColorStop(1, '#cfe9ff00');
      g.fillStyle = mist;
      g.fillRect(0, hz - H * 0.06, W, H * 0.18);
    },
  },
  // Ferne Inseln: a sandbank through the evening sea, palm islands
  inseln: {
    road: ['#8a7450', '#7c6846'],
    step: 7.5,
    offset: 0.45,
    prop: buoy,
    backdrop(env) {
      band(env, 0, env.hz, '#1b1040', '#8a4468');
      stars(env, 40);
      glow(env.g, far(env, 0.5, 0.03), env.hz * 0.86, env.H * 0.09, '#ffc27a', 1.2);
      worldGlow(env, '55');
      [0.1, 0.36, 0.68, 0.9].forEach((a, i) => island(env, far(env, a, 0.07), 0.03 + (i % 2) * 0.014));
      band(env, env.hz, env.H, '#24194e', '#3d2c6c');
      glints(env, '#ffd9a8');
    },
  },
  // Umlaut-Klippen: jagged cliffs, rocks with two little dots
  klippen: {
    road: ['#4a3466', '#422e5c'],
    step: 5.5,
    offset: 0.3,
    prop: dotRock,
    backdrop(env) {
      band(env, 0, env.hz, '#1a0c33', '#5e2c6a');
      stars(env, 55);
      worldGlow(env, '77');
      ridge(env, '#3a1c52', 0.12, 0.07, 0.04, 3, 6);
      ridge(env, '#2a1440', 0.04, 0.06, 0.08, 8, 9);
      band(env, env.hz, env.H, '#1c1030', '#2e1a48');
    },
  },
  // Riesenberge: enormous snowy mountains, giant standing stones
  berge: {
    road: ['#474a80', '#3f4274'],
    step: 8,
    offset: 0.34,
    prop: pillar,
    backdrop(env) {
      band(env, 0, env.hz, '#0d1238', '#3a3a7a');
      stars(env, 80);
      worldGlow(env, '66');
      [[0.08, 0.2], [0.3, 0.27], [0.52, 0.17], [0.72, 0.3], [0.93, 0.22]].forEach(([a, s], i) => peak(env, far(env, a, 0.05), s, i % 2 ? '#262a66' : '#1f2258'));
      ridge(env, '#191c4a', 0.02, 0.03, 0.09, 4);
      band(env, env.hz, env.H, '#161a3a', '#222852');
    },
  },
  // Schloss Wirrwarr: storm clouds and the castle straight ahead
  schloss: {
    road: ['#4a2f44', '#42293c'],
    step: 6.5,
    offset: 0.2,
    prop: torch,
    backdrop(env) {
      band(env, 0, env.hz, '#140a24', '#40183c');
      stars(env, 25);
      worldGlow(env, '66');
      clouds(env, '#5a1e4a66', 8, 2.2);
      ridge(env, '#241030', 0.03, 0.04, 0.07, 6, 5);
      castle(env, far(env, 0.5, 0.025), 0.085);
      band(env, env.hz, env.H, '#150c1e', '#26142c');
    },
  },
};

/** The landscape of a world (`world.landschaft` in the curriculum). */
export function sceneFor(world) {
  return SCENES[world.landschaft] || SCENES.tal;
}

export const sceneNames = () => Object.keys(SCENES);
