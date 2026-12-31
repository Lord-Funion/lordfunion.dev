const cap = 1e12;
const keys = Object.keys;
function fresh() {
  return {
    version: 2,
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
    night: false,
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
  for (let [k, n] of Object.entries(items))
    s.stock[k] = Math.min(cap, s.stock[k] + n * times);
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
  note(s, w[0] + " completed.");
  return true;
}
function clickValue(s) {
  return (2 + Math.floor(s.stage / 3)) * (s.built.saw ? 2 : 1);
}
function gather(s, k) {
  if (goods.slice(0, 3).includes(k)) {
    s.gathers++;
    grant(s, { [k]: clickValue(s) });
  }
}
function aid(s, i) {
  const event = relief[s.aid.length];
  if (
    !s.built.church ||
    !event ||
    ![0, 1].includes(i) ||
    s.stage < 4 + 5 * s.aid.length ||
    !pay(s, event[3 + i * 2])
  )
    return false;
  s.aid.push(i);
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
    pages: c.scribe * t,
    shards: 0,
  };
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
      j ? j.left : Infinity,
    );
    grant(s, rates(s), dt);
    s.stock.grain = Math.max(0, s.stock.grain - riders(s) * dt);
    s.seconds += dt;
    remaining -= dt;
    if (b.inn && s.seconds % 30 === 0) {
      const k = ["peasant", "logger", "farmer"][(s.seconds / 30 - 1) % 3];
      c[k] = Math.min(100, c[k] + 1);
    }
    if (b.yard && s.seconds % 45 === 0) c.page = Math.min(100, c.page + 1);
    if (b.abbey && s.seconds % 60 === 0) c.scribe = Math.min(100, c.scribe + 1);
    if (j && (j.left -= dt) <= 0) {
      const [name, , reward] = missions[j.i];
      grant(s, reward);
      s.trips++;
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
      ? "Help at the parish in Journeys."
      : "Build the parish church in Works.";
  if (s.stage === 14 && !available(s, "master"))
    return "Bring a master paladin from the Watch.";
  if (s.stage >= 15 && s.stage <= 18 && !s.built["plate" + (s.stage - 15)])
    return "Build the " + plates[s.stage - 15] + " plate in Works.";
  if (
    s.stage === 24 &&
    (!available(s, "captain") ||
      !available(s, "master") ||
      !available(s, "knight"))
  )
    return "Bring a knight, a captain and a master paladin.";
  return power(s) ? "" : "Train a page in the Watch.";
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
    const k = ["page", "squire", "knight", "captain"].find(
      (k) => available(s, k) > 1,
    );
    if (k) s.crew[k]--;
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
  next.hard = hard;
  return start(next);
}
