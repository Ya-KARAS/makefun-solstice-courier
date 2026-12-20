// render.js — painting the dusk coast from the chase camera.
// A small software 3D pipeline on a 2D canvas: project the heightfield,
// the runway, the rings and the village lights through one camera, sort
// far to near, and let distance fog melt everything into the sunset.

import { terrainHeight, terrainColour, RUNWAY, RINGS } from "./world.js";

const HORIZON = [244, 178, 128];
const FOG_DISTANCE = 2600;

export function makeCamera(flight, width, height) {
  const back = 30;
  const up = 10.5;
  const camPitch = flight.pitch - 0.11;
  const fx = Math.sin(flight.yaw) * Math.cos(camPitch);
  const fy = Math.sin(camPitch);
  const fz = Math.cos(flight.yaw) * Math.cos(camPitch);
  const cam = {
    x: flight.x - fx * back,
    y: flight.y - fy * back + up,
    z: flight.z - fz * back,
    fx, fy, fz,
    width, height,
    focal: height * 1.05,
  };
  // Right and up vectors, rolled with the aircraft so the world tilts.
  let rx = fz, ry = 0, rz = -fx;
  const rl = Math.hypot(rx, ry, rz) || 1;
  rx /= rl; ry /= rl; rz /= rl;
  let ux = fy * rz - fz * ry;
  let uy = fz * rx - fx * rz;
  let uz = fx * ry - fy * rx;
  const cosR = Math.cos(-flight.roll * 0.82);
  const sinR = Math.sin(-flight.roll * 0.82);
  cam.rx = rx * cosR + ux * sinR;
  cam.ry = ry * cosR + uy * sinR;
  cam.rz = rz * cosR + uz * sinR;
  cam.ux = ux * cosR - rx * sinR;
  cam.uy = uy * cosR - ry * sinR;
  cam.uz = uz * cosR - rz * sinR;
  return cam;
}

// Project a world point; returns null when behind the camera.
export function project(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const dz = z - cam.z;
  const cz = dx * cam.fx + dy * cam.fy + dz * cam.fz;
  if (cz < 2) return null;
  const cx = dx * cam.rx + dy * cam.ry + dz * cam.rz;
  const cy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
  return {
    x: cam.width / 2 + (cx / cz) * cam.focal,
    y: cam.height / 2 - (cy / cz) * cam.focal,
    depth: cz,
    scale: cam.focal / cz,
  };
}

function fogged(colour, depth) {
  const t = Math.min(1, depth / FOG_DISTANCE);
  const f = t * t * 0.88;
  return `rgb(${Math.round(colour[0] + (HORIZON[0] - colour[0]) * f)},` +
    `${Math.round(colour[1] + (HORIZON[1] - colour[1]) * f)},` +
    `${Math.round(colour[2] + (HORIZON[2] - colour[2]) * f)})`;
}

