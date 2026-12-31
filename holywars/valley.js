// The valley is painted at native resolution. Integer coordinates keep edges crisp.
function paint(canvas, s, battle) {
  const ctx = canvas.getContext("2d"),
    w = (canvas.width = 560),
    h = (canvas.height = 114);
  let seed = 742;
  const rand = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((n * seed) / 2147483647);
  };
  function box(x, y, a, b, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  }
  function disk(x, y, r, c) {
    for (let i = -r; i <= r; i++) {
      let d = Math.round(Math.sqrt(r * r - i * i));
      box(x - d, y + i, 2 * d + 1, 1, c);
    }
  }
  const region = Math.min(4, Math.floor(s.stage / 5));
  const night = s.night,
    sky = night
      ? "#283c55"
      : battle
        ? ["#e4a478", "#bdad92", "#c28468", "#96b5bc", "#987676"][region]
        : "#91c4ca",
    cloud = night ? "#42556f" : "#fff0c9",
    dark = "#192f33",
    ink = "#283d3c",
    roof = "#a64831",
    light = "#ecb669",
    stone = "#ffdc9d";
  box(0, 0, w, h, sky);
  for (let [y, c] of [
    [23, "#afd0c8"],
    [36, "#e7d8ae"],
    [48, "#f8dc9e"],
  ])
    if (!night && !battle) box(0, y, w, 69, c);
  if (night) for (let i = 0; i < 65; i++) box(rand(w), rand(47), 1, 1, stone);
  disk(176, 31, 18, night ? "#ffedbf" : "#fff3bd");
  if (night) disk(169, 26, 15, sky);
  for (let i = 0; i < 20; i++) {
    let x = rand(565) - 10,
      y = 7 + rand(39);
    for (let k = 0; k < 6; k++)
      box(x + rand(42), y - rand(4), rand(34) + 6, 1 + rand(3), cloud);
  }
  for (let l = 0; l < 3; l++)
    for (let x = 0; x < w; x++) {
      let y = Math.round(
        40 +
          l * 12 +
          10 * Math.sin(x / 35 + 3 * l) +
          6 * Math.cos(x / 15) +
          3 * Math.sin(x / 7) +
          rand(2),
      );
      box(x, y, 1, h, [night ? "#42556f" : "#94aaa1", "#648b82", "#416b62"][l]);
      if (l === 0 && y < 34)
        box(
          x,
          y,
          1,
          Math.min(8, 34 - y + rand(3)),
          night ? "#84949d" : "#f8e4bd",
        );
      if (l === 2) box(x, y - rand(6), 1, 7, "#416b62");
    }
  box(0, 72, w, 42, "#8eb0a0");
  for (let i = 0; i < 120; i++)
    box(rand(w), 73 + rand(18), rand(18), 1, rand(2) ? "#efcf90" : "#618f85");
  function pine(x, y, size, c) {
    box(x - 1, y - size, 2, size, c);
    for (let i = 0; i < size * 0.87; i++) {
      let d = Math.floor(i * 0.21 * (0.8 + rand(6) / 10));
      box(x - d, y - size + i, d * 2 + 1, 1, c);
    }
  }
  for (let i = 0; i < 135; i++) {
    let x = rand(w);
    if (x < 115 || x > 240)
      pine(x, 82 + rand(6), 9 + rand(25), rand(2) ? "#335851" : "#2c4846");
  }
  function house(x, y, a, b, tower = false) {
    box(x - 1, y - b, a + 2, b, ink);
    box(x, y - b, a, b - 1, stone);
    box(x + a * 0.58, y - b, a * 0.42, b - 1, "#b47d54");
    for (let i = 0; i < (a * b) / 35; i++)
      box(x + rand(a - 2), y - b + rand(b), 2, 1, "#ce9460");
    for (let i = 4; i < a; i += 6) {
      box(x + i, y - b + 4, 2, 4, dark);
      box(x + i, y - b + 5, 1, 2, light);
    }
    box(x + Math.floor(a / 2) - 2, y - 7, 4, 7, ink);
    let height = tower ? a + 5 : Math.round(a * 0.54);
    box(x - 3, y - b - 1, a + 6, 2, ink);
    for (let i = 0; i < height; i++) {
      let inset = Math.floor(((a / 2 + 2) * i) / height);
      box(x - 2 + inset, y - b - 2 - i, a + 4 - 2 * inset, 1, "#603b32");
      box(x - 2 + inset, y - b - 2 - i, Math.ceil(a / 2) + 2 - inset, 1, roof);
      box(x - 2 + inset, y - b - 2 - i, 2, 1, "#eb8750");
    }
    if (tower) {
      let tip = y - b - height - 1;
      box(x + a / 2, tip - 9, 1, 10, dark);
      box(x + a / 2 - 3, tip - 6, 7, 1, dark);
    }
  }
  for (let x = 0; x < w; x++) {
    let y =
      80 + 7 * Math.sin(x / 73) - 7 * Math.cos(x / 63) + 2 * Math.sin(x / 15);
    box(
      x,
      y,
      1,
      45,
      ["#9baf64", "#c7a458", "#b2895a", "#779a86", "#abc2bc"][region],
    );
    box(x, y + 3, 1, 6, "#728a4f");
    box(
      x,
      95 + 5 * Math.sin(x / 42),
      1,
      26,
      ["#c3af56", "#b58751", "#c28848", "#84ada2", "#dce2cf"][region],
    );
  }
  for (let i = 0; i < 1400; i++)
    box(
      rand(w),
      87 + rand(27),
      1 + rand(4),
      1,
      ["#edc467", "#80924d", "#e7b354", "#657d47"][rand(4)],
    );
  for (let y = 0; y < 35; y++)
    box(316 - 3 * y + 13 * Math.sin(y / 5), y + 80, 6 + 0.55 * y, 1, "#efce86");
  for (let [x, y, a, b] of [
    [254, 84, 15, 9],
    [281, 84, 20, 13],
    [395, 81, 21, 12],
    [431, 84, 14, 12],
    [458, 89, 17, 10],
  ])
    house(x, y, a, b);
  if (s.built.inn) house(219, 90, 23, 15);
  if (s.built.yard) house(489, 85, 15, 28);
  if (s.built.abbey) house(305, 81, 14, 34, true);
  house(335, 80, 32, 26);
  house(361, 80, 15, 43, true);
  house(330, 81, 13, 32, true);
  house(345, 82, 19, 14);
  for (let i = 0; i < 7; i++) {
    box(320 + i * 10, 74, 7, 4, stone);
    box(320 + i * 10, 78, 10, 7, "#c79260");
  }
  box(349, 78, 6, 7, ink);
  for (let x of [279, 308, 388, 414, 440, 234, 482])
    pine(x, 89, 16 + rand(14), ink);
  for (let i = 0; i < 58; i++) {
    let x = rand(120);
    if (i % 2) x = w - x;
    pine(x, 110 + rand(14), 24 + rand(65), x < 34 || x > 520 ? dark : ink);
  }
  for (let x = 0; x < w; x++) {
    let y = 109 + 6 * Math.sin(x / 72) + rand(4);
    box(x, y, 1, 16, dark);
  }
  for (let i = 0; i < 6; i++) {
    let x = 203 + rand(58),
      y = 12 + rand(17);
    box(x, y, 2, 1, ink);
    box(x + 2, y + 1, 1, 1, ink);
    box(x + 3, y, 2, 1, ink);
  }
  if (night) box(0, 0, w, h, "#15243c66");
  // Standard bearer and watch, with reinforcements as the campaign grows.
  function guard(x, y, facing, enemy) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    const cloak = enemy ? "#622f34" : "#a0392e";
    box(-5, -13, 9, 12, dark);
    box(-4, -16, 7, 5, dark);
    box(-3, -18, 6, 4, "#dbdabb");
    box(-4, -15, 9, 1, "#f6e3ac");
    box(1, -13, 2, 1, light);
    box(-4, -10, 6, 6, cloak);
    box(-6, -7, 4, 6, cloak);
    box(-4, -2, 3, 3, dark);
    box(2, -2, 3, 3, dark);
    box(4, -19, 1, 18, "#573525");
    box(4, -22, 1, 4, stone);
    box(0, -10, 7, 7, light);
    box(1, -9, 5, 5, cloak);
    if (!enemy) {
      box(3, -9, 1, 5, stone);
      box(2, -8, 3, 1, stone);
    }
    ctx.restore();
  }
  box(118, 50, 2, 57, dark);
  box(118, 47, 2, 3, stone);
  for (let i = 0; i < 30; i++)
    box(
      118 - i,
      52 + Math.round(Math.sin(i / 6) * 2),
      1,
      17 - (i > 20 ? i - 20 : 0),
      i < 16 ? "#b3432d" : "#862d28",
    );
  box(109, 56, 2, 13, stone);
  box(105, 60, 10, 2, stone);
  guard(120, 105, 1, false);
  if (s.stage > 1) guard(136, 106, 1, false);
  if (s.stage > 6) guard(152, 106, 1, false);
  if (!battle) return;
  function beast(x, y, c) {
    box(x - 10, y - 9, 18, 8, c);
    box(x - 13, y - 7, 6, 6, c);
    box(x - 9, y - 2, 3, 4, dark);
    box(x + 4, y - 2, 3, 4, dark);
    box(x - 8, y - 12, 2, 5, c);
    box(x - 11, y - 6, 1, 1, stone);
    box(x - 15, y - 5, 2, 2, stone);
    box(x + 8, y - 10, 2, 4, c);
  }
  if ([0, 5, 9, 20].includes(s.stage)) {
    beast(215, 105, "#52372d");
    if (s.stage) beast(243, 105, dark);
  } else if (s.stage === 1) {
    for (let x of [208, 220, 235]) {
      box(x, 86, 4, 3, dark);
      box(x - 4, 84, 5, 3, ink);
      box(x + 3, 84, 5, 3, ink);
    }
  } else if (s.stage === 10) {
    disk(216, 102, 8, "#9c532f");
    box(213, 97, 4, 1, light);
  } else if (s.stage === 21) {
    for (let x of [212, 238]) {
      for (let i = 0; i < 17; i++)
        box(x + Math.sin(i / 3) * 3, 105 - i, 5, 2, ink);
      box(x - 6, 87, 10, 5, dark);
      box(x - 4, 88, 2, 1, light);
    }
  } else if ([4, 7, 8, 15, 16, 17, 18, 24].includes(s.stage)) {
    ctx.save();
    ctx.translate(225, 105);
    ctx.scale(1.7, 1.7);
    guard(0, 0, -1, true);
    ctx.restore();
  } else for (let x of [212, 227, 242]) guard(x, 105, -1, true);
}
