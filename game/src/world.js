// world.js — the winter coast Solstice Courier flies over.
// A deterministic heightfield: open sea to the west, snow hills and pine
// forest to the east, one lit runway on the flat by the shore, and a course
// of glowing delivery rings strung along the coast road.

export const SEA_LEVEL = 0;
export const RUNWAY = { x: 120, zMin: -280, zMax: 280, halfWidth: 16, height: 2 };

function ridge(x, z) {
  return Math.abs(Math.sin(x * 0.0021 + z * 0.0013 + 1.2)) * 46;
}

function rollingHills(x, z) {
  return (
    Math.sin(x * 0.004 + 1.7) * Math.cos(z * 0.003 - 0.6) * 17 +
    Math.sin(x * 0.011 + 0.4) * Math.sin(z * 0.009 + 2.1) * 8 +
    Math.sin((x + z) * 0.017) * 3
  );
}

// Raw land height before the runway flattening. The shore falls away to the
// west so the map reads as a coast: water, beach, fields, then high ground.
export function rawHeight(x, z) {
  const eastRise = Math.max(0, (x + 260) * 0.055);
  const seaDip = x < -260 ? (x + 260) * 0.05 : 0;
  return rollingHills(x, z) + ridge(x, z) * Math.min(1, Math.max(0, (x + 100) / 700)) + eastRise + seaDip - 6;
}

function smoothstep(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Terrain height with the airfield apron pressed flat around the runway.
export function terrainHeight(x, z) {
  const h = rawHeight(x, z);
  const nearStrip =
    (1 - smoothstep(RUNWAY.halfWidth + 14, RUNWAY.halfWidth + 130, Math.abs(x - RUNWAY.x))) *
    (1 - smoothstep(RUNWAY.zMax + 40, RUNWAY.zMax + 260, Math.abs(z)));
  return h * (1 - nearStrip) + RUNWAY.height * nearStrip;
}

// Colour of one terrain facet, by height and slope: deep water, shallows,
// wet sand, winter fields, pine green, rock, then snow on the tops.
export function terrainColour(h, slope, checker) {
  if (h < -7) return [24, 52, 92];
  if (h < -1.5) return [35, 82, 122];
  if (h < 0.6) return [96, 140, 150];
  if (h < 2.2) return checker ? [196, 178, 138] : [186, 166, 126];
  if (h < 14) return checker ? [92, 118, 72] : [104, 128, 78];
  if (h < 30) return slope > 0.55 ? [96, 94, 88] : checker ? [54, 88, 62] : [62, 98, 68];
  if (h < 52) return slope > 0.4 ? [110, 104, 98] : [206, 216, 232];
  return [222, 230, 244];
}

// The delivery course: eight rings, each a parcel drop over a coastal
// village, climbing from the shore up over the ridge and back to the field.
export const RINGS = [
  { x: 120, y: 95, z: 620, r: 42, name: "Harbourmouth" },
  { x: -60, y: 80, z: 1180, r: 40, name: "Saltmarsh" },
  { x: 340, y: 150, z: 1680, r: 42, name: "Pinewatch" },
  { x: 780, y: 230, z: 1250, r: 44, name: "Highfold" },
  { x: 980, y: 260, z: 420, r: 44, name: "Ridgegate" },
  { x: 760, y: 210, z: -420, r: 42, name: "Emberwick" },
  { x: 300, y: 140, z: -980, r: 40, name: "Low Lantern" },
  { x: 120, y: 85, z: -560, r: 42, name: "Home Field" },
];

// Village lights scattered on low ground, deterministic from a seed so the
// coast looks the same every flight and in every screenshot.
export function villageLights() {
  const lights = [];
  let seed = 20261220;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const centres = [
    [60, 700], [-40, 1250], [300, 1600], [700, 1150],
    [900, 350], [700, -500], [260, -1050], [40, -250],
  ];
  for (const [cx, cz] of centres) {
    const count = 26 + Math.floor(rand() * 20);
    for (let i = 0; i < count; i++) {
      const x = cx + (rand() - 0.5) * 260;
      const z = cz + (rand() - 0.5) * 260;
      const h = terrainHeight(x, z);
      if (h > 1 && h < 46) lights.push({ x, y: h + 2.5, z, warm: 0.7 + rand() * 0.3 });
    }
  }
  return lights;
}

// Pine trees on the mid slopes, same seeded scatter as the villages.
export function pineForest() {
  const trees = [];
  let seed = 987654;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    const x = -200 + rand() * 1700;
    const z = -1600 + rand() * 3400;
    const h = terrainHeight(x, z);
    if (h > 8 && h < 44 && Math.abs(x - RUNWAY.x) > 90) {
      trees.push({ x, y: h, z, size: 7 + rand() * 7 });
    }
  }
  return trees;
}
