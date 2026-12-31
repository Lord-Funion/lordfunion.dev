"use strict";
const $ = (id) => document.getElementById(id);
const modal = document.querySelector("dialog");
const tabs = [
  "Village",
  "Structures",
  "Barracks",
  "Battle",
  "Quests",
  "Stats",
  "Church",
  "Tower",
  "Relics",
  "Command",
  "Service",
  "Achievements",
  "About",
];
let conflict = false;
let locked = false,
  s = load(),
  tab = 0,
  batch = 1,
  fight = null,
  clock = Date.now(),
  audio;
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (x) => Math.floor(x).toLocaleString("en-US");
const compact = (x) =>
  x < 10000
    ? fmt(x)
    : new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(x);
const btn = (action, label, disabled = false, style = "action") =>
  `<button class="${style}" data-do="${action}" ${disabled ? "disabled" : ""}>${label}</button>`;
const cost = (c) =>
  '<div class="price">' +
  keys(c)
    .map(
      (k) =>
        `<span class="${s.stock[k] < c[k] ? "low" : ""}" title="${k}" aria-label="${c[k]} ${k}">${icon(k)}${fmt(c[k])} ${k}</span>`,
    )
    .join("") +
  "</div>";
const head = (label, right = "") =>
  '<div class="line"><h2>' + label + "</h2>" + right + "</div>";
const row = (img, title, desc, control = "", amount = "") =>
  `<div class="row">${icon(img)}<div class="info"><h3>${title}</h3><small>${desc}</small></div>${amount}${control}</div>`;
const supply = (c) =>
  keys(c)
    .map((k) => fmt(c[k]) + " " + k)
    .join(", ");
