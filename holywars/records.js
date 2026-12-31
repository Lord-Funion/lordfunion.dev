// Stats always use exact values even when the compact resource bar is enabled.
const exact = (n) =>
  Number(n.toFixed(2)).toLocaleString("en-US", { maximumFractionDigits: 2 });
function duration(n) {
  return (
    Math.floor(n / 3600) +
    "h " +
    (Math.floor(n / 60) % 60) +
    "m " +
    Math.floor(n % 60) +
    "s"
  );
}
const lifetime = (group, key) => s.previous[group][key] + s.record[group][key];
const titleCase = (k) => k[0].toUpperCase() + k.slice(1);
const sources = {
  gold: "Peasants and merchants",
  wood: "Woodcutters",
  grain: "Farmers",
  iron: "Miners",
  silver: "Miners",
  steel: "Smiths or forge",
  coal: "Coal miners",
  paper: "Paper mill",
  pages: "Scribes",
  tomes: "Church bookbinding",
  shards: "Quests, battles and research",
};
function table(caption, labels, rows) {
  return (
    '<div class="scroll-table" tabindex="0" role="region" aria-label="' +
    caption +
    '"><table><caption>' +
    caption +
    "</caption><thead><tr>" +
    labels.map((v) => '<th scope="col">' + v + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        ([label, ...cells]) =>
          '<tr><th scope="row">' +
          label +
          "</th>" +
          cells.map((c) => "<td>" + c + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function netRate(k, r) {
  const mill = s.built.mill ? s.millLevel : 0;
  return (
    r[k] -
    (k === "grain" ? riders(s) : 0) +
    (k === "paper" ? mill / 10 : k === "wood" ? (-mill * pulp(s)) / 10 : 0)
  );
}
function stats() {
  const r = rates(s),
    a = s.record;
  const materials = goods.map((k) => {
    const speed = netRate(k, r);
    return [
      icon(k) + titleCase(k),
      exact(s.stock[k]),
      (speed > 0 ? "+" : "") + exact(speed),
      exact(a.received[k]),
      exact(a.spent[k]),
      exact(a.manual[k]),
      exact(lifetime("received", k)),
      sources[k],
    ];
  });
  const people = keys(jobs).map((k) => [
    jobs[k][0],
    s.crew[k],
    available(s, k),
    s.crew[k] - available(s, k),
    fmt(a.hired[k]),
    fmt(a.joined[k]),
    fmt(a.retired[k]),
    fmt(lifetime("hired", k) + lifetime("joined", k)),
  ]);
  const categories = {
    seconds: "Time including offline",
    clicks: "Button presses",
    gathers: "Manual gathers",
    builds: "Projects completed",
    trades: "Market trades",
    quests: "Quests completed",
    relief: "Parishes helped",
    victories: "Battles won",
    losses: "Defeats",
    withdrawals: "Voluntary withdrawals",
    convoys: "Convoys saved",
    orders: "Orders given",
    counters: "Counters",
  };
  const events = keys(categories).map((k) => {
    const format = k === "seconds" ? duration : fmt;
    return [categories[k], format(a.events[k]), format(lifetime("events", k))];
  });
  const complete = keys(works).filter((k) => s.built[k]);
  return (
    head(
      "Kingdom statistics",
      btn("tab:11", "Achievements", false, "outline"),
    ) +
    "<p>" +
    esc(s.name) +
    " · " +
    (s.hard ? "Hard" : "Normal") +
    " · " +
    s.wins +
    " campaigns won · " +
    s.marks +
    " unspent seals</p>" +
    (s.partial
      ? '<p class="sub">Older saves have partial history. New counters start when tracking begins.</p>'
      : "") +
    table(
      "Materials",
      [
        "Material",
        "In stock",
        "Net / s",
        "Received",
        "Spent",
        "By hand",
        "Lifetime in",
        "Source",
      ],
      materials,
    ) +
    "<small>Received includes hand gathering, production and rewards. Net rates assume enough supplies for mounts and the mill.</small>" +
    table(
      "People",
      [
        "Role",
        "Total",
        "Home",
        "Away",
        "Hired",
        "Joined free",
        "Retired",
        "Lifetime in",
      ],
      people,
    ) +
    "<p>Strength " +
    fmt(power(s)) +
    " · Mounts assigned " +
    riders(s) +
    " · " +
    (s.journey
      ? missions[s.journey.i][0] + " (" + s.journey.left + "s)"
      : "No active quest") +
    "</p>" +
    table("Campaign", ["Measure", "This campaign", "Lifetime"], events) +
    head(
      "Structures and upgrades",
      complete.length + " / " + keys(works).length,
    ) +
    "<p>" +
    (complete.map((k) => works[k][0]).join(" · ") || "None built yet.") +
    "</p>" +
    head("Relics and legacy") +
    "<p>" +
    relicKeys
      .filter((k) => s.built[k])
      .map((k) => works[k][0])
      .concat(s.legacy.map((i) => legacies[i].split(" · ")[0]))
      .join(" · ")
      .replace(/^$/, "None collected yet.") +
    "</p>" +
    head("Parish relief") +
    "<p>" +
    (s.aid
      .map((choice, i) => relief[i][0] + " — " + relief[i][2 + 2 * choice])
      .join("<br>") || "No parishes helped yet.") +
    "</p>"
  );
}
function achievements() {
  const list = [];
  const clicks = lifetime("events", "clicks"),
    gold = lifetime("received", "gold");
  [1000, 10000, 100000, 1000000, 1000000000].forEach((v, i) =>
    list.push([
      ["Novice", "Intermediate", "Professional", "Holy", "Ultra Holy"][i] +
        " Clicker",
      "button presses",
      clicks,
      v,
    ]),
  );
  [1000, 100000, 1000000, 100000000, 100000000000].forEach((v, i) =>
    list.push([
      ["Peasant", "Merchant", "Knight", "Captain", "Royal"][i] +
        " Gold Collector",
      "gold received",
      gold,
      v,
    ]),
  );
  list.push(
    ["First watch", "battles won", lifetime("events", "victories"), 1],
    ["Safe passage", "convoys saved", lifetime("events", "convoys"), 5],
    ["Good neighbor", "parishes helped", lifetime("events", "relief"), 5],
    ["Pathfinder", "quests finished", lifetime("events", "quests"), 10],
    ["The Last Watch", "campaigns won", s.wins, 1],
  );
  return (
    head(
      "Achievements",
      list.filter((x) => x[2] >= x[3]).length + " / " + list.length,
    ) +
    list
      .map(([name, task, n, goal]) =>
        row(
          "watch",
          name,
          fmt(n) + " / " + fmt(goal) + " " + task,
          n >= goal
            ? "Earned"
            : '<progress aria-label="' +
                name +
                '" value="' +
                n +
                '" max="' +
                goal +
                '"></progress>',
        ),
      )
      .join("")
  );
}
const relicKeys = ["map", "book", "plate0", "plate1", "plate2", "plate3"];
function project(k) {
  const [name, c, description, stage, req] = works[k];
  const lock =
    s.stage < stage
      ? "Clear encounter " + stage + "."
      : req && !s.built[req]
        ? "Requires " + works[req][0] + "."
        : "";
  return row(
    "home",
    name,
    description + " " + (s.built[k] ? "" : lock),
    s.built[k] ? "Complete" : btn("build:" + k, "Build", !!lock || !can(s, c)),
    s.built[k] ? "" : cost(c),
  );
}
function recipe(k) {
  const [name, requirement, c, reward] = crafts[k];
  return row(
    keys(reward)[0],
    name,
    "Makes " +
      supply(reward) +
      (!s.built[requirement] ? " · Requires " + works[requirement][0] : ""),
    btn("craft:" + k, "Make", !s.built[requirement] || !can(s, c)),
    cost(c),
  );
}
function millPanel() {
  if (!s.built.mill) return "";
  const n = s.millLevel;
  return row(
    "paper",
    "Paper mill · " + (n ? n + " sheets per cycle" : "Off"),
    pulp(s) +
      " wood per sheet every 10s. " +
      (n ? "Next cycle in " + (10 - (s.seconds % 10)) + "s." : ""),
    '<div class="controls mill">' +
      btn("mill:0", "Off", !n, "outline") +
      btn("mill:" + (n - 1), "−", !n, "outline") +
      btn("mill:" + (n + 1), "+", n >= 5, "outline") +
      "</div>",
  );
}
function church() {
  return (
    head("Church") +
    project("church") +
    project("acolytes") +
    project("priests") +
    project("bishop") +
    project("abbey") +
    (s.built.church
      ? row(
          "pages",
          "Scribe · " + s.crew.scribe,
          rates(s).pages + " pages / s",
          btn(
            "hire:scribe",
            "Hire",
            s.crew.scribe >= 100 || !can(s, price(s, "scribe")),
          ),
          cost(price(s, "scribe")),
        )
      : "") +
    head("Scriptorium") +
    project("mill") +
    millPanel() +
    recipe("bind") +
    project("press") +
    recipe("sell") +
    head("Parish relief", btn("tab:10", "Service"))
  );
}
function service() {
  const i = s.aid.length;
  return (
    head("Service") +
    relief
      .map((e, j) =>
        row(
          "home",
          e[0],
          j < i ? e[2 + 2 * s.aid[j]] + " · " + e[7] : e[1],
          j < i
            ? "Helped"
            : j === i && s.stage >= 4 + j * 5
              ? btn(
                  s.built.church ? "tab:4" : "tab:6",
                  s.built.church ? "Help" : "Church",
                )
              : "After battle " + (4 + j * 5),
        ),
      )
      .join("")
  );
}
function relics() {
  return (
    head("Relics", exact(s.stock.shards) + " shards") +
    btn("tab:4", "Search for shards", false, "outline") +
    recipe("study") +
    relicKeys.map(project).join("")
  );
}
function command() {
  return (
    head("Command post", fmt(power(s)) + " strength") +
    ["command", "handles", "carts", "teams", "hall", "roads"]
      .map(project)
      .join("") +
    head("Forge") +
    project("forge") +
    recipe("smelt") +
    head("Orders") +
    '<div class="controls">' +
    btn("tab:2", "Recruit guards") +
    btn("tab:7", "Scout the road") +
    btn("tab:3", "Battle") +
    "</div>"
  );
}
function tower() {
  return (
    head("Watchtower", btn("tab:3", "Battle")) +
    foes
      .map(([name, desc, hp], i) =>
        row(
          "watch",
          i + 1 + ". " + name,
          desc,
          i < s.stage
            ? "Cleared"
            : (i === s.stage ? "Next · " : "") +
                fmt(Math.ceil(hp * (s.hard ? 1.55 : 1))) +
                " HP",
        ),
      )
      .join("")
  );
}
function about() {
  return (
    head("Holy Wars · The Last Watch") +
    "<p>A fictional Christian strategy game about defending the valley and helping neighbors.</p>" +
    head("Version history") +
    "<p>2.2 · Kingdom statistics, production, achievements and restored menus.</p><p>2.1 · Classic navigation, dark mode and next steps.</p><p>2.0 · Five campaign chapters, parish relief and legacy rewards.</p>" +
    btn("guide", "Field guide")
  );
}
