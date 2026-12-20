// hud.js — the aircraft in frame, her lit instruments, and the pilot's HUD.
// The mail plane is drawn in screen space at the bottom centre, banking
// against the tilting world; below her, a brass-and-leather panel carries
// four glowing gauges, and the top of the screen carries the flight data
// every pilot checks first: altitude, speed and heading.

import { headingDegrees, altitudeFeet, speedKnots, bearingToRing } from "./flight.js";
import { RINGS } from "./world.js";

export function drawAircraft(ctx, width, height, flight, time) {
  const cx = width / 2;
  const cy = height * 0.64 + Math.sin(time * 2.1) * 3 - flight.pitch * 46;
  const bank = -flight.roll * 0.55;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  const s = Math.min(width, height) / 620;

  // Propeller disc, a translucent blur with two ghost blades.
  ctx.fillStyle = "rgba(230,235,245,0.13)";
  ctx.beginPath();
  ctx.ellipse(0, -6 * s, 15 * s, 88 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(240,244,252,0.35)";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.ellipse(0, -6 * s, 15 * s, 88 * s, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Main wing, cream canvas with crimson tips, seen from behind-above.
  const wing = (side) => {
    ctx.beginPath();
    ctx.moveTo(side * 14 * s, 6 * s);
    ctx.lineTo(side * 196 * s, -26 * s);
    ctx.lineTo(side * 214 * s, -12 * s);
    ctx.lineTo(side * 196 * s, 16 * s);
    ctx.lineTo(side * 16 * s, 30 * s);
    ctx.closePath();
    ctx.fillStyle = "#f0e3c8";
    ctx.fill();
    ctx.strokeStyle = "rgba(90,60,40,0.55)";
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    // Crimson tip and rib stitching.
    ctx.beginPath();
    ctx.moveTo(side * 168 * s, -21 * s);
    ctx.lineTo(side * 196 * s, -26 * s);
    ctx.lineTo(side * 214 * s, -12 * s);
    ctx.lineTo(side * 196 * s, 16 * s);
    ctx.lineTo(side * 168 * s, 12 * s);
    ctx.closePath();
    ctx.fillStyle = "#b03a3a";
    ctx.fill();
    ctx.strokeStyle = "rgba(120,90,60,0.35)";
    ctx.lineWidth = 1.4 * s;
    for (let k = 1; k <= 5; k++) {
      ctx.beginPath();
      ctx.moveTo(side * (30 + k * 26) * s, (2 - k * 4.4) * s);
      ctx.lineTo(side * (30 + k * 26) * s, (27 - k * 2.2) * s);
      ctx.stroke();
    }
    // Struts down to the fuselage.
    ctx.strokeStyle = "#5d4630";
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(side * 92 * s, 2 * s);
    ctx.lineTo(side * 16 * s, 44 * s);
    ctx.stroke();
  };
  wing(-1);
  wing(1);

  // Fuselage: deep green spine tapering to the tail.
  const body = ctx.createLinearGradient(-30 * s, 0, 30 * s, 0);
  body.addColorStop(0, "#1e4638");
  body.addColorStop(0.5, "#2e6b52");
  body.addColorStop(1, "#173a2e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-17 * s, -58 * s);
  ctx.quadraticCurveTo(0, -72 * s, 17 * s, -58 * s);
  ctx.quadraticCurveTo(24 * s, 10 * s, 12 * s, 74 * s);
  ctx.quadraticCurveTo(0, 86 * s, -12 * s, 74 * s);
  ctx.quadraticCurveTo(-24 * s, 10 * s, -17 * s, -58 * s);
  ctx.fill();
  // Gold cheatline.
  ctx.strokeStyle = "#d9a84e";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-19 * s, -20 * s);
  ctx.quadraticCurveTo(-21 * s, 30 * s, -11 * s, 72 * s);
  ctx.moveTo(19 * s, -20 * s);
  ctx.quadraticCurveTo(21 * s, 30 * s, 11 * s, 72 * s);
  ctx.stroke();

  // Open cockpit: leather rim, the pilot's scarf streaming, parcel sack.
  ctx.fillStyle = "#3a2a1c";
  ctx.beginPath();
  ctx.ellipse(0, 18 * s, 15 * s, 26 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4a2f";
  ctx.beginPath();
  ctx.ellipse(0, 16 * s, 12 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8c39a"; // pilot's head, helmeted
  ctx.beginPath();
  ctx.arc(0, 6 * s, 9.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a28";
  ctx.beginPath();
  ctx.arc(0, 3 * s, 10 * s, Math.PI, Math.PI * 2);
  ctx.fill();
  const scarfWave = Math.sin(time * 9) * 6 * s;
  ctx.strokeStyle = "#c8452c";
  ctx.lineWidth = 6 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(4 * s, 12 * s);
  ctx.quadraticCurveTo(20 * s, 26 * s + scarfWave, 30 * s, 48 * s + scarfWave * 1.6);
  ctx.stroke();
  ctx.fillStyle = "#a9805a"; // mail sack behind the seat
  ctx.beginPath();
  ctx.ellipse(0, 52 * s, 13 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7d5c3c";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-13 * s, 46 * s);
  ctx.lineTo(13 * s, 46 * s);
  ctx.stroke();

  // Tailplane and rudder with the courier's lantern emblem.
  ctx.fillStyle = "#f0e3c8";
  ctx.beginPath();
  ctx.moveTo(-58 * s, 78 * s);
  ctx.lineTo(58 * s, 78 * s);
  ctx.lineTo(48 * s, 94 * s);
  ctx.lineTo(-48 * s, 94 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,40,0.5)";
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = "#b03a3a";
  ctx.beginPath();
  ctx.moveTo(-4 * s, 66 * s);
  ctx.lineTo(4 * s, 66 * s);
  ctx.lineTo(7 * s, 98 * s);
  ctx.lineTo(-7 * s, 98 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(0, 82 * s, 4.5 * s, 0, Math.PI * 2);
  ctx.fill();

  // Navigation lights: red port, green starboard, white tail strobe.
  const blink = Math.sin(time * 4.4) > 0.55;
  const lamp = (x, y, colour, r) => {
    ctx.fillStyle = colour;
    ctx.shadowColor = colour;
    ctx.shadowBlur = 16 * s;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  };
  lamp(-208 * s, -12 * s, "#ff5040", 5 * s);
  lamp(208 * s, -12 * s, "#3fe07a", 5 * s);
  if (blink) lamp(0, 100 * s, "#ffffff", 4.5 * s);

  ctx.restore();
}

function gauge(ctx, x, y, r, label, fraction, valueText, danger) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#1a1d2b";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#c9a45c";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.fillStyle = danger ? "#3d1f22" : "#232840";
  ctx.fill();
  // Tick marks, lit amber.
  ctx.strokeStyle = "#ffca7a";
  ctx.lineWidth = 2;
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI * 0.75 + (k / 10) * Math.PI * 1.5;
    const inner = k % 5 === 0 ? r - 16 : r - 11;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + Math.min(1, Math.max(0, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = danger ? "#ff6a55" : "#ffe2a8";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (r - 13), y + Math.sin(needle) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = "#c9a45c";
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4e3bb";
  ctx.font = "600 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y - r + 17);
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(valueText, x, y + 26);
  ctx.restore();
}

export function drawPanelAndHud(ctx, width, height, flight) {
  const alt = altitudeFeet(flight);
  const spd = speedKnots(flight);
  const hdg = Math.round(headingDegrees(flight));

  // Top strip: the three numbers, big and unmissable.
  ctx.save();
  ctx.fillStyle = "rgba(16,20,40,0.62)";
  ctx.fillRect(0, 0, width, 58);
  ctx.fillStyle = "#f7ead0";
  ctx.font = "700 25px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(`ALT ${alt.toLocaleString("en-GB")} FT`, 26, 38);
  ctx.fillText(`SPD ${spd} KT`, 300, 38);
  ctx.fillText(`HDG ${String(hdg).padStart(3, "0")}°`, 520, 38);
  ctx.textAlign = "right";
  ctx.fillText(`PARCELS ${flight.parcels}/${RINGS.length}`, width - 300, 38);
  ctx.fillText(`SCORE ${flight.score}`, width - 26, 38);

  // Compass tape under the strip, centred on the current heading.
  ctx.font = "600 15px Georgia, serif";
  ctx.textAlign = "center";
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((hdg + d) % 360 + 360) % 360;
    const x = width / 2 + d * 7;
    ctx.fillStyle = "rgba(247,234,208,0.9)";
    ctx.fillRect(x - 1, 62, 2, heading % 45 === 0 ? 14 : 8);
    if (heading % 45 === 0) ctx.fillText(points[heading / 45], x, 94);
  }
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.moveTo(width / 2 - 8, 60);
  ctx.lineTo(width / 2 + 8, 60);
  ctx.lineTo(width / 2, 72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Guide arrow to the next ring, with distance and climb.
  const guide = bearingToRing(flight);
  if (guide && flight.state === "flying") {
    ctx.save();
    ctx.translate(width - 92, 150);
    ctx.rotate(guide.relative);
    ctx.fillStyle = "#ffd166";
    ctx.shadowColor = "rgba(255,190,80,0.8)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(13, 16);
    ctx.lineTo(0, 6);
    ctx.lineTo(-13, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffe9bb";
    ctx.font = "600 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(guide.name, width - 92, 205);
    ctx.fillText(`${(guide.distance / 500).toFixed(1)} mi`, width - 92, 227);
    ctx.fillText(guide.climb > 12 ? "climb" : guide.climb < -12 ? "descend" : "level", width - 92, 249);
  }

  // Instrument panel across the bottom, brass rim catching the light.
  const panelH = 118;
  const panelY = height - panelH;
  const grad = ctx.createLinearGradient(0, panelY, 0, height);
  grad.addColorStop(0, "#3b2d20");
  grad.addColorStop(0.12, "#2a2018");
  grad.addColorStop(1, "#171208");
  ctx.fillStyle = grad;
  ctx.fillRect(0, panelY, width, panelH);
  ctx.fillStyle = "#c9a45c";
  ctx.fillRect(0, panelY, width, 3);
  const gy = panelY + panelH / 2 + 4;
  const spacing = Math.min(190, width / 5.4);
  const startX = width / 2 - spacing * 1.5;
  gauge(ctx, startX, gy, 47, "SPEED KT", spd / 240, String(spd), spd < 62 && !flight.groundRoll);
  gauge(ctx, startX + spacing, gy, 47, "ALTITUDE FT", alt / 2400, alt.toLocaleString("en-GB"), false);
  gauge(ctx, startX + spacing * 2, gy, 47, "HEADING", hdg / 360, `${String(hdg).padStart(3, "0")}°`, false);
  gauge(ctx, startX + spacing * 3, gy, 47, "FUEL", flight.fuel / 100, `${Math.round(flight.fuel)}%`, flight.fuel < 22);

  // Throttle quadrant on the left of the panel.
  const tx = 58;
  ctx.fillStyle = "#120e08";
  ctx.fillRect(tx - 14, panelY + 18, 28, panelH - 36);
  ctx.strokeStyle = "#c9a45c";
  ctx.lineWidth = 2;
  ctx.strokeRect(tx - 14, panelY + 18, 28, panelH - 36);
  const knobY = panelY + panelH - 24 - flight.throttle * (panelH - 52);
  ctx.fillStyle = "#b03a3a";
  ctx.beginPath();
  ctx.arc(tx, knobY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4e3bb";
  ctx.font = "600 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("THROTTLE", tx, panelY + panelH - 6);

  // Vertical-speed ribbon on the right.
  const vx = width - 58;
  ctx.fillStyle = "#120e08";
  ctx.fillRect(vx - 14, panelY + 18, 28, panelH - 36);
  ctx.strokeStyle = "#c9a45c";
  ctx.strokeRect(vx - 14, panelY + 18, 28, panelH - 36);
  const vFrac = Math.min(1, Math.max(-1, flight.verticalSpeed / 26));
  const midY = panelY + panelH / 2;
  ctx.fillStyle = vFrac >= 0 ? "#7fd08a" : "#e08a5a";
  ctx.fillRect(vx - 8, Math.min(midY, midY - vFrac * 38), 16, Math.abs(vFrac * 38));
  ctx.fillStyle = "#f4e3bb";
  ctx.fillText("CLIMB", vx, panelY + panelH - 6);
}

export function drawMessage(ctx, width, flight) {
  if (!flight.message || flight.time > flight.messageUntil) return;
  ctx.save();
  ctx.font = "600 24px Georgia, serif";
  ctx.textAlign = "center";
  const w = ctx.measureText(flight.message).width;
  ctx.fillStyle = "rgba(16,20,40,0.66)";
  ctx.fillRect(width / 2 - w / 2 - 18, 116, w + 36, 42);
  ctx.fillStyle = "#ffe9bb";
  ctx.fillText(flight.message, width / 2, 145);
  ctx.restore();
}
