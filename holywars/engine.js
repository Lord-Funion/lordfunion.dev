const cap = 1e12;
const keys = Object.keys;
function counters() {
  const blank = (list) => Object.fromEntries(list.map((k) => [k, 0]));
  return {
    received: blank(goods),
    manual: blank(goods),
    spent: blank(goods),
    hired: blank(keys(jobs)),
    joined: blank(keys(jobs)),
    retired: blank(keys(jobs)),
    events: blank([
      "clicks",
      "orders",
      "counters",
      "convoys",
      "withdrawals",
      "trades",
      "quests",
      "relief",
      "builds",
      "seconds",
      "gathers",
      "victories",
      "losses",
    ]),
  };
}
function fresh() {
  return {
    version: 2,
    record: counters(),
    previous: counters(),
    millLevel: 0,
    prefs: { showAll: false, exact: false, hideGather: false, hints: true },
    partial: false,
    name: "Alderwick",
    stock: Object.fromEntries(goods.map((k) => [k, 0])),
    crew: Object.fromEntries(keys(jobs).map((k) => [k, 0])),
    built: {},
    stage: 0,
    aid: [],
    journey: null,
    seconds: 0,
    trips: 0,
    gathers: 0,
    losses: 0,
    wins: 0,
    marks: 0,
    legacy: [],
    night: true,
    quiet: false,
    large: false,
    sound: false,
    feed: true,
    hard: false,
    log: [],
  };
}
function start(s = fresh()) {
  s.stock.gold = s.legacy.includes(0) ? 150 : 20;
  s.stock.grain = s.legacy.includes(0) ? 150 : 5;
  s.stock.wood = 8;
  if (s.legacy.includes(1)) s.crew.peasant = s.crew.logger = s.crew.farmer = 3;
  return s;
}
function note(s, line) {
  s.log.unshift(line);
  s.log.length = Math.min(16, s.log.length);
}
function grant(s, items, times = 1) {
  for (let [k, n] of Object.entries(items)) {
    const before = s.stock[k];
    s.stock[k] = Math.max(0, Math.min(cap, before + n * times));
    const delta = s.stock[k] - before;
    s.record[delta < 0 ? "spent" : "received"][k] += Math.abs(delta);
  }
}
function can(s, cost) {
  return keys(cost).every((k) => s.stock[k] >= cost[k]);
}
function pay(s, cost) {
  if (!can(s, cost)) return false;
  grant(s, cost, -1);
  return true;
}
function price(s, k, n = 1) {
  let c = {};
  for (let [g, v] of Object.entries(jobs[k][1])) {
    c[g] = 0;
    for (let i = 0; i < n; i++) c[g] += Math.ceil(v * 1.13 ** (s.crew[k] + i));
  }
  return c;
}
function hire(s, k, n = 1) {
  if (
    !Object.hasOwn(jobs, k) ||
    ![1, 5, 10].includes(n) ||
    s.crew[k] + n > 100 ||
    (jobs[k][3] && !s.built[jobs[k][3]]) ||
    !pay(s, price(s, k, n))
  )
    return false;
  s.crew[k] += n;
  s.record.hired[k] += n;
  return true;
}
function build(s, k) {
  const w = works[k];
  if (
    !Object.hasOwn(works, k) ||
    s.built[k] ||
    s.stage < w[3] ||
    (w[4] && !s.built[w[4]]) ||
    !pay(s, w[1])
  )
    return false;
  s.built[k] = true;
  s.record.events.builds++;
  note(s, w[0] + " completed.");
  return true;
}
function clickValue(s) {
  return (
    (2 + Math.floor(s.stage / 3)) *
    (s.built.saw ? 2 : 1) *
    2 ** ["handles", "carts", "teams"].filter((k) => s.built[k]).length
  );
}
function gather(s, k) {
  if (goods.slice(0, 3).includes(k)) {
    s.gathers++;
    const before = s.stock[k];
    grant(s, { [k]: clickValue(s) });
    s.record.manual[k] += s.stock[k] - before;
    s.record.events.gathers++;
  }
}
function reliefCost(s, i) {
  const cost = relief[s.aid.length][3 + i * 2];
  const factor = s.built.bishop ? 0.75 : s.built.priests ? 0.9 : 1;
  return Object.fromEntries(
    Object.entries(cost).map(([k, n]) => [k, Math.ceil(n * factor)]),
  );
}
function aid(s, i) {
  const event = relief[s.aid.length];
  if (
    !s.built.church ||
    !event ||
    ![0, 1].includes(i) ||
    s.stage < 4 + 5 * s.aid.length ||
    !pay(s, reliefCost(s, i))
  )
    return false;
  s.aid.push(i);
  s.record.events.relief++;
  note(s, event[7]);
  return true;
}
function travel(s, i) {
  if (!missions[i] || s.journey || s.stage < 2 || (i === 4 && !s.crew.master))
    return false;
  let unit =
    i === 4
      ? "master"
      : ["page", "squire", "knight", "captain", "paladin", "master"].find(
          (k) => s.crew[k],
        );
  if (!unit) return false;
  s.journey = {
    i,
    left: Math.ceil(missions[i][1] / (s.built.roads ? 2 : 1)),
    unit,
  };
  return true;
}
function trade(s, k) {
  if (
    !s.built.market ||
    !["wood", "grain", "iron", "silver", "steel"].includes(k) ||
    !pay(s, { gold: 100 })
  )
    return false;
  s.record.events.trades++;
  grant(s, { [k]: k === "silver" ? 10 : k === "steel" ? 20 : 60 });
  return true;
}
function rates(s) {
  const c = s.crew,
    m = s.built.guild ? 2 : 1,
    t = s.built.tools ? 2 : 1;
  return {
    gold: (c.peasant + 8 * c.merchant) * m,
    wood: c.logger * (s.built.saw ? 2 : 1),
    grain: c.farmer * m,
    iron: c.miner * t,
    steel: c.smith * t,
    silver: (c.miner * t) / 5,
    pages: c.scribe * t * (s.built.press ? 2 : 1),
    coal: c.collier * t,
    paper: 0,
    tomes: 0,
    shards: 0,
  };
}
const crafts = {
  smelt: ["Smelt steel", "forge", { coal: 10, iron: 15 }, { steel: 10 }],
  bind: ["Bind a tome", "church", { paper: 5, pages: 5 }, { tomes: 1 }],
  sell: ["Sell a tome", "market", { tomes: 1 }, { gold: 125 }],
  study: [
    "Research a survey plate",
    "church",
    { tomes: 3, silver: 15 },
    { shards: 1 },
  ],
};
function craft(s, k) {
  if (!Object.hasOwn(crafts, k)) return false;
  const [title, req, cost, reward] = crafts[k];
  if (!s.built[req] || !pay(s, cost)) return false;
  grant(s, reward);
  note(s, title + " completed.");
  return true;
}
function pulp(s) {
  return s.built.acolytes ? 4 : 5;
}
function welcome(s, k) {
  if (s.crew[k] < 100) {
    s.crew[k]++;
    s.record.joined[k]++;
  }
}
function available(s, k) {
  return s.crew[k] - (s.journey?.unit === k ? 1 : 0);
}
function riders(s) {
  return s.feed && s.built.stable
    ? available(s, "paladin") + available(s, "master")
    : 0;
}
function power(s) {
  let total = 0;
  for (let [k, j] of Object.entries(jobs)) {
    let mul = 1;
    if (s.built.hall && ["page", "squire", "knight"].includes(k)) mul = 2;
    if (
      ["paladin", "master"].includes(k) &&
      riders(s) &&
      s.stock.grain >= riders(s)
    )
      mul = s.built.saddle ? 3 : 2;
    total += available(s, k) * (j[4] || 0) * mul;
  }
  return Math.floor(total * (s.legacy.includes(2) ? 1.25 : 1));
}
// Split catch-up at recruitment and journey boundaries to preserve income.
function advance(s, seconds) {
  let remaining = Math.min(14400, Math.max(0, seconds));
  while (remaining > 0) {
    const c = s.crew,
      b = s.built,
      j = s.journey;
    const dt = Math.min(
      remaining,
      15 - (s.seconds % 15),
      s.millLevel ? 10 - (s.seconds % 10) : Infinity,
      j ? j.left : Infinity,
    );
    grant(s, rates(s), dt);
    if (riders(s)) grant(s, { grain: riders(s) }, -dt);
    s.seconds += dt;
    remaining -= dt;
    s.record.events.seconds += dt;
    if (b.mill && s.millLevel && s.seconds % 10 === 0) {
      const sheets = Math.min(
        s.millLevel,
        Math.floor(s.stock.wood / pulp(s)),
        cap - s.stock.paper,
      );
      if (sheets) {
        pay(s, { wood: pulp(s) * sheets });
        grant(s, { paper: sheets });
      }
    }
    if (b.inn && s.seconds % 30 === 0) {
      const k = ["peasant", "logger", "farmer"][(s.seconds / 30 - 1) % 3];
      welcome(s, k);
    }
    if (b.yard && s.seconds % 45 === 0) welcome(s, "page");
    if (b.abbey && s.seconds % 60 === 0) welcome(s, "scribe");
    if (j && (j.left -= dt) <= 0) {
      const [name, , reward] = missions[j.i];
      grant(s, reward);
      s.trips++;
      s.record.events.quests++;
      s.journey = null;
      if (j.i >= 3 && !b.glade) {
        b.glade = true;
        note(s, "Found the hill pasture.");
      }
      note(
        s,
        name +
          " finished. " +
          keys(reward)
            .map((k) => "+" + reward[k] + " " + k)
            .join(" · "),
      );
    }
  }
}
function gate(s) {
  if (s.stage === 25) return "The valley is safe.";
  if (s.stage >= 4 + s.aid.length * 5 && s.aid.length < 5)
    return s.built.church
      ? "Help at the parish in Quests."
      : "Build the parish church in Structures.";
  if (s.stage === 14 && !available(s, "master"))
    return "Bring a master paladin from Barracks.";
  if (s.stage >= 15 && s.stage <= 18 && !s.built["plate" + (s.stage - 15)])
    return "Build the " + plates[s.stage - 15] + " plate in Structures.";
  if (
    s.stage === 24 &&
    (!available(s, "captain") ||
      !available(s, "master") ||
      !available(s, "knight"))
  )
    return "Bring a knight, a captain and a master paladin.";
  return power(s) ? "" : "Train a page in Barracks.";
}
function health(s) {
  return Math.ceil((foes[s.stage]?.[2] || 0) * (s.hard ? 1.55 : 1));
}
function encounter(s) {
  if (gate(s)) return null;
  const hp = health(s);
  return {
    hp,
    max: hp,
    round: 0,
    foe: s.stage,
    signal: (s.stage + s.losses) % 3,
    first: null,
    correct: 0,
    prev: -1,
    reserve: 0,
    cart: s.stage >= 2,
    covered: false,
  };
}
// One order per round. A wrong read costs time. Enemies learn repeated orders.
function order(s, f, i) {
  if (
    !f ||
    f.done ||
    f.foe !== s.stage ||
    ![0, 1, 2, 3].includes(i) ||
    (i === 3 && f.reserve < 2)
  )
    return;
  const rally = i === 3;
  const right = i === f.signal || rally;
  // A reserve can cover the convoy OR strike. Telegraph the danger one order ahead.
  const raid = f.cart && !f.covered && (f.round === 1 || f.round === 4);
  if (raid && i !== 0) f.cart = false;
  f.covered = false;
  f.reserve = rally ? 0 : Math.min(2, f.reserve + (right ? 1 : 0));
  f.round++;
  s.record.events.orders++;
  if (right) s.record.events.counters++;
  if (right) f.correct++;
  let hit = Math.ceil(power(s) * (rally ? 2.65 : right ? 1.5 : 0.5));
  if (!right && [1, 5, 9, 20].includes(s.stage))
    f.round = Math.min(10, f.round + 1);
  if (!right && [10, 19, 24].includes(s.stage))
    f.hp = Math.min(f.max, f.hp + Math.ceil(f.max * 0.07));
  if (s.stage === 21 && f.first === null && f.hp - hit <= f.max / 2) {
    f.first = f.round;
    hit = f.hp - Math.floor(f.max / 2);
  }
  f.hp = Math.max(0, f.hp - hit);
  f.last =
    (rally ? "Reserve charge" : right ? "Countered" : "Glancing blow") +
    " · −" +
    hit;
  if (f.hp === 0) {
    if (f.cart) grant(s, { shards: 1, wood: 20 * (s.stage + 1) });
    f.done = "Victory";
    s.record.events.victories++;
    if (f.cart) s.record.events.convoys++;
    const prize = 20 * (s.stage + 1);
    grant(s, {
      gold: prize,
      grain: Math.ceil(prize / 2),
      shards: s.stage % 3 === 2 ? 1 : 0,
    });
    note(
      s,
      foes[s.stage][0] +
        " repelled. +" +
        prize +
        " gold, +" +
        Math.ceil(prize / 2) +
        " grain" +
        (s.stage % 3 === 2 ? ", +1 shard" : "") +
        "." +
        (f.cart ? " Convoy safe · +1 shard and +" + prize + " wood." : ""),
    );
    if (++s.stage === 25) {
      s.marks++;
      s.wins++;
    }
  } else if (f.round >= 10) {
    f.done = "Retreat";
    s.losses++;
    s.record.events.losses++;
    const k = ["page", "squire", "knight", "captain"].find(
      (k) => available(s, k) > 1,
    );
    if (k) {
      s.crew[k]--;
      s.record.retired[k]++;
    }
    note(
      s,
      "The watch withdrew. " +
        (k
          ? "One " + jobs[k][0].toLowerCase() + " retired."
          : "All returned safely."),
    );
  } else {
    if (f.first !== null && f.round - f.first >= 4) {
      f.first = null;
      f.hp = f.max;
      f.last = "The pair regrouped.";
    }
    f.signal =
      i === f.prev
        ? (i + 1) % 3
        : (f.signal + 1 + ((s.stage + f.round) % 2)) % 3;
    if ([8, 11, 14, 19, 23, 24].includes(s.stage) && f.round === 5) {
      f.signal = (i + 2) % 3;
      f.last += " · They change formation.";
    }
    f.prev = i;
  }
}
function cover(f) {
  if (
    !f ||
    f.done ||
    !f.cart ||
    f.covered ||
    f.reserve < 1 ||
    ![1, 4].includes(f.round)
  )
    return false;
  f.reserve--;
  f.covered = true;
  return true;
}
function inherit(s, i) {
  if (!s.marks || !legacies[i] || s.legacy.includes(i)) return false;
  s.marks--;
  s.legacy.push(i);
  return true;
}
function replay(s, hard) {
  if (s.stage !== 25) return s;
  let next = fresh();
  for (let k of [
    "name",
    "night",
    "quiet",
    "large",
    "sound",
    "wins",
    "marks",
    "legacy",
  ])
    next[k] = s[k];
  for (const group of keys(next.previous))
    for (const k of keys(next.previous[group]))
      next.previous[group][k] = s.record[group][k] + s.previous[group][k];
  next.prefs = { ...s.prefs };
  next.partial = s.partial;
  next.hard = hard;
  return start(next);
}
