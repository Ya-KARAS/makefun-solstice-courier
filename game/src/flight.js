// flight.js — the little mail plane and how she answers the controls.
// Arcade flight with honest trade-offs: throttle feeds speed, climbing
// bleeds it, banking turns you and costs lift, and the fuel gauge turns
// every sortie into a decision about how far up the coast to push.

import { terrainHeight, RUNWAY, RINGS } from "./world.js";

export function newFlight() {
  return {
    // On the runway threshold, engine warm, parcels aboard.
    x: RUNWAY.x, y: RUNWAY.height + 3, z: RUNWAY.zMin + 40,
    yaw: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, verticalSpeed: 0,
    fuel: 100, hull: 100,
    ringIndex: 0, score: 0, parcels: 0,
    time: 0, state: "ready", // ready | flying | landed | crashed | finished
    message: "", messageUntil: 0,
    groundRoll: true,
  };
}

export function headingDegrees(flight) {
  const deg = (flight.yaw * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

export function altitudeFeet(flight) {
  return Math.max(0, Math.round(flight.y * 6));
}

export function speedKnots(flight) {
  return Math.round(flight.speed * 2.2);
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function say(flight, text, seconds) {
  flight.message = text;
  flight.messageUntil = flight.time + seconds;
}

// Advance the flight by dt seconds under the pilot's input:
// { pitch, roll, throttleDelta, boost } each in [-1, 1] (boost 0/1).
export function stepFlight(flight, input, dt) {
  if (flight.state === "crashed" || flight.state === "finished") return;
  flight.time += dt;

  // Throttle and fuel: full power is thirsty, boost is a short loan.
  flight.throttle = clamp(flight.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const burn = (flight.throttle * 0.55 + (input.boost ? 0.9 : 0)) * dt;
  flight.fuel = clamp(flight.fuel - burn, 0, 100);
  const power = flight.fuel > 0 ? flight.throttle : 0;

  // Controls answer more crisply with airspeed; on the ground they barely bite.
  const authority = clamp(flight.speed / 46, 0.12, 1);
  flight.roll += (input.roll * 0.95 - flight.roll) * Math.min(1, dt * 3.2 * authority + dt * 0.4);
  flight.pitch = clamp(
    flight.pitch + input.pitch * dt * 0.62 * authority - flight.pitch * dt * 0.25,
    -0.62, 0.58,
  );

  // Energy: engine pushes, drag and climbing take back.
  const thrust = power * 30 + (input.boost && flight.fuel > 0 ? 13 : 0);
  const drag = flight.speed * flight.speed * 0.0021 + Math.abs(flight.roll) * 2.4;
  const gravityAlongPath = Math.sin(flight.pitch) * 17;
  flight.speed = clamp(flight.speed + (thrust - drag - gravityAlongPath) * dt, 0, 118);

  // Banking turns the nose; the turn tightens with roll, loosens with speed.
  const turnRate = Math.sin(flight.roll) * clamp(52 / Math.max(flight.speed, 18), 0.35, 1.15);
  flight.yaw += turnRate * dt * (flight.groundRoll ? 0.25 : 1);

  // Lift: below flying speed the wing gives up and the nose-heavy sink begins.
  const lift = clamp((flight.speed - 26) / 30, 0, 1);
  const sink = (1 - lift) * 13 + Math.abs(flight.roll) * 3.2;
  flight.verticalSpeed = Math.sin(flight.pitch) * flight.speed * lift - sink;

  const forwardX = Math.sin(flight.yaw);
  const forwardZ = Math.cos(flight.yaw);
  flight.x += forwardX * Math.cos(flight.pitch) * flight.speed * dt;
  flight.z += forwardZ * Math.cos(flight.pitch) * flight.speed * dt;
  flight.y += flight.verticalSpeed * dt;

  if (flight.state === "ready" && flight.speed > 4) {
    flight.state = "flying";
    say(flight, "Rolling — parcels for eight villages before dark.", 4);
  }

  // Ground contact: a gentle arrival on the strip is a landing, anything
  // else is a story for the insurance form.
  const ground = terrainHeight(flight.x, flight.z);
  const onRunway =
    Math.abs(flight.x - RUNWAY.x) < RUNWAY.halfWidth + 6 &&
    flight.z > RUNWAY.zMin - 30 && flight.z < RUNWAY.zMax + 30;
  if (flight.y <= ground + 3) {
    flight.y = ground + 3;
    const gentle = flight.verticalSpeed > -9 && Math.abs(flight.roll) < 0.4;
    if (onRunway && gentle) {
      if (!flight.groundRoll && flight.speed < 34 && flight.parcels > 0) {
        flight.state = flight.ringIndex >= RINGS.length ? "finished" : "landed";
        flight.score += 250 + Math.round(flight.fuel) * 2;
        say(flight, "Touchdown. The mail is home before the lamps.", 6);
      }
      flight.groundRoll = true;
      flight.pitch *= 0.8;
      flight.roll *= 0.8;
      if (flight.throttle < 0.15) flight.speed = Math.max(0, flight.speed - 14 * dt);
    } else if (flight.speed > 16 || !gentle) {
      flight.state = "crashed";
      flight.hull = 0;
      say(flight, "Down in the snow. The parcels will keep till spring.", 8);
    } else {
      flight.groundRoll = true;
      flight.speed = Math.max(0, flight.speed - 20 * dt);
    }
  } else if (flight.y > ground + 9) {
    flight.groundRoll = false;
  }

  // Delivery rings: thread the glowing hoop, drop the parcel, gain fuel
  // credit from the village stove-keeper who tops up couriers.
  const ring = RINGS[flight.ringIndex];
  if (ring && flight.state === "flying") {
    const dx = flight.x - ring.x;
    const dy = flight.y - ring.y;
    const dz = flight.z - ring.z;
    if (dx * dx + dy * dy + dz * dz < ring.r * ring.r) {
      flight.parcels += 1;
      flight.ringIndex += 1;
      flight.fuel = clamp(flight.fuel + 9, 0, 100);
      const centreBonus = Math.max(0, 60 - Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz)));
      flight.score += 300 + centreBonus;
      if (flight.ringIndex >= RINGS.length) {
        say(flight, "Last parcel away — bring her home to the lit strip.", 6);
      } else {
        say(flight, `Delivered to ${ring.name}. Next: ${RINGS[flight.ringIndex].name}.`, 4.5);
      }
    }
  }

  if (flight.fuel <= 0 && flight.state === "flying" && flight.speed < 30) {
    say(flight, "Tank dry — glide for the strip or a flat field.", 3);
  }
}

// Where the next ring sits relative to the nose, for the HUD guide arrow.
export function bearingToRing(flight) {
  const ring = RINGS[flight.ringIndex];
  if (!ring) return null;
  const dx = ring.x - flight.x;
  const dz = ring.z - flight.z;
  const dist = Math.hypot(dx, dz, ring.y - flight.y);
  const bearing = Math.atan2(dx, dz);
  let relative = bearing - flight.yaw;
  while (relative > Math.PI) relative -= Math.PI * 2;
  while (relative < -Math.PI) relative += Math.PI * 2;
  return { name: ring.name, distance: dist, relative, climb: ring.y - flight.y };
}