export function drawSky(ctx, cam, flight, time) {
  const { width, height } = cam;
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#1d2a5e");
  grad.addColorStop(0.34, "#4a4a86");
  grad.addColorStop(0.52, "#c96f5e");
  grad.addColorStop(0.62, "#f4b280");
  grad.addColorStop(0.7, "#8a5a63");
  grad.addColorStop(1, "#2c3350");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Early stars overhead, fading toward the sunset band.
  ctx.fillStyle = "rgba(255,250,235,0.85)";
  for (let i = 0; i < 110; i++) {
    const sx = ((i * 733) % 1280) / 1280 * width;
    const sy = ((i * 389) % 300) / 720 * height;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.globalAlpha = twinkle * Math.max(0, 1 - sy / (height * 0.42));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The low solstice sun, west over the sea, with a halo.
  const sun = project(cam, flight.x - 4200, 210, flight.z + 900);
  if (sun) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 260);
    halo.addColorStop(0, "rgba(255,214,150,0.95)");
    halo.addColorStop(0.25, "rgba(255,170,110,0.45)");
    halo.addColorStop(1, "rgba(255,150,100,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe3ae";
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // A crescent moon climbing in the east.
  const moon = project(cam, flight.x + 3800, 1500, flight.z - 1400);
  if (moon) {
    ctx.fillStyle = "#f6efdc";
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#39406e";
    ctx.beginPath();
    ctx.arc(moon.x + 10, moon.y - 5, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTerrain(ctx, cam, flight) {
  const step = 64;
  const range = 27;
  const baseX = Math.round(flight.x / step) * step;
  const baseZ = Math.round(flight.z / step) * step;
  const quads = [];
  for (let i = -range; i < range; i++) {
    for (let j = -range; j < range; j++) {
      const x0 = baseX + i * step;
      const z0 = baseZ + j * step;
      const corners = [
        [x0, z0], [x0 + step, z0], [x0 + step, z0 + step], [x0, z0 + step],
      ];
      const heights = corners.map(([x, z]) => terrainHeight(x, z));
      const avgH = (heights[0] + heights[1] + heights[2] + heights[3]) / 4;
      const slope = Math.max(...heights) - Math.min(...heights);
      const pts = corners.map(([x, z], k) => project(cam, x, Math.max(heights[k], -1.2), z));
      if (pts.some((p) => !p)) continue;
      const depth = (pts[0].depth + pts[2].depth) / 2;
      if (depth > FOG_DISTANCE + 500) continue;
      quads.push({ pts, depth, colour: terrainColour(avgH, slope / step, (i + j) % 2 === 0) });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const quad of quads) {
    ctx.fillStyle = fogged(quad.colour, quad.depth);
    ctx.beginPath();
    ctx.moveTo(quad.pts[0].x, quad.pts[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(quad.pts[k].x, quad.pts[k].y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawRunway(ctx, cam, time) {
  const y = RUNWAY.height + 0.4;
  const strip = [
    [RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zMin],
    [RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zMin],
    [RUNWAY.x + RUNWAY.halfWidth, RUNWAY.zMax],
    [RUNWAY.x - RUNWAY.halfWidth, RUNWAY.zMax],
  ].map(([x, z]) => project(cam, x, y, z));
  if (strip.every(Boolean)) {
    ctx.fillStyle = "#33363f";
    ctx.beginPath();
    ctx.moveTo(strip[0].x, strip[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(strip[k].x, strip[k].y);
    ctx.closePath();
    ctx.fill();
  }
  // Centreline dashes and threshold bars.
  ctx.fillStyle = "#e8e4d8";
  for (let z = RUNWAY.zMin + 24; z < RUNWAY.zMax - 20; z += 46) {
    const a = project(cam, RUNWAY.x - 1.1, y + 0.1, z);
    const b = project(cam, RUNWAY.x + 1.1, y + 0.1, z);
    const c = project(cam, RUNWAY.x + 1.1, y + 0.1, z + 22);
    const d = project(cam, RUNWAY.x - 1.1, y + 0.1, z + 22);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();
  }
  // Edge lamps, amber, breathing gently in the cold.
  for (let z = RUNWAY.zMin; z <= RUNWAY.zMax; z += 56) {
    for (const side of [-1, 1]) {
      const p = project(cam, RUNWAY.x + side * (RUNWAY.halfWidth + 3), y + 1.6, z);
      if (!p) continue;
      const glow = 0.75 + 0.25 * Math.sin(time * 2 + z * 0.05);
      const r = Math.max(1.6, Math.min(7, p.scale * 1.1));
      ctx.fillStyle = `rgba(255,190,90,${0.35 * glow})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd98c";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawRings(ctx, cam, flight, time) {
  RINGS.forEach((ring, index) => {
    const centre = project(cam, ring.x, ring.y, ring.z);
    if (!centre || centre.depth > 3400) return;
    const done = index < flight.ringIndex;
    const next = index === flight.ringIndex;
    const pulse = next ? 1 + Math.sin(time * 3.2) * 0.05 : 1;
    const radius = Math.max(3, ring.r * centre.scale * pulse);
    ctx.save();
    ctx.lineWidth = Math.max(2, Math.min(13, centre.scale * 3.4));
    ctx.strokeStyle = done
      ? "rgba(140,220,170,0.35)"
      : next ? "#ffd166" : "rgba(255,209,102,0.45)";
    ctx.shadowColor = next ? "rgba(255,190,80,0.9)" : "transparent";
    ctx.shadowBlur = next ? 26 : 0;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (next) {
      // Lanterns around the hoop and the village name above it.
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + time * 0.5;
        const lx = centre.x + Math.cos(a) * radius;
        const ly = centre.y + Math.sin(a) * radius;
        ctx.fillStyle = "#fff3cf";
        ctx.beginPath();
        ctx.arc(lx, ly, Math.max(1.8, Math.min(5, centre.scale * 1.2)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = `600 ${Math.max(13, Math.min(26, centre.scale * 9))}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(20,22,44,0.55)";
      const label = `${ring.name} — parcel ${index + 1} of ${RINGS.length}`;
      const w = ctx.measureText(label).width;
      ctx.fillRect(centre.x - w / 2 - 10, centre.y - radius - 38, w + 20, 30);
      ctx.fillStyle = "#ffe9bb";
      ctx.fillText(label, centre.x, centre.y - radius - 17);
    }
  });
}

export function drawLightsAndPines(ctx, cam, lights, pines) {
  for (const tree of pines) {
    const base = project(cam, tree.x, tree.y, tree.z);
    if (!base || base.depth > 1500) continue;
    const top = project(cam, tree.x, tree.y + tree.size, tree.z);
    if (!top) continue;
    const w = Math.max(1, tree.size * 0.32 * base.scale);
    ctx.fillStyle = fogged([34, 66, 48], base.depth);
    ctx.beginPath();
    ctx.moveTo(base.x - w, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.lineTo(base.x + w, base.y);
    ctx.closePath();
    ctx.fill();
  }
  for (const light of lights) {
    const p = project(cam, light.x, light.y, light.z);
    if (!p || p.depth > 3000) continue;
    const r = Math.max(1.1, Math.min(4.2, p.scale * 1.5));
    ctx.fillStyle = `rgba(255,${Math.round(180 * light.warm)},90,0.28)`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffdf9e";
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
}
