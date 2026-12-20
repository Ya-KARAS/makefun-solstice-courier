// main.js — Solstice Courier: eight parcels, one short winter's day.
// You are the dusk mail pilot for a string of coastal villages. Thread
// each glowing ring to drop its parcel before the lamps are lit, mind
// your fuel and your airspeed in the turns, then bring the little green
// mail plane home to the lit strip. Keyboard and mouse both fly her.
// The route climbs from the harbour over the pine ridge and back down
// the coast, so every leg asks something different of the throttle.

import { newFlight, stepFlight } from "./flight.js";
import { villageLights, pineForest, RINGS } from "./world.js";
import {
  makeCamera, drawSky, drawTerrain, drawRunway,
  drawRings, drawLightsAndPines,
} from "./render.js";
import { drawAircraft, drawPanelAndHud, drawMessage } from "./hud.js";

const canvas = document.getElementById("sky");
const ctx = canvas.getContext("2d");
const lights = villageLights();
const pines = pineForest();

let flight = newFlight();
const keys = new Set();
let mouseSteer = null;
let started = false;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

// Screenshot presets: the same game, posed mid-sortie so the cover shows
// the coast, the rings and the instruments exactly as a pilot sees them.
function poseForShot(name) {
  started = true;
  if (name === "start") {
    Object.assign(flight, {
      x: 120, y: 128, z: 40, yaw: 0.06, pitch: 0.03, roll: -0.08,
      speed: 74, throttle: 0.72, fuel: 96, state: "flying",
      message: "Eight villages wait for the solstice mail.",
      messageUntil: 999,
    });
  } else if (name === "play") {
    Object.assign(flight, {
      x: 150, y: 185, z: 1280, yaw: 0.4, pitch: 0.07, roll: 0.3,
      speed: 82, throttle: 0.8, fuel: 71, state: "flying",
      ringIndex: 2, parcels: 2, score: 740,
      message: "Delivered to Saltmarsh. Next: Pinewatch.",
      messageUntil: 999,
    });
  } else if (name === "end") {
    Object.assign(flight, {
      x: 120, y: 64, z: -760, yaw: 0.02, pitch: -0.06, roll: 0.05,
      speed: 48, throttle: 0.34, fuel: 38, state: "flying",
      ringIndex: RINGS.length, parcels: RINGS.length, score: 3480,
      message: "All parcels away — final approach to the lit strip.",
      messageUntil: 999,
    });
  }
  flight.time = 42;
}
if (shot) poseForShot(shot);

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener("resize", resize);
resize();

window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  if (!started && (event.code === "Enter" || event.code === "Space")) started = true;
  if ((flight.state === "crashed" || flight.state === "landed" || flight.state === "finished")
      && event.code === "KeyR") {
    flight = newFlight();
    started = true;
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.code));

canvas.addEventListener("pointerdown", (event) => {
  mouseSteer = { x: event.clientX, y: event.clientY };
  started = true;
});
window.addEventListener("pointermove", (event) => {
  if (mouseSteer) mouseSteer = { x: event.clientX, y: event.clientY };
});
window.addEventListener("pointerup", () => { mouseSteer = null; });
canvas.addEventListener("wheel", (event) => {
  flight.throttle = Math.min(1, Math.max(0, flight.throttle - Math.sign(event.deltaY) * 0.06));
}, { passive: true });

function readInput() {
  const input = { pitch: 0, roll: 0, throttleDelta: 0, boost: 0 };
  if (keys.has("ArrowUp") || keys.has("KeyW")) input.pitch += 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) input.pitch -= 1;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) input.roll -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) input.roll += 1;
  if (keys.has("ShiftLeft") || keys.has("ShiftRight")) input.throttleDelta += 1;
  if (keys.has("ControlLeft") || keys.has("ControlRight")) input.throttleDelta -= 1;
  if (keys.has("Space")) input.boost = 1;
  if (mouseSteer) {
    const dx = (mouseSteer.x / window.innerWidth - 0.5) * 2;
    const dy = (mouseSteer.y / window.innerHeight - 0.5) * 2;
    input.roll += Math.max(-1, Math.min(1, dx * 1.6));
    input.pitch += Math.max(-1, Math.min(1, -dy * 1.4));
  }
  return input;
}

function drawTitleCard(width, height) {
  ctx.save();
  ctx.fillStyle = "rgba(13,17,38,0.58)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 74px Georgia, serif";
  ctx.fillText("SOLSTICE COURIER", width / 2, height * 0.3);
  ctx.fillStyle = "#f7ead0";
  ctx.font = "italic 27px Georgia, serif";
  ctx.fillText("Eight parcels. One short winter's day. Home before the lamps.", width / 2, height * 0.3 + 48);
  ctx.font = "21px Georgia, serif";
  const lines = [
    "Shift / Ctrl — throttle      Arrow keys or WASD — pitch and bank",
    "Drag the mouse to steer, wheel for throttle, Space for a boost of power",
    "Thread each golden ring to drop its parcel; villages top up your fuel",
    "Then land gently on the lit strip — slow, level, and into the dusk",
    "",
    "Press Enter to roll",
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? "#ffd166" : "#efe3c8";
    ctx.font = i === lines.length - 1 ? "700 26px Georgia, serif" : "21px Georgia, serif";
    ctx.fillText(line, width / 2, height * 0.52 + i * 36);
  });
  ctx.restore();
}

function drawEndCard(width, height) {
  if (flight.state !== "crashed" && flight.state !== "landed" && flight.state !== "finished") return;
  ctx.save();
  ctx.fillStyle = "rgba(13,17,38,0.55)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 58px Georgia, serif";
  const title = flight.state === "crashed"
    ? "DOWN IN THE SNOW"
    : flight.state === "finished" ? "THE MAIL IS HOME" : "SAFE ON THE STRIP";
  ctx.fillText(title, width / 2, height * 0.36);
  ctx.fillStyle = "#f7ead0";
  ctx.font = "26px Georgia, serif";
  ctx.fillText(
    `${flight.parcels} of ${RINGS.length} parcels delivered · score ${flight.score} · fuel ${Math.round(flight.fuel)}% left`,
    width / 2, height * 0.36 + 52,
  );
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText("Press R to fly the route again", width / 2, height * 0.36 + 104);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const { width, height } = canvas;
  if (started && !shot) stepFlight(flight, readInput(), dt);
  if (shot) flight.time += dt;

  const cam = makeCamera(flight, width, height);
  drawSky(ctx, cam, flight, flight.time);
  drawTerrain(ctx, cam, flight);
  drawRunway(ctx, cam, flight.time);
  drawLightsAndPines(ctx, cam, lights, pines);
  drawRings(ctx, cam, flight, flight.time);
  drawAircraft(ctx, width, height, flight, flight.time);
  drawPanelAndHud(ctx, width, height, flight);
  drawMessage(ctx, width, flight);
  if (!started) drawTitleCard(width, height);
  drawEndCard(width, height);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