function roster(watch) {
  const bulk = [1, 5, 10]
    .map(
      (n) =>
        `<button aria-pressed="${batch === n}" data-do="batch:${n}">×${n}</button>`,
    )
    .join("");
  let html = head(
    watch ? "Barracks" : "Workers",
    '<div class="controls">' + bulk + "</div>",
  );
  for (let [k, [name, , desc, req, p]] of Object.entries(jobs)) {
    if (!!p !== watch || (req && !s.built[req])) continue;
    let c = price(s, k, batch),
      max = s.crew[k] + batch > 100;
    html += row(
      watch
        ? "watch"
        : {
            peasant: "gold",
            logger: "wood",
            farmer: "grain",
            miner: "iron",
            collier: "coal",
            smith: "steel",
            merchant: "silver",
            scribe: "pages",
          }[k],
      name + " <b>" + s.crew[k] + "</b>",
      desc + (s.journey?.unit === k ? " · 1 away" : ""),
      btn(
        "hire:" + k,
        max ? "Limit" : watch ? "Train" : "Hire",
        max || !can(s, c),
      ),
      max ? "" : cost(c),
    );
  }
  if (watch && s.built.stable)
    html += row(
      "grain",
      "Hill pasture",
      riders(s) +
        " grain / s · " +
        (s.built.saddle ? "3×" : "2×") +
        " paladin strength while fed",
      btn("feed", s.feed ? "Rest mounts" : "Feed mounts"),
    );
  if (!watch && s.stage >= 3 && !s.built.church)
    html += '<p class="sub">Build the parish church to welcome scribes.</p>';
  if (!s.built[watch ? "yard" : "mine"])
    html +=
      '<p class="sub">' +
      (watch
        ? "Build barracks to train squires."
        : "Miners join when the mine opens.") +
      "</p>";
  if (!watch && s.built.market)
    html +=
      head("Bazaar") +
      '<p>Exchange 100 gold for one shipment.</p><div class="controls">' +
      ["wood", "grain", "iron", "steel", "silver"]
        .map((k) =>
          btn(
            "trade:" + k,
            (k === "silver" ? 10 : k === "steel" ? 20 : 60) + " " + k,
            s.stock.gold < 100,
            "outline",
          ),
        )
        .join("") +
      "</div>";
  return html;
}
function construction() {
  let html = head("Construction"),
    later = [],
    done = [];
  for (let [k, [name, c, desc, stage, req]] of Object.entries(works)) {
    if (s.built[k]) done.push(row("home", name, desc));
    else if (s.stage < stage || (req && !s.built[req]))
      later.push(
        row(
          "tool",
          name,
          s.stage < stage
            ? "After encounter " + stage
            : req === "glade"
              ? "Search the glade in Quests"
              : "Needs " + works[req][0],
        ),
      );
    else
      html += row(
        k.startsWith("plate") ? "shards" : "home",
        name,
        desc,
        btn("build:" + k, "Build", !can(s, c)),
        cost(c),
      );
  }
  if (!html.includes("data-do")) html += "<p>All available works complete.</p>";
  html += millPanel();
  if (s.built.forge) html += recipe("smelt");
  if (later.length)
    html +=
      "<details><summary>Upcoming works · " +
      later.length +
      "</summary>" +
      later.join("") +
      "</details>";
  if (done.length)
    html +=
      "<details><summary>Completed · " +
      done.length +
      "</summary>" +
      done.join("") +
      "</details>";
  return html;
}
function journeys() {
  let html = "",
    e = relief[s.aid.length];
  if (e && s.stage >= 4 + 5 * s.aid.length && !s.built.church)
    html += "<p>Build the parish church in Structures to organize relief.</p>";
  if (e && s.stage >= 4 + 5 * s.aid.length && s.built.church) {
    html += head(e[0]) + "<p>" + e[1] + "</p>";
    for (let i of [0, 1]) {
      const c = reliefCost(s, i);
      html += row(
        "home",
        e[2 + 2 * i],
        supply(c),
        btn("aid:" + i, "Help", !can(s, c)),
      );
    }
    html += "<small>For reflection · " + e[6] + "</small>";
  }
  html += head("Expeditions");
  if (s.stage < 2) return html + "<p>The road opens after encounter 2.</p>";
  if (fight && !fight.done)
    html += "<p>Finish the battle before sending a guard.</p>";
  else if (s.journey)
    html +=
      "<p>" +
      jobs[s.journey.unit][0] +
      " away · " +
      missions[s.journey.i][0] +
      " · " +
      s.journey.left +
      "s</p>";
  else
    html +=
      '<p class="sub">One guard leaves the watch until the journey ends.</p>';
  missions.forEach(([name, time, reward], i) => {
    let needs = i === 4 && !s.crew.master;
    html += row(
      i < 3 ? keys(reward)[0] : "shards",
      name,
      needs
        ? "Needs a master paladin"
        : Math.ceil(time / (s.built.roads ? 2 : 1)) + "s · " + supply(reward),
      btn(
        "travel:" + i,
        "Send",
        needs || !!s.journey || !power(s) || !!(fight && !fight.done),
      ),
    );
  });
  return html;
}
function ending() {
  const lines = [
    [
      "The traveler returns to pay another stranger’s room fee.",
      "The litter from the roadside still hangs by the door.",
    ],
    ["Neighbors plant a common field.", "Bread comes downriver every Friday."],
    [
      "Former soldiers share the miller’s table.",
      "The provision cart now carries flour to the border.",
    ],
    [
      "The rescue boats become a fishing fleet.",
      "The ferrymen teach the village children to row.",
    ],
    [
      "A family from the regent’s household helps refill the granary.",
      "The winter quarters become a permanent guesthouse.",
    ],
  ];
  return s.aid.map((v, i) => lines[i][v]).join(" ");
}
function convoy(f) {
  if (s.stage < 2) return "";
  if (!f.cart)
    return "<small>The convoy scattered. The watch can still win.</small>";
  if (f.covered) return "<small>The reserve is guarding the convoy.</small>";
  if ([1, 4].includes(f.round))
    return (
      '<div class="row"><div class="info"><b>Raid on the convoy</b><small>Use Shield this order or spend one reserve to cover it.</small></div>' +
      btn("cover", "Cover · 1", !f.reserve, "outline") +
      "</div>"
    );
  return "<small>Convoy intact · save it for an extra shard and wood.</small>";
}
function campaign() {
  if (s.stage === 25)
    return (
      head("The valley is safe") +
      "<p>The banners come down. At the church door the miller hands his old enemy a hammer. The first roof they mend together belongs to a widow from the pass.</p><p>" +
      ending() +
      "</p><p>Five parishes sheltered · " +
      s.losses +
      " retreats · " +
      s.trips +
      " journeys</p>" +
      head("Legacy", s.marks + (s.marks === 1 ? " seal" : " seals")) +
      legacies
        .map((v, i) =>
          row(
            "watch",
            v.split(" · ")[0],
            v.split(" · ")[1],
            btn(
              "inherit:" + i,
              s.legacy.includes(i) ? "Kept" : "1 seal",
              !s.marks || s.legacy.includes(i),
            ),
          ),
        )
        .join("") +
      '<p>Start again with your legacy. The watch and stores will reset.</p><div class="controls">' +
      btn("replay:0", "New campaign") +
      btn("replay:1", "Hard · +55% enemy HP", false, "outline") +
      "</div>"
    );
  if (fight?.done)
    return (
      head(fight.done) +
      "<p>" +
      esc(fight.result) +
      "</p><p>" +
      fight.correct +
      " counters in " +
      fight.round +
      " orders.</p>" +
      btn("dismiss", fight.done === "Victory" ? "Continue" : "Regroup")
    );
  let [name, story] = foes[s.stage],
    f = fight;
  let html =
    head(name, "<strong>" + fmt(f ? f.hp : health(s)) + " HP</strong>") +
    '<progress aria-label="Enemy health" max="' +
    health(s) +
    '" value="' +
    (f ? f.hp : health(s)) +
    '"></progress>';
  if (!f) {
    const reason = gate(s),
      rec = Math.ceil(health(s) / (s.stage === 21 ? 12 : 18.45));
    return (
      html +
      "<p>" +
      story +
      '</p><p class="sub">10 orders · ' +
      rec +
      " suggested strength with reserve charges" +
      ([10, 19, 24].includes(s.stage)
        ? " · Mistakes let them recover."
        : [1, 5, 9, 20].includes(s.stage)
          ? " · Misses cost two orders."
          : "") +
      "</p>" +
      (reason
        ? '<p class="accent">' + reason + "</p>"
        : power(s) < rec
          ? '<p class="accent">Understrength. A retreat can cost one guard.</p>'
          : "") +
      btn("fight", "Take the field", !!reason)
    );
  }
  return (
    html +
    head(tells[f.signal], 10 - f.round + " left") +
    '<p class="sub">Shield stops charges. Flank beats walls. Volley catches scattered foes.</p><div class="controls">' +
    tactics.map((t, i) => btn("order:" + i, t)).join("") +
    btn("order:3", "Reserve · " + f.reserve + "/2", f.reserve < 2, "outline") +
    '</div><p role="status">' +
    (f.last || "Choose an order.") +
    (f.first !== null
      ? " · " + (4 - f.round + f.first) + " until regroup"
      : "") +
    "</p>" +
    convoy(f) +
    btn("withdraw", "Withdraw", false, "outline")
  );
}
// Follow missing production and construction prerequisites before suggesting a fight.
function objective() {
  const c = s.crew,
    b = s.built;
  function purchase(label, where, cost) {
    for (const [k, n] of Object.entries(cost)) {
      if (s.stock[k] >= n) continue;
      if (k === "shards")
        return [
          4,
          s.journey
            ? "Wait for your journey to finish."
            : "Send a guard to search the glade for shards.",
        ];
      const producer = {
        iron: "miner",
        silver: "miner",
        steel: "smith",
        pages: "scribe",
      }[k];
      if (producer && !c[producer]) return recruit(producer);
      return [
        where,
        (producer ? "Wait for " : "Gather ") +
          Math.ceil(n - s.stock[k]) +
          " more " +
          k +
          " to " +
          label +
          ".",
      ];
    }
    return [where, label[0].toUpperCase() + label.slice(1) + "."];
  }
  function construct(k) {
    const [name, cost, , , req] = works[k];
    if (req && !b[req]) return construct(req);
    return purchase("build " + name, 1, cost);
  }
  function recruit(k) {
    const [name, , , req, power] = jobs[k];
    if (req && !b[req]) return construct(req);
    return purchase(
      (power ? "train" : "hire") + " a " + name.toLowerCase(),
      power ? 2 : 0,
      price(s, k, batch),
    );
  }
  if (s.stage === 25)
    return [3, "The valley is safe. Choose a legacy reward or play again."];
  if (fight)
    return [
      3,
      fight.done
        ? fight.done +
          " · " +
          (fight.done === "Victory"
            ? "Continue to the next encounter."
            : "Regroup and train more guards.")
        : "Choose an order to counter the enemy.",
    ];
  if (!s.stage && !c.peasant) return recruit("peasant");
  if (!power(s))
    return s.journey
      ? [4, "Your guard is away. Wait for their return."]
      : recruit("page");
  if (s.stage >= 4 + s.aid.length * 5) {
    if (!b.church) return construct("church");
    return [4, "Choose how to help at the parish in Quests."];
  }
  if (s.stage >= 15 && s.stage <= 18 && !b["plate" + (s.stage - 15)])
    return construct("plate" + (s.stage - 15));
  if (s.stage === 14 || s.stage === 24) {
    for (const k of s.stage === 14
      ? ["master"]
      : ["knight", "captain", "master"]) {
      if (!c[k]) return recruit(k);
      if (!available(s, k))
        return [4, "Wait for your " + jobs[k][0].toLowerCase() + " to return."];
    }
  }
  const target = Math.ceil(health(s) / (s.stage === 21 ? 12 : 18.45));
  if (power(s) < target) {
    if (!b.yard) return construct("yard");
    return [
      2,
      "Train guards until you have " +
        target +
        " strength for " +
        foes[s.stage][0] +
        ".",
    ];
  }
  return [3, "Face " + foes[s.stage][0] + " in Battle."];
}
// Patch only changed text and attributes during ticks, preserving keyboard focus.
function sync(node, next) {
  if (node.isEqualNode(next)) return;
  if (node.nodeType === 3) {
    node.data = next.data;
    return;
  }
  for (let a of [...node.attributes])
    if (
      !next.hasAttribute(a.name) &&
      !(node.tagName === "DETAILS" && a.name === "open")
    )
      node.removeAttribute(a.name);
  for (let a of next.attributes)
    if (node.getAttribute(a.name) !== a.value)
      node.setAttribute(a.name, a.value);
  while (node.childNodes.length > next.childNodes.length)
    node.lastChild.remove();
  [...next.childNodes].forEach((child, i) => {
    const old = node.childNodes[i];
    if (!old) node.append(child.cloneNode(true));
    else if (child.nodeName !== old.nodeName)
      old.replaceWith(child.cloneNode(true));
    else sync(old, child);
  });
}
function display(id, html) {
  const node = $(id),
    target = node.cloneNode(false);
  target.innerHTML = html;
  for (const button of target.querySelectorAll(".row button")) {
    const title = button.closest(".row").querySelector("h3");
    if (title)
      button.setAttribute(
        "aria-label",
        button.textContent + " · " + title.textContent.trim(),
      );
  }
  sync(node, target);
}
function render() {
  document.body.className = ["night", "quiet", "large"]
    .filter((k) => s[k])
    .join(" ");
  $("theme").textContent = s.night ? "Light mode" : "Dark mode";
  $("name").textContent = s.name;
  $("chapter").textContent =
    (s.hard ? "Hard · " : "") +
    chapters[Math.min(4, Math.floor(s.stage / 5))] +
    " · " +
    s.stage +
    "/25 cleared";
  const [to, instruction] = objective();
  $("goal").textContent = instruction;
  $("next").dataset.do = "tab:" + to;
  $("next").textContent = tabs[to] + " →";
  $("next").hidden = tab === to;
  $("warning").textContent = conflict
    ? "Another tab saved. Reload or export this copy first."
    : locked
      ? "Autosave unavailable. Export your game in Options."
      : "";
  $("more").textContent = tab >= 6 ? tabs[tab] + " ▾" : "More ▾";
  $("stores").hidden = tab === 5;
  document.querySelector(".banner").hidden = tab === 5;
  $("stores").classList.toggle("no-gather", s.prefs.hideGather);
  const r = rates(s);
  display(
    "stores",
    goods
      .map((k, i) => {
        let rate = netRate(k, r);
        if (
          !s.prefs.showAll &&
          i >= 3 &&
          !s.stock[k] &&
          !rate &&
          !(k === "shards" && s.stage >= 2)
        )
          return "";
        const clickable = i < 3 && !s.prefs.hideGather;
        let tag = clickable ? "button" : "div";
        return (
          "<" +
          tag +
          ' class="good" ' +
          (clickable
            ? 'data-do="gather:' + k + '" aria-label="Gather ' + k + '"'
            : "") +
          ">" +
          icon(k) +
          k[0].toUpperCase() +
          k.slice(1) +
          (clickable ? "<em>+" + clickValue(s) + "</em>" : "") +
          "<strong>" +
          (s.prefs.exact ? exact(s.stock[k]) : compact(s.stock[k])) +
          "<small>" +
          (rate > 0 ? "+" : "") +
          Number(rate.toFixed(1)) +
          "/s</small></strong></" +
          tag +
          ">"
        );
      })
      .join(""),
  );
  display("strength", icon("watch") + " " + fmt(power(s)) + " strength");
  $("dispatch").textContent = s.journey
    ? "Journey · " + s.journey.left + "s"
    : "";
  $("news").hidden = dismissed === (s.log[0] || "");
  $("news").textContent =
    s.log[0] ||
    (tab !== 5 && s.prefs.hints && !s.prefs.hideGather
      ? "Click gold, wood or grain to gather more."
      : "");
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.setAttribute("aria-current", String(tab === i)));
  display(
    "view",
    [
      () => roster(false),
      construction,
      () => roster(true),
      campaign,
      journeys,
      stats,
      church,
      tower,
      relics,
      command,
      service,
      achievements,
      about,
    ][tab](),
  );
}
function openPaper(title, body) {
  $("paper").innerHTML = '<h2 id="title">' + title + "</h2>" + body;
  if (!modal.open) modal.showModal();
}
function settings() {
  openPaper(
    "Options",
    '<label>Kingdom name<input type="text" id="realm" maxlength="24" value="' +
      esc(s.name) +
      '"></label>' +
      Object.entries({
        night: "Dark mode",
        quiet: "Reduce motion",
        large: "Larger type",
        sound: "Sound effects",
      })
        .map(
          ([k, v]) =>
            '<label><input type="checkbox" data-pref="' +
            k +
            '" ' +
            (s[k] ? "checked" : "") +
            ">" +
            v +
            "</label>",
        )
        .join("") +
      Object.entries({
        showAll: "Show all materials in the top bar",
        exact: "Show full resource numbers",
        hideGather: "Hide gathering controls",
        hints: "Show resource tips",
      })
        .map(
          ([k, v]) =>
            '<label><input type="checkbox" data-setting="' +
            k +
            '" ' +
            (s.prefs[k] ? "checked" : "") +
            ">" +
            v +
            "</label>",
        )
        .join("") +
      '<div class="controls">' +
      btn("tab:5", "Statistics", false, "outline") +
      btn("tab:11", "Achievements", false, "outline") +
      btn("tab:12", "About", false, "outline") +
      btn("clear", "Dismiss notification", false, "outline") +
      "</div>" +
      '<p class="sub">Autosaves locally · Up to four hours of work while away. Leaving a battle returns you to its start.</p><div class="controls">' +
      btn("manualsave", "Save") +
      btn("export", "Export") +
      btn("import", "Import", false, "outline") +
      btn("reset", "Reset game", false, "outline") +
      "</div>",
  );
}
function journal() {
  openPaper(
    "Chronicle",
    "<p>" +
      esc(s.name) +
      " · " +
      s.stage +
      " / 25 · " +
      s.wins +
      " campaigns won</p><p>" +
      s.gathers +
      " gathers · " +
      s.trips +
      " expeditions · " +
      s.losses +
      " retreats</p>" +
      s.aid
        .map(
          (v, i) =>
            "<p><b>" +
            relief[i][0] +
            "</b> · " +
            relief[i][2 + 2 * v] +
            "<small>" +
            relief[i][7] +
            " · " +
            relief[i][6] +
            "</small></p>",
        )
        .join("") +
      s.log.map((v) => "<p>" + esc(v) + "</p>").join(""),
  );
}
function guide() {
  openPaper(
    "Field guide",
    "<p>In this fictional valley, a Christian community keeps watch as the Black Regent closes the roads. The church shelters anyone who reaches its doors.</p><h3>Begin</h3><p>Tap gold, wood or grain in the resource bar to gather. Hire workers for steady income. Train a page, then face the boar. Build the barracks to recruit squires.</p><h3>Defend</h3><p>You have ten orders. Read the enemy’s move and counter it for extra damage. Two counters ready a reserve charge that beats any formation. Save it for the second of the twin enemies. A failed defense may retire one guard from a group. Withdraw to train more.</p><h3>Serve</h3><p>Check Quests before every fifth battle. Search the glade for shards to restore maps and survey plates. A mounted guard needs one grain each second.</p><p>Starting with the grove, raids can scatter a supply convoy. Shield it or spend a reserve to keep the extra goods. Your main objective is always the safety of the valley.</p><p>These stories are fiction. Scripture references invite reflection. Prayer and faith are never currencies.</p><small>Keys 1–6 switch sections. Stats shows every material. More opens Church, Tower, Relics, Command and Service. Use Structures to start the paper mill, then bind tomes in Church. Escape closes this window.</small>",
  );
}
function change(i) {
  if (modal.open) modal.close();
  $("extra").hidden = true;
  $("more").setAttribute("aria-expanded", "false");
  tab = i;
  batch = 1;
}
function sound() {
  if (!s.sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const osc = audio.createOscillator(),
      g = audio.createGain();
    osc.frequency.value = 420;
    osc.frequency.exponentialRampToValueAtTime(160, audio.currentTime + 0.07);
    g.gain.value = 0.055;
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.08);
    osc.connect(g).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.09);
  } catch {}
}
function reset(next) {
  s = next;
  fight = null;
  batch = 1;
  change(0);
  clock = Date.now();
  conflict = false;
  locked = false;
  modal.close();
}
function act(a, k) {
  const n = Number(k);
  switch (a) {
    case "more":
      $("extra").hidden = !$("extra").hidden;
      $("more").setAttribute("aria-expanded", String(!$("extra").hidden));
      break;
    case "mill":
      if (s.built.mill && Number.isInteger(n) && n >= 0 && n <= 5)
        s.millLevel = n;
      break;
    case "craft":
      craft(s, k);
      break;
    case "clear":
      dismissed = s.log[0] || "";
      modal.close();
      break;
    case "manualsave":
      save(s);
      openPaper(
        "Save game",
        locked
          ? "Save unavailable. Export your progress."
          : "Game saved on this device.",
      );
      break;
    case "theme":
      s.night = !s.night;
      break;
    case "tab":
      change(n);
      break;
    case "batch":
      batch = n;
      break;
    case "gather": {
      gather(s, k);
      const item = document.querySelector('[data-do="gather:' + k + '"] em');
      if (!s.quiet && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        item.animate(
          [{ transform: "translateY(-4px)" }, { transform: "none" }],
          { duration: 160 },
        );
      break;
    }
    case "hire":
      hire(s, k, batch);
      break;
    case "build":
      build(s, k);
      break;
    case "aid":
      aid(s, n);
      break;
    case "travel":
      if (!fight || fight.done) travel(s, n);
      break;
    case "trade":
      trade(s, k);
      break;
    case "feed":
      s.feed = !s.feed;
      break;
    case "fight":
      fight = encounter(s);
      break;
    case "order":
      order(s, fight, n);
      if (fight?.done) fight.result = s.log[0];
      break;
    case "cover":
      cover(fight);
      break;
    case "withdraw":
      if (fight && !fight.done) s.record.events.withdrawals++;
    case "dismiss":
      fight = null;
      break;
    case "inherit":
      inherit(s, n);
      break;
    case "replay":
      openPaper(
        "Begin again?",
        "<p>Your current village will retire. Legacy rewards and unspent seals carry over.</p>" +
          btn("confirm:" + n, n ? "Start hard campaign" : "Start campaign"),
      );
      break;
    case "confirm":
      reset(replay(s, !!n));
      break;
    case "guide":
      guide();
      break;
    case "journal":
      journal();
      break;
    case "settings":
      settings();
      break;
    case "export":
      openPaper(
        "Export game",
        '<p>Copy this text to keep your save.</p><textarea id="data" rows="7" readonly></textarea>',
      );
      $("data").value = JSON.stringify(s);
      $("data").select();
      break;
    case "import":
      openPaper(
        "Import game",
        '<p>Paste a HolyWars save. Loading replaces this campaign.</p><textarea id="data" aria-label="Save text" rows="6"></textarea><p id="error" role="alert"></p>' +
          btn("load", "Replace campaign"),
      );
      break;
    case "load":
      try {
        reset(readSave($("data").value));
      } catch {
        $("error").textContent = "Invalid save. Progress unchanged.";
      }
      break;
    case "reset":
      openPaper(
        "Erase this game?",
        "<p>This includes all campaigns and legacy rewards. Export first to keep a copy.</p>" +
          btn("erase", "Erase and restart"),
      );
      break;
    case "erase":
      reset(start());
      break;
  }
  render();
  save(s);
  sound();
}
let dismissed = null;
tabs.forEach((name, i) =>
  $(i < 6 ? "primary" : "extra").insertAdjacentHTML(
    "beforeend",
    btn("tab:" + i, name, false, ""),
  ),
);

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b && !b.disabled) {
    s.record.events.clicks++;
    act(...b.dataset.do.split(":"));
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.setting)
    s.prefs[e.target.dataset.setting] = e.target.checked;
  const k = e.target.dataset.pref;
  if (k) s[k] = e.target.checked;
  if (e.target.id === "realm")
    s.name = e.target.value.trim().slice(0, 24) || s.name;
  render();
  save(s);
});
document.addEventListener("keydown", (e) => {
  if (
    !modal.open &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    /^[1-6]$/.test(e.key)
  )
    act("tab", String(e.key - 1));
});
function tick() {
  const dt = Math.floor((Date.now() - clock) / 1000);
  if (dt < 1) return;
  clock += dt * 1000;
  advance(s, dt);
  render();
  if (dt >= 5 || s.seconds % 5 === 0) save(s);
}
window.addEventListener("storage", (event) => {
  if (event.key === slot) {
    conflict = true;
    locked = true;
    render();
  }
});
setInterval(tick, 500);
window.addEventListener("pagehide", () => {
  tick();
  save(s);
});
render();
