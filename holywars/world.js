// Data is ordered by first availability. Costs are paid atomically.
const goods = [
  "gold",
  "wood",
  "grain",
  "iron",
  "steel",
  "silver",
  "pages",
  "shards",
];
const chapters = [
  "The Lower Vale",
  "The Old Pass",
  "The Broken Road",
  "The Four Fords",
  "The Last Watch",
];
const foes = [
  [
    "Wild boar",
    "A boar is loose in the barley. Drive it back to the trees.",
    25,
  ],
  ["Cliff racers", "The flock is diving at the ferry. Cover the crossing.", 48],
  [
    "Grove raiders",
    "Goblin scouts have cut the mill ropes. Hold the mill until repairs are done.",
    80,
  ],
  [
    "Bandits",
    "A wagon lies across the north road. Its driver is still inside.",
    125,
  ],
  [
    "The bridge troll",
    "Make space for the last cart before the bridge gives way.",
    190,
  ],
  ["Dire wolves", "A shepherd is stranded on the ridge with his flock.", 270],
  [
    "Orc outriders",
    "The outriders are circling the caravan. Keep the wagons together.",
    365,
  ],
  [
    "The hungry ogre",
    "Draw the giant away from the herds and into the empty quarry.",
    470,
  ],
  [
    "The one-eyed guard",
    "A cyclops holds the pass. Lead the villagers through the side gate.",
    610,
  ],
  [
    "Ash hounds",
    "The dogs have caught the trail of the children from the pass.",
    800,
  ],
  [
    "Copper ooze",
    "Clear the mine before the ore carts sink into the sludge.",
    1010,
  ],
  [
    "Hollow armor",
    "The regent’s clockwork sentries block the road to the foundry.",
    1260,
  ],
  [
    "The false seer",
    "A witch demands payment for safe passage. Free the hostages.",
    1540,
  ],
  [
    "The frost captain",
    "His soldiers have surrounded the church where the sick took shelter.",
    1880,
  ],
  [
    "The fallen scholar",
    "The regent’s sorcerer holds the archive. Rescue the copyists.",
    2250,
  ],
  [
    "Earth sentinel",
    "Use the survey plate to find firm ground beneath the moving scree.",
    2690,
  ],
  [
    "Fire sentinel",
    "Open the sluice before the kiln fires reach the cottages.",
    3190,
  ],
  [
    "Wind sentinel",
    "Signal the ferryman through the gale. Keep the ropes taut.",
    3760,
  ],
  [
    "Water sentinel",
    "Find the stones marked on the chart and guide the horses across.",
    4420,
  ],
  [
    "The iron marshal",
    "Hold the four crossings while the engineers lift the barriers.",
    5180,
  ],
  [
    "Three-headed hound",
    "The gate beast has cornered the royal messengers.",
    8200,
  ],
  [
    "Ouro & Boros",
    "Break both lines within four orders or the first will regroup.",
    9800,
  ],
  [
    "The silent host",
    "The regent has sent empty suits of armor to exhaust the watch.",
    13900,
  ],
  [
    "The winter guard",
    "Stand between the fleeing conscripts and their commander.",
    18800,
  ],
  [
    "The Black Regent",
    "Break the siege and bring the last families through the gate.",
    25100,
  ],
];
const tactics = ["Shield", "Flank", "Volley"];
const tells = [
  "A charge is coming",
  "They form a shield wall",
  "They scatter into the open",
];
const jobs = {
  peasant: ["Peasant", { gold: 8 }, "1 gold / s"],
  logger: ["Woodcutter", { gold: 12 }, "1 wood / s"],
  farmer: ["Farmer", { gold: 14, wood: 4 }, "1 grain / s"],
  miner: ["Miner", { gold: 40, wood: 15 }, "1 iron and 0.2 silver / s", "mine"],
  smith: ["Smith", { gold: 84, iron: 25 }, "1 steel / s", "forge"],
  merchant: ["Merchant", { wood: 60, silver: 8 }, "8 gold / s", "market"],
  scribe: ["Scribe", { gold: 90, wood: 60 }, "1 page / s", "church"],
  page: ["Page", { gold: 12, wood: 4 }, "2 strength", null, 2],
  squire: [
    "Squire",
    { gold: 34, grain: 10, wood: 15 },
    "6 strength",
    "yard",
    6,
  ],
  knight: [
    "Knight",
    { gold: 85, steel: 12, grain: 24 },
    "18 strength",
    "forge",
    18,
  ],
  captain: [
    "Knight-captain",
    { gold: 210, steel: 35, silver: 15 },
    "50 strength",
    "map",
    50,
  ],
  paladin: [
    "Paladin",
    { gold: 480, steel: 70, pages: 45 },
    "105 strength",
    "abbey",
    105,
  ],
  master: [
    "Master paladin",
    { gold: 950, steel: 145, pages: 110, silver: 65 },
    "230 strength",
    "book",
    230,
  ],
};
const works = {
  yard: [
    "Barracks",
    { gold: 24, wood: 12 },
    "Train squires. A page joins every 45s.",
    0,
  ],
  mine: ["Mine", { gold: 48, wood: 25 }, "Hire miners for iron and silver.", 1],
  saw: [
    "Watermill",
    { gold: 60, wood: 40 },
    "Double wood and hand gathering.",
    1,
  ],
  inn: [
    "Roadside inn",
    { wood: 65, grain: 30 },
    "A peasant, woodcutter or farmer joins every 30s.",
    2,
  ],
  forge: [
    "Forge",
    { gold: 98, iron: 25, wood: 50 },
    "Hire smiths and train knights.",
    3,
    "mine",
  ],
  church: [
    "Parish church",
    { gold: 120, wood: 80 },
    "Welcome scribes and open the relief house.",
    3,
  ],
  market: [
    "Bazaar",
    { gold: 140, iron: 45 },
    "Hire merchants and exchange goods.",
    4,
  ],
  guild: [
    "Guild charter",
    { gold: 230, wood: 190 },
    "Double gold and grain income.",
    5,
  ],
  map: ["Curious map", { shards: 2 }, "Find the captains’ outpost.", 5],
  stable: [
    "Hill pasture",
    { silver: 28, wood: 160 },
    "Feed mounts to double paladin strength.",
    6,
    "glade",
  ],
  abbey: [
    "Monastery",
    { gold: 330, pages: 45, wood: 240 },
    "Train paladins. A scribe joins every 60s.",
    7,
    "church",
  ],
  tools: [
    "Tempered tools",
    { steel: 100, pages: 60 },
    "Double iron, silver, steel and pages.",
    8,
  ],
  book: [
    "Book of service",
    { shards: 4, pages: 90 },
    "Train master paladins and lead longer journeys.",
    10,
    "abbey",
  ],
  saddle: [
    "Courier saddles",
    { steel: 200, silver: 120 },
    "Mounted paladins fight at triple strength.",
    13,
    "stable",
  ],
  hall: [
    "Chapter house",
    { wood: 800, pages: 310 },
    "Double the strength of pages, squires and knights.",
    15,
  ],
  roads: [
    "Relay stations",
    { gold: 1800, steel: 260 },
    "Journeys take half as long.",
    16,
  ],
};
const plates = ["Earth", "Fire", "Wind", "Water"];
plates.forEach(
  (name, i) =>
    (works["plate" + i] = [
      name + " plate",
      { shards: 2, silver: 35 },
      "Survey record for the " + name.toLowerCase() + " crossing.",
      12,
    ]),
);
const missions = [
  ["Clear the trail", 15, { wood: 55, gold: 45 }],
  ["Escort the harvest", 24, { grain: 130, gold: 120 }],
  ["Survey the quarry", 32, { iron: 95, silver: 22 }],
  ["Search the glade", 35, { shards: 2 }],
  ["Trace the old road", 55, { shards: 5, steel: 150 }],
];
// Each relief choice is a material commitment. Both routes keep people safe.
const relief = [
  [
    "The roadside",
    "A wounded traveler lies beside a broken axle. The inn is a mile away.",
    "Pay for his room",
    { gold: 55 },
    "Carry him on a litter",
    { wood: 35 },
    "Luke 10:30–37",
    "He left the litter at the inn for the next traveler.",
  ],
  [
    "The empty table",
    "The parish has more guests than loaves tonight.",
    "Share the harvest",
    { grain: 95 },
    "Buy bread upriver",
    { gold: 170 },
    "James 2:14–17",
    "The baker worked beside the guests until morning.",
  ],
  [
    "A white flag",
    "Hungry soldiers have laid down their weapons. Some robbed this village last winter.",
    "Set places for them",
    { grain: 200 },
    "Send a provision cart",
    { wood: 210, gold: 250 },
    "Romans 12:17–21",
    "One recognized the miller he had robbed. They spoke until the lamps burned low.",
  ],
  [
    "The borrowed bell",
    "Floodwaters have cut off the hill farms. The church gathers to pray, then the boat crews take their places.",
    "Build rescue boats",
    { wood: 580 },
    "Hire the ferry fleet",
    { silver: 160 },
    "Luke 10:30–37",
    "The last boat carried the ferryman home. His daughter rang the all-clear.",
  ],
  [
    "Open gates",
    "The regent’s own household has joined the refugees. The wardens look to you.",
    "Open the granary",
    { grain: 800 },
    "Build winter quarters",
    { wood: 950, steel: 180 },
    "Romans 12:17–21",
    "The watch kept the gates open until everyone was inside.",
  ],
];
const legacies = [
  "Granaries · start with 150 grain and gold",
  "Apprentices · start with three of each basic worker",
  "Veterans · +25% strength",
];
