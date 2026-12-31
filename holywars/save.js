const slot = "holywars.vale.2";
function legacy(d) {
  if (!d || !("saveTime" in d && "gold" in d && "peasants" in d))
    throw Error("Unrecognized save");
  const s = fresh();
  const num = (k) => Math.min(cap, Math.max(0, Math.floor(Number(d[k])) || 0));
  const flag = (k) => String(d[k]) === "true";
  for (let k of goods) s.stock[k] = num(k);
  s.night = d.DayNight === "night";
  s.stock.shards = num("relicFragment");
  s.partial = true;
  s.record.events.clicks = num("timesClicked");
  if (num("papermills")) s.built.mill = true;
  if (flag("commandPostOpened")) s.built.command = true;
  if (num("acolytes")) s.built.acolytes = true;
  if (num("priests")) s.built.priests = true;
  if (num("bishops")) s.built.bishop = true;
  if (typeof d.KingdomName === "string")
    s.name = d.KingdomName.slice(0, 24) || s.name;
  const map = {
    peasant: ["peasants", "tavernpeasants"],
    logger: ["lumberjacks", "tavernlumberjacks"],
    miner: ["miners", "tavernminers"],
    collier: ["coalminers"],
    page: ["personPage"],
    squire: ["squires"],
    knight: ["knights"],
    paladin: ["paladins"],
    scribe: ["scribes"],
  };
  for (let [k, names] of Object.entries(map))
    s.crew[k] = Math.min(
      100,
      names.reduce((v, n) => v + num(n), 0),
    );
  for (let [k, v] of Object.entries({
    yard: "barracksOpened",
    mine: "minesOpened",
    church: "churchOpened",
    forge: "forgeOpened",
    saw: "lumbermillOpened",
    guild: "pGoldUpgrade",
    abbey: "cathUpgrade",
  }))
    if (flag(v)) s.built[k] = true;
  if (num("taverns")) s.built.inn = true;
  plates.forEach((p, i) => {
    if (flag("bought" + p + "Pendant")) s.built["plate" + i] = true;
  });
  s.stage =
    "Boar Goblins Bandits Hermit Ogre Hellhounds Pixie Armor Ooze Dwarf Archmage Succubus UBarracks Necromancer EarthElemental FireElemental WindElemental WaterElemental Thaumaturge Cerberus Ouro Boros"
      .split(" ")
      .filter((k) => flag("defeated" + k)).length;
  note(s, "Original kingdom restored. Visit Quests to help the parishes.");
  return s;
}
function readSave(raw) {
  if (!raw || raw.length > 250000) throw Error("Invalid size");
  let d;
  try {
    d = JSON.parse(raw);
  } catch {
    d = JSON.parse(
      raw
        .split("")
        .map((c) => String.fromCharCode(c.charCodeAt(0) ^ 6))
        .join(""),
    );
  }
  if (d?.version !== 2) return legacy(d);
  const s = fresh();
  function check(ok) {
    if (!ok) throw Error("Invalid save");
  }
  function count(v, max = cap) {
    check(Number.isInteger(v) && v >= 0 && v <= max);
    return v;
  }
  check(
    typeof d.name === "string" && d.name.trim().length && d.name.length <= 24,
  );
  s.name = d.name;
  for (let k of goods) {
    let n = d.stock[k];
    if (n === undefined && ["paper", "tomes", "coal"].includes(k)) n = 0;
    check(Number.isFinite(n) && n >= 0 && n <= cap);
    s.stock[k] = n;
  }
  for (let k of keys(jobs))
    s.crew[k] = count(
      k === "collier" && d.crew[k] === undefined ? 0 : d.crew[k],
      100,
    );
  for (let k of [...keys(works), "glade"])
    if (d.built[k] === true) s.built[k] = true;
  for (let k of keys(s)) {
    if (k === "millLevel" || k === "partial") continue;
    if (typeof s[k] === "boolean") {
      check(typeof d[k] === "boolean");
      s[k] = d[k];
    }
    if (typeof s[k] === "number") s[k] = count(d[k], k === "stage" ? 25 : cap);
  }
  check(
    Array.isArray(d.aid) &&
      d.aid.length <= 5 &&
      Array.isArray(d.legacy) &&
      d.legacy.length <= 3,
  );
  s.aid = d.aid.map((v) => count(v, 1));
  s.legacy = d.legacy.map((v) => count(v, 2));
  check(
    new Set(s.legacy).size === s.legacy.length &&
      s.marks + s.legacy.length === s.wins,
  );
  check(
    Array.isArray(d.log) &&
      d.log.every((v) => typeof v === "string" && v.length <= 240),
  );
  s.log = d.log.slice(0, 16);
  if (d.journey) {
    const { i, left, unit } = d.journey;
    count(i, 4);
    count(left, 55);
    check(
      left > 0 &&
        Object.hasOwn(jobs, unit) &&
        jobs[unit][4] &&
        s.crew[unit] > 0,
    );
    s.journey = { i, left, unit };
  }
  s.millLevel = s.built.mill
    ? count(d.millLevel === undefined ? 0 : d.millLevel, 5)
    : 0;
  for (const k of keys(s.prefs))
    if (typeof d.prefs?.[k] === "boolean") s.prefs[k] = d.prefs[k];
  s.partial = !d.record || d.partial === true;
  for (const source of ["record", "previous"]) {
    for (const group of keys(s[source]))
      for (const k of keys(s[source][group])) {
        const n = d[source]?.[group]?.[k];
        if (n === undefined) continue;
        check(Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER);
        s[source][group][k] = n;
      }
  }
  if (!d.record)
    Object.assign(s.record.events, {
      seconds: s.seconds,
      gathers: s.gathers,
      quests: s.trips,
      losses: s.losses,
      victories: s.stage,
      relief: s.aid.length,
      builds: keys(works).filter((k) => s.built[k]).length,
    });
  return s;
}
function load() {
  try {
    let raw = localStorage.getItem(slot);
    if (!raw) {
      if (
        localStorage.getItem("saveTime") &&
        localStorage.getItem("peasants") &&
        localStorage.getItem("gold")
      )
        return legacy(localStorage);
      return start();
    }
    let s;
    try {
      // Validate before applying offline income.
      s = readSave(raw);
    } catch {
      raw = localStorage.getItem(slot + ".backup");
      s = readSave(raw);
      note(s, "Recovered the previous save.");
    }
    let dt = 0;
    try {
      dt = Math.min(
        14400,
        Math.floor(
          (Date.now() - Number(JSON.parse(raw).saved || Date.now())) / 1000,
        ),
      );
    } catch {}
    // Switch pre-classic local saves once. Subsequent choices persist, including light.
    if (!JSON.parse(raw).classicTheme) s.night = true;
    if (dt > 0) advance(s, dt);
    if (dt > 59)
      note(s, "While away · " + Math.floor(dt / 60) + " min of work.");
    return s;
  } catch {
    locked = true;
    return start();
  }
}
function save(s) {
  if (locked) return;
  try {
    const prev = localStorage.getItem(slot);
    if (prev) {
      try {
        readSave(prev);
        localStorage.setItem(slot + ".backup", prev);
      } catch {}
    }
    localStorage.setItem(
      slot,
      JSON.stringify({ ...s, classicTheme: true, saved: Date.now() }),
    );
  } catch {
    locked = true;
  }
}
