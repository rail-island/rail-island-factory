// sounds/nodes.ts
var FADE = 0.06;
var SILENT = 1e-4;
var noiseBuffers = /* @__PURE__ */ new WeakMap();
function noise(ctx) {
  let buf = noiseBuffers.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let s = 625341585;
    for (let i = 0; i < data.length; i++) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      data[i] = (s >>> 0) / 4294967295 * 2 - 1;
    }
    noiseBuffers.set(ctx, buf);
  }
  return buf;
}
function noiseSource(ctx, loop2) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  src.loop = loop2;
  return src;
}
function filter(ctx, type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}
function gain(ctx, level = 0) {
  const g = ctx.createGain();
  g.gain.value = level;
  return g;
}
function envelope(param, t, peak, attack, hold, release) {
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(peak, t + attack);
  param.setValueAtTime(peak, t + attack + hold);
  param.linearRampToValueAtTime(0, t + attack + hold + release);
}
function strike(param, t, peak, decay) {
  param.setValueAtTime(SILENT, t);
  param.exponentialRampToValueAtTime(Math.max(SILENT, peak), t + 5e-3);
  param.exponentialRampToValueAtTime(SILENT, t + decay);
}
function voiceOf(out, sources, endsAt) {
  let stopped = false;
  return {
    endsAt,
    stop(at) {
      if (stopped) return;
      stopped = true;
      out.gain.cancelScheduledValues(at);
      out.gain.setValueAtTime(out.gain.value, at);
      out.gain.linearRampToValueAtTime(0, at + FADE);
      for (const s of sources) {
        try {
          s.stop(at + FADE + 0.01);
        } catch {
        }
      }
    }
  };
}
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function resolve(params, values) {
  const out = {};
  for (const p of params) {
    const v = values?.[p.name];
    if (p.kind === "number") {
      const n = typeof v === "number" && Number.isFinite(v) ? v : p.default;
      out[p.name] = Math.min(p.max, Math.max(p.min, n));
    } else {
      out[p.name] = typeof v === "string" && p.values.some((x) => x.value === v) ? v : p.default;
    }
  }
  return out;
}
function num(values, name) {
  return values[name];
}
function choice(values, name) {
  return values[name];
}
function oneShot(def) {
  return {
    id: def.id,
    title: def.title,
    category: def.category,
    description: def.description,
    params: def.params,
    kind: "oneShot",
    play: (ctx, dest, t, values) => def.play(ctx, dest, t, resolve(def.params, values))
  };
}
function loop(def) {
  return {
    id: def.id,
    title: def.title,
    category: def.category,
    description: def.description,
    params: def.params,
    kind: "loop",
    start: (ctx, dest, t, values) => {
      const voice = def.start(ctx, dest, t, resolve(def.params, values));
      return {
        get endsAt() {
          return voice.endsAt;
        },
        stop: (at) => voice.stop(at),
        tick: (now, horizon) => voice.tick(now, horizon),
        set: (next) => voice.set(resolve(def.params, next))
      };
    }
  };
}
var LEVEL = { name: "level", title: "Level", kind: "number", min: 0, max: 1, step: 0.05, default: 1 };
var DRIVE_GLIDE = 0.25;
function driven(out, sources, t, initial, update, events) {
  const base = voiceOf(out, sources, Infinity);
  let v = initial;
  let scheduled = -Infinity;
  let stopped = false;
  update(v, (param, value) => param.setValueAtTime(value, t));
  return {
    endsAt: Infinity,
    stop(at) {
      stopped = true;
      base.stop(at);
    },
    set(values) {
      v = values;
    },
    tick(now, horizon) {
      if (stopped) return;
      update(v, (param, value, tau = DRIVE_GLIDE) => param.setTargetAtTime(value, now, tau));
      const from = Math.max(now, scheduled);
      if (events && from < now + horizon) events(v, from, now + horizon);
      scheduled = Math.max(scheduled, now + horizon);
    }
  };
}
function noiseBand(ctx, dest, t, sources, filters, level = 0) {
  const src = noiseSource(ctx, true);
  let node = src;
  for (const f of filters) node = node.connect(f);
  const g = gain(ctx, level);
  node.connect(g);
  if ("connect" in dest) g.connect(dest);
  else g.connect(dest);
  src.start(t);
  sources.push(src);
  return g;
}
function tone(ctx, dest, t, sources, type, freq, level = 0) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = gain(ctx, level);
  osc.connect(g);
  if ("connect" in dest) g.connect(dest);
  else g.connect(dest);
  osc.start(t);
  sources.push(osc);
  return { osc, g };
}

// sounds/designs/aircraft.ts
var SPIN = { name: "spin", title: "Rotor speed", kind: "number", min: 0, max: 1, step: 0.01, default: 1 };
var LOAD = { name: "load", title: "Collective", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var SIZE = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var BLADES = { name: "blades", title: "Main rotor blades", kind: "number", min: 2, max: 6, step: 1, default: 4 };
var TIP_SPEED = 212;
var ROTOR_DIAMETER = { light: 10.2, heavy: 21.3 };
var TAIL_RATIO = 6.2;
function rotorDiameter(size) {
  return ROTOR_DIAMETER.light + (ROTOR_DIAMETER.heavy - ROTOR_DIAMETER.light) * size;
}
function rotorRev(size) {
  return TIP_SPEED / (Math.PI * rotorDiameter(size));
}
function bladePass(size, blades) {
  return Math.round(blades) * rotorRev(size);
}
function tailPass(size) {
  return rotorRev(size) * TAIL_RATIO * (2 + size);
}
function turbineTone(size) {
  return 2600 - 1100 * size;
}
var MIN_PASS = 1.5;
var SPIN_GLIDE = 0.6;
var GLIDE = 0.25;
var PULSE_ATTACK = 25e-4;
function helicopterMix(spin, load, size) {
  const s = Math.max(0, Math.min(1, spin));
  return {
    thump: Math.pow(s, 1.5) * (0.55 + 0.6 * load) * (0.8 + 0.4 * size),
    slap: Math.pow(s, 2) * (0.25 + 1 * load) * (0.85 + 0.3 * size),
    turbine: s * (0.7 + 0.3 * load) * (1.1 - 0.3 * size),
    tail: Math.pow(s, 2) * (0.8 + 0.3 * load) * (1 - 0.4 * size),
    wash: Math.pow(s, 2) * (0.7 + 0.5 * load) * (0.8 + 0.4 * size)
  };
}
function turbinePitch(spin, load, size) {
  return turbineTone(size) * (0.3 + 0.7 * spin) * (1 + 0.03 * (load - 0.5));
}
function glide(param, value, at, tau = GLIDE) {
  if (tau > 0) param.setTargetAtTime(value, at, tau);
  else param.setValueAtTime(value, at);
}
var helicopter = /* @__PURE__ */ loop({
  id: "helicopter",
  title: "Helicopter",
  category: "aircraft",
  description: "A helicopter's rotor and turbine: the blade slap at the rotor's rate, heavier as it climbs, a turbine whine, the tail rotor's buzz and the wash; silent while the rotor stands.",
  params: [SPIN, LOAD, SIZE, BLADES, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.12);
    out.connect(dest);
    const sources = [];
    const start = (s) => {
      s.start(t);
      sources.push(s);
      return s;
    };
    const thumpPart = gain(ctx);
    const thumpPulse = gain(ctx);
    thumpPulse.connect(thumpPart).connect(out);
    const thumpOsc = start(ctx.createOscillator());
    thumpOsc.type = "sine";
    const thumpOscG = gain(ctx, 0.2);
    thumpOsc.connect(thumpOscG).connect(thumpPulse);
    const thumpNoise = start(noiseSource(ctx, true));
    const thumpLp = filter(ctx, "lowpass", 400, 0.9);
    const thumpNoiseG = gain(ctx, 1.4);
    thumpNoise.connect(thumpLp).connect(thumpNoiseG).connect(thumpPulse);
    const slapPart = gain(ctx);
    const slapPulse = gain(ctx);
    slapPulse.connect(slapPart).connect(out);
    const slapNoise = start(noiseSource(ctx, true));
    const slapBp = filter(ctx, "bandpass", 700, 0.8);
    const slapHp = filter(ctx, "highpass", 180);
    const slapG = gain(ctx, 1.6);
    slapNoise.connect(slapHp).connect(slapBp).connect(slapG).connect(slapPulse);
    const turbinePart = gain(ctx);
    const turbineLp = filter(ctx, "lowpass", 3200, 0.5);
    turbinePart.connect(turbineLp).connect(out);
    const whine = [
      [1, 0.02],
      [1.5, 7e-3],
      [0.25, 0.012]
    ].map(([ratio, level], i) => {
      const osc = start(ctx.createOscillator());
      osc.type = "sine";
      osc.detune.value = (i - 1) * 4;
      const g = gain(ctx, level);
      osc.connect(g).connect(turbinePart);
      return { osc, ratio };
    });
    const roar = start(noiseSource(ctx, true));
    const roarBp = filter(ctx, "bandpass", 1200, 0.8);
    const roarG = gain(ctx, 0.12);
    roar.connect(roarBp).connect(roarG).connect(turbinePart);
    const tailPart = gain(ctx);
    const tail = start(ctx.createOscillator());
    tail.type = "sawtooth";
    const tailHp = filter(ctx, "highpass", 140, 0.7);
    const tailLp = filter(ctx, "lowpass", 380, 0.8);
    const tailG = gain(ctx, 0.3);
    tail.connect(tailHp).connect(tailLp).connect(tailG).connect(tailPart).connect(out);
    const washPart = gain(ctx);
    const wash2 = start(noiseSource(ctx, true));
    const washHp = filter(ctx, "highpass", 90);
    const washLp = filter(ctx, "lowpass", 1800, 0.5);
    const washG = gain(ctx, 0.26);
    wash2.connect(washHp).connect(washLp).connect(washG).connect(washPart).connect(out);
    const base = voiceOf(out, sources, Infinity);
    let v = initial;
    let stopped = false;
    let spinNow = num(initial, "spin");
    let spinAt = t;
    let nextPulse = t;
    let blade = 0;
    let scheduled = -Infinity;
    const random = seeded(17);
    const bladeLevel = Array.from({ length: 6 }, (_, i) => i === 0 ? 1 : 0.78 + 0.14 * random());
    let first = true;
    const update = (at) => {
      const tau = first ? 0 : SPIN_GLIDE;
      const quick = first ? 0 : GLIDE;
      first = false;
      const spin = num(v, "spin");
      const load = num(v, "load");
      const size = num(v, "size");
      const mix2 = helicopterMix(spin, load, size);
      glide(thumpPart.gain, mix2.thump, at, tau);
      glide(slapPart.gain, mix2.slap, at, tau);
      glide(turbinePart.gain, mix2.turbine, at, tau);
      glide(tailPart.gain, mix2.tail, at, tau);
      glide(washPart.gain, mix2.wash, at, tau);
      const f = turbinePitch(spin, load, size);
      for (const { osc, ratio } of whine) glide(osc.frequency, f * ratio, at, tau);
      glide(tail.frequency, Math.max(1, tailPass(size) * spin), at, tau);
      glide(thumpOsc.frequency, 110 - 50 * size, at, quick);
      glide(thumpLp.frequency, 400 - 180 * size, at, quick);
      glide(slapBp.frequency, 820 - 380 * size, at, quick);
      glide(washLp.frequency, 1800 - 700 * size, at, quick);
      glide(roarBp.frequency, 1300 - 500 * size, at, quick);
    };
    update(t);
    const pulses = (from, to) => {
      const target = num(v, "spin");
      const load = num(v, "load");
      const size = num(v, "size");
      const blades = Math.round(num(v, "blades"));
      const full = bladePass(size, blades);
      if (nextPulse < from) nextPulse = from;
      while (nextPulse < to) {
        spinNow = target + (spinNow - target) * Math.exp(-(nextPulse - spinAt) / SPIN_GLIDE);
        spinAt = nextPulse;
        const rate = full * spinNow;
        if (rate < MIN_PASS) {
          nextPulse += 0.05;
          continue;
        }
        const period = 1 / rate;
        const k = blade % blades;
        blade = k + 1;
        const peak = bladeLevel[k];
        const sharp = 0.7 + 0.6 * load;
        thumpPulse.gain.setTargetAtTime(peak, nextPulse, PULSE_ATTACK);
        thumpPulse.gain.setTargetAtTime(0.08, nextPulse + 0.012, period * 0.3);
        slapPulse.gain.setTargetAtTime(peak * sharp, nextPulse + 2e-3, PULSE_ATTACK);
        slapPulse.gain.setTargetAtTime(0.04, nextPulse + 0.01, period * 0.18);
        nextPulse += period;
      }
    };
    const voice = {
      endsAt: Infinity,
      stop(at) {
        stopped = true;
        base.stop(at);
      },
      set(values) {
        v = values;
      },
      tick(now, horizon) {
        if (stopped) return;
        update(now);
        const from = Math.max(now, scheduled);
        if (from < now + horizon) pulses(from, now + horizon);
        scheduled = Math.max(scheduled, now + horizon);
      }
    };
    return voice;
  }
});

// sounds/designs/aeroplanes.ts
var SPIN2 = { name: "spin", title: "Engine speed", kind: "number", min: 0, max: 1, step: 0.01, default: 0.8 };
var LOAD2 = { name: "load", title: "Thrust", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 };
var REVERSE = { name: "reverse", title: "Reverse thrust", kind: "number", min: 0, max: 1, step: 0.05, default: 0 };
var SIZE2 = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var CYLINDERS = { name: "cylinders", title: "Cylinders", kind: "number", min: 4, max: 12, step: 1, default: 4 };
var SPOOL_GLIDE = 0.9;
var FANS = {
  airliner: { rev: [86, 48], blades: 24, roarHz: [900, 480], whine: 0.1, buzz: 0.1, roar: 1, crackle: 0.1, trim: 0.2 },
  small: { rev: [270, 200], blades: 16, roarHz: [1500, 1e3], whine: 0.09, buzz: 0.03, roar: 0.8, crackle: 0.06, trim: 0.15 },
  supersonic: { rev: [108, 108], blades: 17, roarHz: [520, 420], whine: 0.025, buzz: 0.05, roar: 1.5, crackle: 0.35, trim: 0.2 }
};
var mix = (r, size) => r[0] + (r[1] - r[0]) * size;
function fanTone(p, size, spin) {
  return mix(p.rev, size) * p.blades * spin;
}
function jetMix(spin, load, reverse) {
  const s = Math.max(0, Math.min(1, spin));
  return {
    whine: Math.pow(s, 0.6) * (1 - 0.45 * load),
    // the blade tips go supersonic only near full speed
    buzz: Math.min(1, Math.max(0, (s - 0.82) / 0.18)) * load,
    roar: Math.pow(s, 2.2) * (0.3 + 0.9 * load) + 0.7 * reverse * s,
    hiss: Math.pow(s, 0.8) * 0.5 + 0.5 * reverse * s
  };
}
function jet(id, title, description, p) {
  return loop({
    id,
    title,
    category: "aircraft",
    description,
    params: [SPIN2, LOAD2, REVERSE, SIZE2, LEVEL],
    start(ctx, dest, t, initial) {
      const out = gain(ctx, num(initial, "level") * p.trim);
      out.connect(dest);
      const sources = [];
      const ragged = gain(ctx, 1);
      ragged.connect(out);
      const roarLp = filter(ctx, "lowpass", 800, 0.5);
      const roarHp = filter(ctx, "highpass", 45);
      const roar = noiseBand(ctx, ragged, t, sources, [roarHp, roarLp]);
      noiseBand(ctx, ragged.gain, t, sources, [filter(ctx, "lowpass", 14, 0.5)], p.crackle * 9);
      const hissBp = filter(ctx, "bandpass", 2600, 0.5);
      const hiss = noiseBand(ctx, out, t, sources, [hissBp]);
      const whine = gain(ctx);
      const soft = filter(ctx, "lowpass", 5200, 0.5);
      whine.connect(soft).connect(out);
      const fans = [
        [1, 1],
        [1.013, 0.7],
        [2, 0.25]
      ].map(([ratio, level]) => ({ ratio, osc: tone(ctx, whine, t, sources, "sine", 100, level).osc }));
      const buzz = gain(ctx);
      const buzzBp = filter(ctx, "bandpass", 700, 0.6);
      buzz.connect(buzzBp).connect(out);
      const shaft = tone(ctx, buzz, t, sources, "sawtooth", 50, 1).osc;
      return driven(out, sources, t, initial, (v, turn) => {
        const spin = num(v, "spin");
        const size = num(v, "size");
        const reverse = num(v, "reverse");
        const m = jetMix(spin, num(v, "load"), reverse);
        const f = Math.max(1, fanTone(p, size, spin));
        for (const { osc, ratio } of fans) turn(osc.frequency, f * ratio, SPOOL_GLIDE);
        turn(shaft.frequency, Math.max(1, mix(p.rev, size) * spin), SPOOL_GLIDE);
        turn(whine.gain, m.whine * p.whine, SPOOL_GLIDE);
        turn(buzz.gain, m.buzz * p.buzz, SPOOL_GLIDE);
        turn(roar.gain, m.roar * p.roar, SPOOL_GLIDE);
        turn(hiss.gain, m.hiss * 0.12, SPOOL_GLIDE);
        turn(roarLp.frequency, mix(p.roarHz, size) * (0.55 + 0.45 * spin) * (1 + 0.5 * reverse), SPOOL_GLIDE);
      });
    }
  });
}
var jetEngineAirliner = /* @__PURE__ */ jet(
  "jet-engine-airliner",
  "Airliner jet",
  "An airliner's turbofans: the fan whining as it taxis, a deep roar with a buzz-saw edge at take-off, a soft rush in cruise and the reversers' roar after landing.",
  FANS.airliner
);
var jetEngineSmall = /* @__PURE__ */ jet(
  "jet-engine-small",
  "Light jet",
  "A business jet's small turbofans: a high whine on the ground and a light, hissing roar at take-off.",
  FANS.small
);
var jetEngineSupersonic = /* @__PURE__ */ jet(
  "jet-engine-supersonic",
  "Supersonic jet",
  "Concorde's four turbojets: a low, ragged roar that rasps with full thrust, with hardly any whine.",
  FANS.supersonic
);
var PROP_REV = [45, 23.3];
var PROP_BLADES = 2;
function propPass(size, spin) {
  return mix(PROP_REV, size) * PROP_BLADES * spin;
}
function propFiring(size, spin, cylinders) {
  return mix(PROP_REV, size) * spin * Math.round(cylinders) / 2;
}
var propellerEngine = /* @__PURE__ */ loop({
  id: "propeller-engine",
  title: "Propeller aeroplane",
  category: "aircraft",
  description: "A piston engine and its propeller: the blades' drone, the cylinders' burble under it and the wash, deeper the bigger the engine.",
  params: [SPIN2, LOAD2, SIZE2, CYLINDERS, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.07);
    out.connect(dest);
    const sources = [];
    const droneLp = filter(ctx, "lowpass", 900, 0.6);
    const drone = gain(ctx);
    drone.connect(droneLp).connect(out);
    const blade = tone(ctx, drone, t, sources, "sawtooth", 90, 0.7).osc;
    const twin = tone(ctx, drone, t, sources, "sawtooth", 90, 0.35).osc;
    const burbleLp = filter(ctx, "lowpass", 420, 1);
    const burble = gain(ctx);
    burble.connect(burbleLp).connect(out);
    const fire = tone(ctx, burble, t, sources, "square", 90, 0.5).osc;
    const half = tone(ctx, burble, t, sources, "sawtooth", 45, 0.35).osc;
    const washLp = filter(ctx, "lowpass", 1400, 0.5);
    const wash2 = noiseBand(ctx, out, t, sources, [filter(ctx, "highpass", 120), washLp]);
    return driven(out, sources, t, initial, (v, turn) => {
      const spin = num(v, "spin");
      const size = num(v, "size");
      const load = num(v, "load");
      const pass = Math.max(1, propPass(size, spin));
      const firing = Math.max(1, propFiring(size, spin, num(v, "cylinders")));
      turn(blade.frequency, pass, 0.5);
      turn(twin.frequency, pass * 1.006, 0.5);
      turn(fire.frequency, firing, 0.5);
      turn(half.frequency, firing / 2, 0.5);
      turn(drone.gain, Math.pow(spin, 1.6) * (0.45 + 0.55 * load), 0.5);
      turn(burble.gain, Math.pow(spin, 0.7) * (0.35 + 0.4 * load), 0.5);
      turn(wash2.gain, Math.pow(spin, 2) * 0.5, 0.5);
      turn(droneLp.frequency, 450 + 700 * load * spin, 0.5);
    });
  }
});

// sounds/designs/animals.ts
var FOOT_PROFILES = {
  // A shod horse on hard ground, measured: knock 540-770 Hz, click above 2.5 kHz, -20 dB in 90 ms.
  hoof: { click: 0.8, clickHz: 3200, knock: 1, knockHz: 650, knockQ: 4, thud: 0.2, thudHz: 140, decay: 0.27, claws: 0, jingle: 0.1, creak: 0.04 },
  // Cloven feet, measured on an ox cart: darker, mostly under 400 Hz, a double knock.
  cloven: { click: 0.4, clickHz: 2200, knock: 1, knockHz: 480, knockQ: 2.5, thud: 0.45, thudHz: 115, decay: 0.3, claws: 0.022, jingle: 0.09, creak: 0.05 },
  // Padded feet, modelled: a soft thud and a shuffle, almost no click.
  padded: { click: 0.1, clickHz: 900, knock: 0.8, knockHz: 300, knockQ: 0.8, thud: 1, thudHz: 85, decay: 0.42, claws: 0, jingle: 0, creak: 0.035 }
};
function footPitch(size) {
  return Math.pow(2, -(size - 0.5) * 1.6);
}
function footDecay(foot, size) {
  return FOOT_PROFILES[foot].decay * (0.7 + 0.8 * size);
}
function gaitOffsets(rate) {
  const walk = [0, 0.26, 0.5, 0.76];
  const trot = [0, 0.07, 0.5, 0.57];
  const k = Math.max(0, Math.min(1, (rate - 3.5) / 2.5));
  return walk.map((w, i) => w + (trot[i] - w) * k);
}
function teamAnimals(count) {
  const out = [];
  for (let k = 0; k < count; k++) {
    const r = seeded(1752133478 + k * 7919);
    out.push({
      phase: k === 0 ? 0 : 0.12 + 0.76 * r(),
      pitch: k === 0 ? 1 : 0.93 + 0.14 * r(),
      level: k === 0 ? 1 : 0.8 + 0.2 * r(),
      rnd: seeded(121062999 + k * 104729)
    });
  }
  return out;
}
var THUD_ATTACK = 12e-4;
var STRIKE_ATTACK = 6e-4;
var TEAM_SCATTER = 0.06;
var MAX_COUNT = 6;
var HOOF_TRIM = 0.14;
var RATE = { name: "rate", title: "Footfalls per second", kind: "number", min: 0, max: 16, step: 0.1, default: 3, unit: "/s" };
var FOOT = {
  name: "foot",
  title: "Foot",
  kind: "choice",
  values: [
    { value: "hoof", title: "Hooves (horse, donkey, mule)" },
    { value: "cloven", title: "Cloven hooves (cow, ox)" },
    { value: "padded", title: "Padded feet (camel, elephant)" }
  ],
  default: "hoof"
};
var SIZE3 = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var STRIDE = { name: "stride", title: "Stride", kind: "number", min: 0.5, max: 3, step: 0.05, default: 1.4, unit: "m" };
var COUNT = { name: "count", title: "Team", kind: "number", min: 1, max: MAX_COUNT, step: 1, default: 1 };
function teamShare(count) {
  return Math.pow(Math.max(1, count), -0.7);
}
var hoofBeat = /* @__PURE__ */ loop({
  id: "hoof-beat",
  title: "Hoof beat",
  category: "animals",
  description: "A draft team's footfalls: hooves, cloven hooves or padded feet at the rate its speed gives, one to six animals out of step, with the harness jingling; silent while it stands.",
  params: [RATE, FOOT, SIZE3, STRIDE, COUNT, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * HOOF_TRIM);
    out.connect(dest);
    const sources = [];
    const noise2 = noiseSource(ctx, true);
    noise2.start(t);
    sources.push(noise2);
    const lanes = [];
    const animals = teamAnimals(MAX_COUNT);
    const addLane = (at) => {
      const animal = animals[lanes.length];
      const clickBp = filter(ctx, "bandpass", 3e3, 1.2);
      const click = gain(ctx);
      noise2.connect(clickBp).connect(click).connect(out);
      const knockBp = filter(ctx, "bandpass", 650, 4);
      const knock2 = gain(ctx);
      noise2.connect(knockBp).connect(knock2).connect(out);
      const thudOsc = ctx.createOscillator();
      thudOsc.type = "sine";
      const thud2 = gain(ctx);
      thudOsc.connect(thud2).connect(out);
      thudOsc.start(at);
      sources.push(thudOsc);
      lanes.push({ animal, clickBp, click, knockBp, knock: knock2, thudOsc, thud: thud2, next: at, grid: at, foot: 0 });
    };
    const jingle = gain(ctx);
    for (const [hz, level] of [[3100, 1], [5300, 0.6]]) {
      const bp = filter(ctx, "bandpass", hz, 18);
      const g = gain(ctx, level * 6);
      noise2.connect(bp).connect(g).connect(jingle);
    }
    jingle.connect(out);
    const creakOsc = ctx.createOscillator();
    creakOsc.type = "sawtooth";
    creakOsc.frequency.value = 38;
    const creakBp = filter(ctx, "bandpass", 1100, 2.5);
    const creak = gain(ctx);
    creakOsc.connect(creakBp).connect(creak).connect(out);
    creakOsc.start(t);
    sources.push(creakOsc);
    const harness = seeded(1785294439);
    let v = initial;
    let moving = false;
    for (let i = 0; i < Math.round(num(v, "count")); i++) addLane(t);
    const base = voiceOf(out, sources, Infinity);
    let stopped = false;
    const footfall = (lane, at, accent) => {
      const foot = choice(v, "foot");
      const p = FOOT_PROFILES[foot];
      const size = num(v, "size");
      const pitch = footPitch(size) * lane.animal.pitch;
      const decay = footDecay(foot, size);
      const share = teamShare(lanes.length) * lane.animal.level * accent;
      const weight = 0.6 + 0.8 * size;
      lane.clickBp.frequency.setValueAtTime(p.clickHz * Math.sqrt(pitch), at);
      lane.knockBp.frequency.setValueAtTime(p.knockHz * pitch, at);
      lane.knockBp.Q.setValueAtTime(p.knockQ, at);
      const strikes = p.claws > 0 ? [0, p.claws * (0.7 + 0.6 * size)] : [0];
      strikes.forEach((d, i) => {
        const s = at + d;
        const l = share * (i === 0 ? 1 : 0.65);
        lane.click.gain.setTargetAtTime(p.click * l * 2.2, s, STRIKE_ATTACK);
        lane.click.gain.setTargetAtTime(0, s + 2e-3, 0.012);
        lane.knock.gain.setTargetAtTime(p.knock * l * 5, s, STRIKE_ATTACK);
        lane.knock.gain.setTargetAtTime(0, s + 3e-3, decay / 6.9);
      });
      lane.thudOsc.frequency.setValueAtTime(p.thudHz * pitch * 1.5, at);
      lane.thudOsc.frequency.setTargetAtTime(p.thudHz * pitch, at + 1e-3, 0.012);
      lane.thud.gain.setTargetAtTime(p.thud * share * weight * 0.8, at, THUD_ATTACK);
      lane.thud.gain.setTargetAtTime(0, at + 6e-3, decay * 0.8 / 6.9);
      if (p.jingle > 0 && harness() < 0.35) {
        const n = 2 + Math.floor(harness() * 3);
        for (let i = 0; i < n; i++) {
          const s = at + 0.01 + i * (0.018 + 0.02 * harness());
          jingle.gain.setTargetAtTime(p.jingle * share * (1 - i * 0.2), s, 1e-3);
          jingle.gain.setTargetAtTime(0, s + 3e-3, 0.03);
        }
      }
    };
    return {
      endsAt: Infinity,
      stop(at) {
        stopped = true;
        base.stop(at);
      },
      set(values) {
        v = values;
      },
      tick(now, horizon) {
        if (stopped) return;
        const rate = num(v, "rate");
        const count = Math.round(num(v, "count"));
        if (rate <= 0) {
          moving = false;
          return;
        }
        while (lanes.length < count) addLane(now);
        const team = lanes.slice(0, count);
        const cycle = 4 / rate;
        if (!moving) {
          moving = true;
          for (const lane of team) {
            lane.grid = now + lane.animal.phase * cycle;
            lane.next = lane.grid;
            lane.foot = 0;
          }
        }
        for (const lane of team) {
          if (lane.grid < now) lane.grid = now;
          if (lane.next < now) lane.next = now;
        }
        const offsets = gaitOffsets(rate);
        const p = FOOT_PROFILES[choice(v, "foot")];
        for (; ; ) {
          let lane;
          for (const l of team) if (l.next < now + horizon && (!lane || l.next < lane.next)) lane = l;
          if (!lane) break;
          const at = lane.next;
          footfall(lane, at, lane.foot % 2 === 0 ? 1 : 0.8);
          if (lane === team[0] && lane.foot === 0 && p.creak > 0) {
            creak.gain.setTargetAtTime(p.creak * 0.6, at + 0.05, 0.06);
            creak.gain.setTargetAtTime(0, at + 0.2, 0.06);
          }
          const from = offsets[lane.foot];
          lane.foot = (lane.foot + 1) % 4;
          const to = lane.foot === 0 ? 1 : offsets[lane.foot];
          const gap = (to - from) * cycle;
          const scatter = team.length > 1 ? (lane.animal.rnd() * 2 - 1) * TEAM_SCATTER : 0;
          lane.grid += gap;
          lane.next = Math.max(at + 5e-3, lane.grid + gap * scatter);
        }
      }
    };
  }
});
function bray(cycles, hee, haw) {
  const heePitch = [];
  const heeAmp = [[0, 0]];
  const hawPitch = [];
  const hawAmp = [[0, 0]];
  for (const [s, h, w] of cycles) {
    heePitch.push([s, hee * 0.9], [s + h, hee * 1.08]);
    heeAmp.push([s, 0], [s + 0.04, 0.55], [s + h - 0.03, 0.5], [s + h, 0]);
    const e = s + h;
    hawPitch.push([e, haw * 1.12], [e + w * 0.3, haw], [e + w, haw * 0.85]);
    hawAmp.push([e, 0], [e + 0.03, 1], [e + w * 0.7, 0.85], [e + w, 0]);
  }
  return [
    { wave: "sawtooth", pitch: heePitch, amp: heeAmp, formants: [[1300, 5, 1], [2700, 6, 0.6]], lowpass: [[0, 4500]], vibrato: [9, 30] },
    { wave: "sawtooth", pitch: hawPitch, amp: hawAmp, formants: [[650, 3, 1], [1150, 4, 0.8], [2500, 5, 0.4]], lowpass: [[0, 3800]], flutter: [28, 0.35] }
  ];
}
var CALLS = {
  horse: {
    seconds: 1.5,
    trim: 0.6,
    parts: [
      {
        wave: "triangle",
        pitch: [[0, 1470], [0.2, 1580], [0.5, 1500], [1, 1250], [1.4, 1150]],
        amp: [[0, 0], [0.05, 0.9], [0.5, 0.8], [1.2, 0.55], [1.45, 0]],
        formants: [],
        lowpass: [[0, 5e3]],
        vibrato: [7, 40],
        flutter: [12, 0.45]
      },
      {
        wave: "sawtooth",
        pitch: [[0.45, 500], [0.9, 420], [1.4, 360]],
        amp: [[0.4, 0], [0.5, 0.45], [1.2, 0.4], [1.45, 0]],
        formants: [[700, 3, 1], [1250, 4, 0.6]],
        lowpass: [[0, 3e3]],
        flutter: [14, 0.5]
      }
    ],
    breath: { hz: 1800, q: 0.8, amp: [[0, 0], [0.05, 0.08], [1.3, 0.06], [1.5, 0]] }
  },
  donkey: {
    seconds: 3,
    trim: 1.15,
    parts: bray(
      [
        [0, 0.28, 0.42],
        [0.72, 0.3, 0.45],
        [1.49, 0.3, 0.48],
        [2.29, 0.24, 0.42]
      ],
      820,
      190
    ),
    breath: { hz: 2200, q: 0.9, amp: [[0, 0], [0.05, 0.25], [2.8, 0.2], [3, 0]] }
  },
  mule: {
    seconds: 2.1,
    trim: 1.05,
    parts: [
      {
        wave: "triangle",
        pitch: [[0, 1150], [0.15, 1250], [0.5, 1e3]],
        amp: [[0, 0], [0.05, 0.8], [0.45, 0.6], [0.55, 0]],
        formants: [],
        lowpass: [[0, 5e3]],
        vibrato: [8, 40],
        flutter: [12, 0.4]
      },
      ...bray(
        [
          [0.55, 0.25, 0.42],
          [1.25, 0.25, 0.5]
        ],
        900,
        250
      )
    ],
    breath: { hz: 2e3, q: 0.9, amp: [[0, 0], [0.05, 0.12], [1.9, 0.12], [2.1, 0]] }
  },
  cow: {
    seconds: 2.5,
    trim: 0.8,
    parts: [
      {
        wave: "sawtooth",
        pitch: [[0, 185], [0.5, 215], [1.9, 218], [2.35, 190]],
        amp: [[0, 0], [0.12, 0.7], [1.1, 0.8], [1.3, 1], [2.1, 0.9], [2.4, 0]],
        formants: [[420, 2, 0.8], [850, 3.5, 1], [2300, 4, 0.15]],
        // closed ("mmm"), then open ("ooo"), then closing
        lowpass: [[0, 320], [1.1, 420], [1.35, 1500], [2.05, 1400], [2.4, 450]],
        vibrato: [5, 12]
      }
    ],
    breath: { hz: 500, q: 0.7, amp: [[0, 0], [0.1, 0.03], [2.3, 0.03], [2.5, 0]] }
  },
  camel: {
    seconds: 2.2,
    trim: 1,
    parts: [
      {
        wave: "sawtooth",
        pitch: [[0, 125], [0.5, 135], [1.2, 120], [1.5, 200], [2, 260]],
        amp: [[0, 0], [0.06, 0.9], [1.2, 0.8], [1.5, 0.6], [1.9, 0.55], [2.15, 0]],
        formants: [[260, 3, 1], [520, 3, 0.5], [1100, 4, 0.15]],
        lowpass: [[0, 900]],
        flutter: [22, 0.6]
      },
      {
        // the subharmonic gurgle, an octave under
        wave: "sawtooth",
        pitch: [[0, 63], [0.5, 68], [1.2, 60]],
        amp: [[0, 0], [0.08, 0.6], [1.2, 0.5], [1.4, 0]],
        formants: [],
        lowpass: [[0, 400]],
        flutter: [17, 0.8]
      }
    ],
    breath: { hz: 350, q: 0.8, amp: [[0, 0], [0.1, 0.12], [2, 0.1], [2.2, 0]] }
  },
  elephant: {
    seconds: 1.9,
    trim: 0.6,
    parts: [
      {
        wave: "sawtooth",
        pitch: [[0, 560], [0.12, 640], [0.75, 735], [1.4, 560], [1.8, 500]],
        amp: [[0, 0], [0.04, 1], [0.9, 0.9], [1.5, 0.6], [1.85, 0]],
        formants: [[2200, 3, 0.8], [3100, 4, 1], [3700, 5, 0.6]],
        lowpass: [[0, 7e3]],
        vibrato: [11, 35]
      },
      {
        // a twin a little off: the trumpet's rasp
        wave: "square",
        pitch: [[0, 568], [0.12, 650], [0.75, 746], [1.4, 568], [1.8, 507]],
        amp: [[0, 0], [0.04, 0.5], [0.9, 0.45], [1.5, 0.3], [1.85, 0]],
        formants: [[1100, 2, 0.5], [2900, 3, 1]],
        lowpass: [[0, 6e3]]
      }
    ],
    breath: { hz: 3e3, q: 1.2, amp: [[0, 0], [0.04, 0.35], [1.4, 0.25], [1.9, 0]] }
  }
};
function follow(param, curve, t, scale) {
  const [first, ...rest] = curve;
  param.setValueAtTime(first[1] * scale, t + first[0]);
  for (const [s, value] of rest) param.linearRampToValueAtTime(value * scale, t + s);
}
var CALL_TRIM = 0.35;
var animalCall = /* @__PURE__ */ oneShot({
  id: "animal-call",
  title: "Animal call",
  category: "animals",
  description: "A draft animal's call, sounded by the player's horn: a horse's whinny, a donkey's bray, a mule between the two, a cow's moo, a camel's groan or an elephant's trumpet.",
  params: [
    {
      name: "species",
      title: "Species",
      kind: "choice",
      values: [
        { value: "horse", title: "Horse (whinny)" },
        { value: "donkey", title: "Donkey (bray)" },
        { value: "mule", title: "Mule" },
        { value: "cow", title: "Cow (moo)" },
        { value: "camel", title: "Camel (groan)" },
        { value: "elephant", title: "Elephant (trumpet)" }
      ],
      default: "horse"
    },
    { name: "pitch", title: "Pitch", kind: "number", min: 0.7, max: 1.4, step: 0.01, default: 1 },
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const shape = CALLS[choice(v, "species")];
    const pitch = num(v, "pitch");
    const tract = Math.sqrt(pitch);
    const out = gain(ctx, num(v, "level") * CALL_TRIM * shape.trim);
    out.connect(dest);
    const end = t + shape.seconds + 0.1;
    const sources = [];
    const run = (s) => {
      s.start(t);
      s.stop(end);
      sources.push(s);
      return s;
    };
    for (const part of shape.parts) {
      if (part.amp.length < 2 || part.pitch.length === 0) continue;
      const osc = run(ctx.createOscillator());
      osc.type = part.wave;
      follow(osc.frequency, part.pitch, t, pitch);
      if (part.vibrato) {
        const lfo = run(ctx.createOscillator());
        lfo.frequency.value = part.vibrato[0];
        const depth = gain(ctx, part.vibrato[1]);
        lfo.connect(depth).connect(osc.detune);
      }
      const env = gain(ctx);
      follow(env.gain, part.amp, t, 1);
      let last = env;
      if (part.flutter) {
        const [rate, depth] = part.flutter;
        const fl = gain(ctx, 1 - depth / 2);
        const lfo = run(ctx.createOscillator());
        lfo.frequency.value = rate;
        const d = gain(ctx, depth / 2);
        lfo.connect(d).connect(fl.gain);
        env.connect(fl);
        last = fl;
      }
      const lp = filter(ctx, "lowpass", part.lowpass[0][1] * tract, 0.7);
      follow(lp.frequency, part.lowpass, t, tract);
      osc.connect(env);
      last.connect(lp);
      if (part.formants.length === 0) lp.connect(out);
      else {
        for (const [hz, q, level] of part.formants) {
          const bp2 = filter(ctx, "bandpass", hz * tract, q);
          const g = gain(ctx, level * 1.6);
          lp.connect(bp2).connect(g).connect(out);
        }
      }
    }
    const breath = run(noiseSource(ctx, true));
    const bp = filter(ctx, "bandpass", shape.breath.hz * tract, shape.breath.q);
    const be = gain(ctx);
    follow(be.gain, shape.breath.amp, t, 1);
    breath.connect(bp).connect(be).connect(out);
    return voiceOf(out, sources, end);
  }
});

// sounds/designs/bells.ts
var CHURCH_PARTIALS = [
  { ratio: 0.5, level: 0.5, ring: 9 },
  { ratio: 1, level: 0.7, ring: 6 },
  { ratio: 1.2, level: 0.55, ring: 5 },
  { ratio: 1.5, level: 0.25, ring: 3.5 },
  { ratio: 2, level: 1, ring: 3.2 },
  { ratio: 2.5, level: 0.35, ring: 2 },
  { ratio: 2.67, level: 0.2, ring: 1.8 },
  { ratio: 3.01, level: 0.25, ring: 1.4 },
  { ratio: 4.02, level: 0.12, ring: 0.9 }
];
var GREAT_BELL_PARTIALS = [
  { ratio: 0.5, level: 0.6, ring: 14 },
  { ratio: 1, level: 0.7, ring: 9 },
  { ratio: 1.012, level: 0.4, ring: 8 },
  { ratio: 1.19, level: 0.55, ring: 7 },
  { ratio: 1.5, level: 0.2, ring: 5 },
  { ratio: 2, level: 1, ring: 4.5 },
  { ratio: 2.008, level: 0.45, ring: 4.2 },
  { ratio: 2.52, level: 0.3, ring: 2.6 },
  { ratio: 3.03, level: 0.22, ring: 1.8 },
  { ratio: 4.1, level: 0.1, ring: 1.1 }
];
var BOURDON_PARTIALS = [
  { ratio: 0.5, level: 0.75, ring: 22 },
  { ratio: 1, level: 0.8, ring: 15 },
  { ratio: 1.003, level: 0.3, ring: 14 },
  { ratio: 1.2, level: 0.5, ring: 11 },
  { ratio: 1.5, level: 0.22, ring: 8 },
  { ratio: 2, level: 1, ring: 7 },
  { ratio: 2.51, level: 0.3, ring: 4 },
  { ratio: 2.68, level: 0.18, ring: 3.5 },
  { ratio: 3.02, level: 0.2, ring: 2.5 },
  { ratio: 4.05, level: 0.08, ring: 1.4 }
];
function bellTail(partials, ring) {
  return Math.max(...partials.map((p) => p.ring)) * ring;
}
function strikeBell(ctx, out, at, pitch, partials, ring, loud) {
  const sources = [];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = pitch * p.ratio;
    const g = gain(ctx);
    osc.connect(g).connect(out);
    const decay = p.ring * ring;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(p.level * loud, at + 4e-3);
    g.gain.setTargetAtTime(0, at + 4e-3, decay / 6.9);
    osc.start(at);
    osc.stop(at + decay + 0.1);
    sources.push(osc);
  }
  const clang = noiseSource(ctx, false);
  const band = filter(ctx, "bandpass", Math.min(8e3, pitch * 3), 1.5);
  const cg = gain(ctx);
  clang.connect(band).connect(cg).connect(out);
  cg.gain.setValueAtTime(0, at);
  cg.gain.linearRampToValueAtTime(0.5 * loud, at + 2e-3);
  cg.gain.setTargetAtTime(0, at + 2e-3, 0.02);
  clang.start(at);
  clang.stop(at + 0.2);
  sources.push(clang);
  return sources;
}
var STRIKES = { name: "strikes", title: "Strikes", kind: "number", min: 1, max: 12, step: 1, default: 3 };
var RING = { name: "ring", title: "Ring", kind: "number", min: 0.3, max: 1.5, step: 0.05, default: 1 };
function toll(ctx, dest, t, level, pitch, partials, strikes, interval, ring, first = 0) {
  const out = gain(ctx, level);
  out.connect(dest);
  const sources = [];
  for (let i = 0; i < strikes; i++) sources.push(...strikeBell(ctx, out, t + first + i * interval, pitch, partials, ring, 0.1));
  return { out, sources, end: t + first + (strikes - 1) * interval + bellTail(partials, ring) };
}
var churchBell = /* @__PURE__ */ oneShot({
  id: "church-bell",
  title: "Church bell",
  category: "bells",
  description: "A village church's bell tolling: a bright, well-tuned bell struck a few times, ringing on between the strikes.",
  params: [
    { name: "pitch", title: "Strike note", kind: "number", min: 200, max: 900, step: 5, default: 440, unit: "Hz" },
    STRIKES,
    { name: "interval", title: "Strike every", kind: "number", min: 0.8, max: 6, step: 0.1, default: 2.2, unit: "s" },
    RING,
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const { out, sources, end } = toll(ctx, dest, t, num(v, "level"), num(v, "pitch"), CHURCH_PARTIALS, num(v, "strikes"), num(v, "interval"), num(v, "ring"));
    return voiceOf(out, sources, end);
  }
});
var QUARTER_BELLS = { gs: 415.3, fs: 369.99, e: 329.63, b: 246.94 };
var WESTMINSTER_CHANGES = [
  ["gs", "fs", "e", "b"],
  ["e", "gs", "fs", "b"],
  ["e", "fs", "gs", "e"],
  ["gs", "e", "fs", "b"],
  ["b", "fs", "gs", "e"]
];
var QUARTER_NOTE = 0.7;
var CHANGE = 4 * QUARTER_NOTE + 0.9;
function hourChime() {
  const notes = [];
  WESTMINSTER_CHANGES.slice(1).forEach((change, c) => {
    change.forEach((bell, i) => notes.push([c * CHANGE + i * QUARTER_NOTE, bell]));
  });
  return { notes, length: 4 * CHANGE };
}
var bigBen = /* @__PURE__ */ oneShot({
  id: "big-ben",
  title: "Big Ben",
  category: "bells",
  description: "The Great Bell of the Westminster clock tower striking the hour in E, deep and a little harsh, optionally after the Westminster Quarters on the four quarter bells.",
  params: [
    { name: "pitch", title: "Strike note", kind: "number", min: 100, max: 260, step: 1, default: 165, unit: "Hz" },
    { ...STRIKES, title: "Hour" },
    {
      name: "chime",
      title: "Quarters first",
      kind: "choice",
      values: [
        { value: "quarters", title: "Westminster Quarters, then the hour" },
        { value: "hour", title: "The hour only" }
      ],
      default: "quarters"
    },
    RING,
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const ring = num(v, "ring");
    const scale = num(v, "pitch") / 164.81;
    let first = 0;
    const chimes = [];
    const out0 = gain(ctx, num(v, "level"));
    out0.connect(dest);
    if (choice(v, "chime") === "quarters") {
      const { notes, length } = hourChime();
      for (const [at, bell] of notes) chimes.push(...strikeBell(ctx, out0, t + at, QUARTER_BELLS[bell] * scale, CHURCH_PARTIALS, ring * 0.8, 0.06));
      first = length + 2;
    }
    const hour = toll(ctx, dest, t, num(v, "level"), num(v, "pitch"), GREAT_BELL_PARTIALS, num(v, "strikes"), 4.5, ring, first);
    const hourVoice = voiceOf(hour.out, [...hour.sources], hour.end);
    const quarters = voiceOf(out0, chimes, hour.end);
    return {
      endsAt: hour.end,
      stop(at) {
        hourVoice.stop(at);
        quarters.stop(at);
      }
    };
  }
});
var notreDameBell = /* @__PURE__ */ oneShot({
  id: "notre-dame-bell",
  title: "Notre-Dame bourdon",
  category: "bells",
  description: "Emmanuel, the great bourdon of Notre-Dame de Paris: a very deep F-sharp, swung slowly, its hum ringing on long after each stroke.",
  params: [
    { name: "pitch", title: "Strike note", kind: "number", min: 60, max: 160, step: 0.5, default: 92.5, unit: "Hz" },
    { ...STRIKES, default: 4 },
    { name: "interval", title: "Strike every", kind: "number", min: 1.5, max: 8, step: 0.1, default: 3.4, unit: "s" },
    RING,
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const { out, sources, end } = toll(ctx, dest, t, num(v, "level"), num(v, "pitch"), BOURDON_PARTIALS, num(v, "strikes"), num(v, "interval"), num(v, "ring"));
    return voiceOf(out, sources, end);
  }
});

// sounds/designs/cablecars.ts
var SPEED = { name: "speed", title: "Speed", kind: "number", min: 0, max: 1, step: 0.01, default: 1 };
var cableCarCabin = /* @__PURE__ */ loop({
  id: "cable-car-cabin",
  title: "Cable car cabin",
  category: "cablecars",
  description: "A cabin gliding on its rope: the rollers' soft whirr, the rope's hum, the wind round the cabin and its hanger creaking now and then.",
  params: [SPEED, { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.3 }, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.1);
    out.connect(dest);
    const sources = [];
    const rollersBp = filter(ctx, "bandpass", 900, 1.2);
    const rollers = noiseBand(ctx, out, t, sources, [rollersBp]);
    const rope = tone(ctx, out, t, sources, "triangle", 110);
    const windBp = filter(ctx, "bandpass", 500, 0.8);
    const wind = noiseBand(ctx, out, t, sources, [windBp], 0.15);
    const creakBp = filter(ctx, "bandpass", 820, 6);
    creakBp.connect(out);
    const creak = tone(ctx, creakBp, t, sources, "sawtooth", 140);
    const rnd = seeded(51889);
    let gust = t;
    let next = t + 2;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => {
        const speed = num(v, "speed");
        const size = num(v, "size");
        turn(rollers.gain, 0.42 * speed * (0.8 + 0.5 * size));
        turn(rollersBp.frequency, (500 + 600 * speed) * (1.1 - 0.4 * size));
        turn(rope.g.gain, 0.11 * speed * (0.8 + 0.4 * size));
        turn(rope.osc.frequency, (70 + 60 * speed) * (1.1 - 0.3 * size));
      },
      (v, from, to) => {
        if (gust < from) gust = from;
        while (gust < to) {
          windBp.frequency.setTargetAtTime(380 + 350 * rnd(), gust, 0.8);
          wind.gain.setTargetAtTime(0.1 + 0.16 * rnd(), gust, 0.8);
          gust += 1.1;
        }
        if (next < from) next = from;
        while (next < to) {
          if (num(v, "speed") > 0.05) {
            const f = 110 + 70 * rnd();
            creak.osc.frequency.setTargetAtTime(f, next, 0.01);
            creak.osc.frequency.setTargetAtTime(f * 1.3, next + 0.05, 0.12);
            creak.g.gain.setTargetAtTime(0.14, next, 0.03);
            creak.g.gain.setTargetAtTime(0, next + 0.18, 0.05);
          }
          next += 4 + 5 * rnd();
        }
      }
    );
  }
});
var cableCarStation = /* @__PURE__ */ loop({
  id: "cable-car-station",
  title: "Cable car station",
  category: "cablecars",
  description: "A cable car station's machinery: the drive motor's hum, the great wheel's rumble and the rope clicking over the sheaves, as fast as the rope runs.",
  params: [SPEED, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.1);
    out.connect(dest);
    const sources = [];
    const motor = tone(ctx, out, t, sources, "triangle", 100);
    const gear = tone(ctx, out, t, sources, "sine", 430);
    const rumble = noiseBand(ctx, out, t, sources, [filter(ctx, "lowpass", 260, 0.8)]);
    const click = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 1900, 2)]);
    const rnd = seeded(24231);
    let next = t;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => {
        const speed = num(v, "speed");
        turn(motor.osc.frequency, 40 + 75 * speed);
        turn(motor.g.gain, 0.2 * Math.sqrt(speed));
        turn(gear.osc.frequency, 120 + 330 * speed);
        turn(gear.g.gain, 0.05 * speed);
        turn(rumble.gain, 0.8 * speed);
      },
      (v, from, to) => {
        if (next < from) next = from;
        while (next < to) {
          const speed = num(v, "speed");
          if (speed < 0.05) {
            next += 0.1;
            continue;
          }
          click.gain.setTargetAtTime(0.35 * (0.6 + 0.6 * rnd()), next, 12e-4);
          click.gain.setTargetAtTime(0, next + 4e-3, 0.012);
          next += (0.16 + 0.03 * rnd()) / speed;
        }
      }
    );
  }
});

// sounds/designs/crash.ts
var CRASH_METAL = [1, 1.57, 2.36, 3.62, 5.1, 7.13];
var CRASH_CRUMPLES = [[0, 1], [0.17, 0.55], [0.36, 0.35], [0.62, 0.2]];
var SIZE4 = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
function metalBase(size) {
  return 340 - 150 * size;
}
function crashLength(size) {
  return 2.2 + 1.2 * size;
}
function play(ctx, dest, t, v) {
  const size = num(v, "size");
  const length = crashLength(size);
  const out = gain(ctx, 0.9 * num(v, "level"));
  out.connect(dest);
  const sources = [];
  const stopAt = t + length + 0.05;
  const thump = ctx.createOscillator();
  thump.type = "sine";
  thump.frequency.setValueAtTime(80 - 20 * size, t);
  thump.frequency.exponentialRampToValueAtTime(28, t + 0.45);
  const thumpGain = gain(ctx);
  thump.connect(thumpGain).connect(out);
  strike(thumpGain.gain, t, 0.9, 0.7 + 0.3 * size);
  sources.push(thump);
  const burst = noiseSource(ctx, false);
  const burstLp = filter(ctx, "lowpass", 3200 - 1200 * size);
  const burstGain = gain(ctx);
  burst.connect(burstLp).connect(burstGain).connect(out);
  strike(burstGain.gain, t, 0.85, 0.35 + 0.15 * size);
  sources.push(burst);
  const scrape = noiseSource(ctx, true);
  const scrapeBp = filter(ctx, "bandpass", 2600, 6);
  scrapeBp.frequency.setValueAtTime(3100, t + 0.1);
  scrapeBp.frequency.exponentialRampToValueAtTime(900, t + 1.3 + 0.4 * size);
  const scrapeGain = gain(ctx);
  scrape.connect(scrapeBp).connect(scrapeGain).connect(out);
  scrapeGain.gain.setValueAtTime(1e-4, t);
  scrapeGain.gain.exponentialRampToValueAtTime(0.32, t + 0.18);
  scrapeGain.gain.exponentialRampToValueAtTime(1e-4, t + 1.4 + 0.5 * size);
  sources.push(scrape);
  const rumble = noiseSource(ctx, true);
  const rumbleLp = filter(ctx, "lowpass", 220 - 80 * size);
  const rumbleGain = gain(ctx);
  rumble.connect(rumbleLp).connect(rumbleGain).connect(out);
  strike(rumbleGain.gain, t, 1.1, length);
  sources.push(rumble);
  const base = metalBase(size);
  const metalOut = gain(ctx, 0.22);
  const metalHp = filter(ctx, "highpass", 160);
  metalOut.connect(metalHp).connect(out);
  CRASH_METAL.forEach((ratio, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 === 0 ? "triangle" : "sine";
    osc.frequency.value = base * ratio;
    osc.frequency.setValueAtTime(base * ratio, t);
    osc.frequency.exponentialRampToValueAtTime(base * ratio * 0.93, t + 1.2);
    const g = gain(ctx);
    osc.connect(g).connect(metalOut);
    const level = 1 / (1 + i * 0.45);
    const decay = (1.6 - i * 0.18) * (0.8 + 0.4 * size);
    g.gain.setValueAtTime(1e-4, t);
    for (const [at, strength] of CRASH_CRUMPLES) {
      const s = t + at;
      g.gain.setTargetAtTime(Math.max(1e-4, level * strength), s, 3e-3);
      g.gain.setTargetAtTime(1e-4, s + 0.01, decay / 5);
    }
    osc.start(t);
    osc.stop(stopAt);
    sources.push(osc);
  });
  const rand = seeded(50341);
  const debrisCount = Math.round(14 + 14 * size);
  for (let i = 0; i < debrisCount; i++) {
    const at = t + 0.12 + Math.pow(rand(), 1.8) * (length - 0.5);
    const knock2 = noiseSource(ctx, false);
    const bp = filter(ctx, "bandpass", 500 + rand() * 3500, 3 + rand() * 6);
    const kg = gain(ctx);
    knock2.connect(bp).connect(kg).connect(out);
    strike(kg.gain, at, 0.15 + 0.35 * rand() * (1 - (at - t) / length), 0.04 + rand() * 0.12);
    knock2.start(at);
    knock2.stop(at + 0.25);
    sources.push(knock2);
  }
  for (const s of [thump, burst, scrape, rumble]) {
    s.start(t);
    s.stop(stopAt);
  }
  return voiceOf(out, sources, t + length + 0.1);
}
var trainCrash = /* @__PURE__ */ oneShot({
  id: "train-crash",
  title: "Train crash",
  category: "trains",
  description: "Two trains colliding: an impact, crumpling steel, a scrape off the rail and debris settling.",
  params: [SIZE4, LEVEL],
  play
});

// sounds/designs/editor.ts
var EDIT_TRIM = 0.3;
function knock(ctx, dest, t, v, demolish) {
  const out = gain(ctx, EDIT_TRIM * num(v, "level"));
  out.connect(dest);
  const thud2 = ctx.createOscillator();
  thud2.type = "sine";
  const tg = gain(ctx);
  thud2.connect(tg).connect(out);
  const grit = noiseSource(ctx, false);
  const gf = filter(ctx, "lowpass", demolish ? 900 : 1800);
  const gg = gain(ctx);
  grit.connect(gf).connect(gg).connect(out);
  const length = demolish ? 0.6 : 0.25;
  if (demolish) {
    thud2.frequency.setValueAtTime(95, t);
    thud2.frequency.exponentialRampToValueAtTime(40, t + 0.3);
    strike(tg.gain, t, 0.45, 0.35);
    strike(gg.gain, t, 0.4, 0.55);
  } else {
    thud2.frequency.setValueAtTime(170, t);
    thud2.frequency.exponentialRampToValueAtTime(65, t + 0.15);
    strike(tg.gain, t, 0.5, 0.22);
    strike(gg.gain, t, 0.25, 0.06);
  }
  thud2.start(t);
  thud2.stop(t + length + 0.05);
  grit.start(t);
  grit.stop(t + length + 0.05);
  return voiceOf(out, [thud2, grit], t + length + 0.1);
}
var editBuild = /* @__PURE__ */ oneShot({
  id: "edit-build",
  title: "Build",
  category: "editor",
  description: "A committed build in the editor: a short wooden knock.",
  params: [LEVEL],
  play: (ctx, dest, t, v) => knock(ctx, dest, t, v, false)
});
var editDemolish = /* @__PURE__ */ oneShot({
  id: "edit-demolish",
  title: "Demolish",
  category: "editor",
  description: "A committed demolition or removal in the editor: a crumble.",
  params: [LEVEL],
  play: (ctx, dest, t, v) => knock(ctx, dest, t, v, true)
});

// sounds/designs/rewards.ts
var REWARD_TRIM = 0.45;
var COIN_PARTIALS = [
  [1, 1, 0.42],
  [1.52, 0.55, 0.3],
  [2.27, 0.42, 0.22],
  [2.98, 0.22, 0.16],
  [4.14, 0.12, 0.1]
];
var COIN_BASE = 2350;
var COIN_GAP = 0.085;
var JINGLE_PARTIALS = [
  [1, 1, 0.13],
  [1.47, 0.45, 0.09],
  [2.09, 0.22, 0.06]
];
var JINGLE_BASE = 4600;
var JINGLE_TOUCHES = 3;
var JINGLE_SPREAD = 0.07;
var COINS = { name: "coins", title: "Coins", kind: "number", min: 1, max: 5, step: 1, default: 1 };
var PITCH = { name: "pitch", title: "Pitch", kind: "number", min: 0.8, max: 1.25, step: 0.01, default: 1 };
function coinTimes(coins) {
  const rnd = seeded(1549);
  const out = [];
  let at = 0;
  for (let i = 0; i < coins; i++) {
    out.push(at);
    at += COIN_GAP * (0.8 + 0.45 * rnd());
  }
  return out;
}
function clink(ctx, dest, at, base, strength, sources) {
  let end = at;
  for (const [ratio, level, ring] of COIN_PARTIALS) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base * ratio, at);
    const g = gain(ctx);
    osc.connect(g).connect(dest);
    strike(g.gain, at, 0.32 * level * strength, ring);
    osc.start(at);
    osc.stop(at + ring + 0.02);
    sources.push(osc);
    end = Math.max(end, at + ring + 0.02);
  }
  const tick = noiseSource(ctx, false);
  const hp = filter(ctx, "bandpass", 6500, 1.5);
  const tg = gain(ctx);
  tick.connect(hp).connect(tg).connect(dest);
  strike(tg.gain, at, 0.3 * strength, 0.03);
  tick.start(at);
  tick.stop(at + 0.05);
  sources.push(tick);
  return end;
}
function touch(ctx, dest, at, base, strength, sources) {
  let end = at;
  for (const [ratio, level, ring] of JINGLE_PARTIALS) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base * ratio, at);
    const g = gain(ctx);
    osc.connect(g).connect(dest);
    strike(g.gain, at, 0.16 * level * strength, ring);
    osc.start(at);
    osc.stop(at + ring + 0.02);
    sources.push(osc);
    end = Math.max(end, at + ring + 0.02);
  }
  return end;
}
function coinsVoice(ctx, dest, t, v) {
  const out = gain(ctx, REWARD_TRIM * num(v, "level"));
  out.connect(dest);
  const soft = filter(ctx, "lowpass", 9e3, 0.5);
  soft.connect(out);
  const sources = [];
  const coins = Math.round(num(v, "coins"));
  const pitch = num(v, "pitch");
  const rnd = seeded(3073);
  let end = t;
  coinTimes(coins).forEach((dt, i) => {
    const at = t + dt;
    const strength = 1 - 0.1 * i;
    const tick = noiseSource(ctx, false);
    const hp = filter(ctx, "highpass", 7e3, 0.7);
    const tg = gain(ctx);
    tick.connect(hp).connect(tg).connect(soft);
    strike(tg.gain, at, 0.05 * strength, 0.015);
    tick.start(at);
    tick.stop(at + 0.03);
    sources.push(tick);
    for (let k = 0; k < JINGLE_TOUCHES; k++) {
      const when = at + (k === 0 ? 0 : JINGLE_SPREAD * (k / JINGLE_TOUCHES + 0.3 * rnd()));
      const base = JINGLE_BASE * pitch * (0.75 + 0.5 * rnd());
      end = Math.max(end, touch(ctx, soft, when, base, strength * (1 - 0.25 * k), sources));
    }
  });
  return voiceOf(out, sources, end + 0.05);
}
function midiHz(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}
var FANFARE_NOTES = [
  [0, [67], 0.09],
  [0.12, [67], 0.09],
  [0.24, [67], 0.09],
  [0.36, [72, 64], 0.32],
  [0.74, [67, 60], 0.12],
  [0.9, [72, 64], 0.12],
  [1.06, [76, 72, 67, 60], 1.05]
];
var FANFARE_LENGTH = 2.6;
function brass(ctx, dest, at, hz, length, peak, sources) {
  const lp = filter(ctx, "lowpass", hz * 1.5, 1.2);
  const g = gain(ctx);
  lp.connect(g).connect(dest);
  lp.frequency.setValueAtTime(hz * 1.5, at);
  lp.frequency.linearRampToValueAtTime(hz * 7, at + 0.04);
  lp.frequency.exponentialRampToValueAtTime(hz * 3.5, at + 0.04 + Math.min(0.25, length));
  const release = length > 0.5 ? 0.45 : 0.08;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.025);
  g.gain.linearRampToValueAtTime(peak * 0.75, at + 0.12);
  g.gain.setValueAtTime(peak * 0.75, at + length);
  g.gain.linearRampToValueAtTime(0, at + length + release);
  let vib = null;
  if (length > 0.5) {
    g.gain.cancelScheduledValues(at + length);
    g.gain.linearRampToValueAtTime(peak * 0.9, at + length * 0.8);
    g.gain.linearRampToValueAtTime(0, at + length + release);
    vib = ctx.createOscillator();
    vib.frequency.value = 5.5;
    const depth = gain(ctx, hz * 4e-3);
    vib.connect(depth);
    vib.start(at + 0.2);
    vib.stop(at + length + release + 0.02);
    sources.push(vib);
    for (const detune of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(hz, at);
      o.detune.setValueAtTime(detune, at);
      depth.connect(o.frequency);
      o.connect(lp);
      o.start(at);
      o.stop(at + length + release + 0.02);
      sources.push(o);
    }
    return;
  }
  for (const detune of [-6, 6]) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(hz, at);
    o.detune.setValueAtTime(detune, at);
    o.connect(lp);
    o.start(at);
    o.stop(at + length + release + 0.02);
    sources.push(o);
  }
}
function shimmer(ctx, dest, at, peak, ring, sources) {
  const n = noiseSource(ctx, true);
  const hp = filter(ctx, "highpass", 5200, 0.7);
  const g = gain(ctx);
  n.connect(hp).connect(g).connect(dest);
  strike(g.gain, at, peak, ring);
  n.start(at);
  n.stop(at + ring + 0.02);
  sources.push(n);
}
function fanfare(ctx, dest, t, v) {
  const out = gain(ctx, REWARD_TRIM * num(v, "level"));
  out.connect(dest);
  const sources = [];
  for (const [at, notes, length] of FANFARE_NOTES) {
    const peak = 0.29 / Math.sqrt(notes.length);
    for (const note of notes) brass(ctx, out, t + at, midiHz(note), length, peak, sources);
  }
  const last = FANFARE_NOTES[FANFARE_NOTES.length - 1];
  shimmer(ctx, out, t + last[0], 0.09, 1.4, sources);
  const timp = ctx.createOscillator();
  timp.type = "sine";
  timp.frequency.setValueAtTime(midiHz(48) * 1.02, t + last[0]);
  timp.frequency.exponentialRampToValueAtTime(midiHz(48), t + last[0] + 0.2);
  const tg = gain(ctx);
  timp.connect(tg).connect(out);
  strike(tg.gain, t + last[0], 0.35, 0.9);
  timp.start(t + last[0]);
  timp.stop(t + last[0] + 0.95);
  sources.push(timp);
  return voiceOf(out, sources, t + FANFARE_LENGTH);
}
var GLITTER_NOTES = [84, 88, 91, 96, 100];
var GLITTER_GAP = 0.07;
var GLITTER_AT = 0.22;
function chime(ctx, dest, at, hz, peak, ring, sources) {
  for (const [ratio, level, r] of [[1, 1, ring], [2.76, 0.25, ring * 0.4], [5.4, 0.08, ring * 0.2]]) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(hz * ratio, at);
    const g = gain(ctx);
    o.connect(g).connect(dest);
    strike(g.gain, at, peak * level, r);
    o.start(at);
    o.stop(at + r + 0.02);
    sources.push(o);
  }
  return at + ring + 0.02;
}
function take(ctx, dest, t, v) {
  const out = gain(ctx, REWARD_TRIM * num(v, "level"));
  out.connect(dest);
  const sources = [];
  const paper = noiseSource(ctx, true);
  const bp = filter(ctx, "bandpass", 1500, 1.4);
  bp.frequency.setValueAtTime(1500, t);
  bp.frequency.exponentialRampToValueAtTime(5200, t + 0.22);
  const pg = gain(ctx);
  paper.connect(bp).connect(pg).connect(out);
  pg.gain.setValueAtTime(0, t);
  pg.gain.linearRampToValueAtTime(0.22, t + 0.05);
  pg.gain.exponentialRampToValueAtTime(1e-4, t + 0.3);
  paper.start(t);
  paper.stop(t + 0.32);
  sources.push(paper);
  let end = t + 0.32;
  GLITTER_NOTES.forEach((note, i) => {
    const at = t + GLITTER_AT + i * GLITTER_GAP;
    const last = i === GLITTER_NOTES.length - 1;
    end = Math.max(end, chime(ctx, out, at, midiHz(note), last ? 0.2 : 0.15, last ? 1.6 : 0.7, sources));
  });
  const chordAt = t + GLITTER_AT + GLITTER_NOTES.length * GLITTER_GAP;
  for (const note of [72, 76, 79]) end = Math.max(end, chime(ctx, out, chordAt, midiHz(note), 0.11, 1.8, sources));
  shimmer(ctx, out, chordAt, 0.05, 1, sources);
  return voiceOf(out, sources, end + 0.05);
}
var TILL_BELL_AT = 0.3;
function buy(ctx, dest, t, v) {
  const out = gain(ctx, REWARD_TRIM * num(v, "level"));
  out.connect(dest);
  const sources = [];
  const knock2 = ctx.createOscillator();
  knock2.type = "triangle";
  knock2.frequency.setValueAtTime(320, t);
  knock2.frequency.exponentialRampToValueAtTime(110, t + 0.06);
  const kg = gain(ctx);
  knock2.connect(kg).connect(out);
  strike(kg.gain, t, 0.45, 0.09);
  knock2.start(t);
  knock2.stop(t + 0.12);
  sources.push(knock2);
  const clack = noiseSource(ctx, false);
  const cf = filter(ctx, "bandpass", 2200, 2);
  const cg = gain(ctx);
  clack.connect(cf).connect(cg).connect(out);
  strike(cg.gain, t, 0.5, 0.05);
  strike(cg.gain, t + 0.07, 0.35, 0.04);
  clack.start(t);
  clack.stop(t + 0.14);
  sources.push(clack);
  let end = t + 0.14;
  const rnd = seeded(2823);
  coinTimes(3).forEach((dt, i) => {
    const base = COIN_BASE * (0.9 + 0.12 * rnd());
    end = Math.max(end, clink(ctx, out, t + 0.08 + dt * 0.8, base, 0.6 - 0.1 * i, sources));
  });
  end = Math.max(end, chime(ctx, out, t + TILL_BELL_AT, midiHz(93), 0.26, 1.3, sources));
  end = Math.max(end, chime(ctx, out, t + TILL_BELL_AT, midiHz(98), 0.2, 1.1, sources));
  shimmer(ctx, out, t + TILL_BELL_AT, 0.04, 0.6, sources);
  return voiceOf(out, sources, end + 0.05);
}
var tokenCoins = /* @__PURE__ */ oneShot({
  id: "token-coins",
  title: "Tokens",
  category: "rewards",
  description: "Tokens earned: gold coins clinking, one clink per coin.",
  params: [COINS, PITCH, LEVEL],
  play: coinsVoice
});
var giftFanfare = /* @__PURE__ */ oneShot({
  id: "gift-fanfare",
  title: "Gift arrives",
  category: "rewards",
  description: "A gift has arrived: a short brass fanfare into a held chord, with a cymbal's shimmer.",
  params: [LEVEL],
  play: fanfare
});
var giftTake = /* @__PURE__ */ oneShot({
  id: "gift-take",
  title: "Gift taken",
  category: "rewards",
  description: "A gift taken into the collection: the wrapping torn open, then a glittering arpeggio rising into a chord.",
  params: [LEVEL],
  play: take
});
var shopBuy = /* @__PURE__ */ oneShot({
  id: "shop-buy",
  title: "Bought",
  category: "rewards",
  description: "An item bought with tokens: the register's clack, coins into the till and its ka-ching.",
  params: [LEVEL],
  play: buy
});

// sounds/designs/ships.ts
var shipHorn = /* @__PURE__ */ oneShot({
  id: "ship-horn",
  title: "Ship horn",
  category: "ships",
  description: "A ship's horn, leaving a berth (full length) and coming to rest at one (shorter).",
  params: [
    { name: "pitch", title: "Pitch", kind: "number", min: 50, max: 250, step: 1, default: 120, unit: "Hz" },
    { name: "seconds", title: "Length", kind: "number", min: 0.3, max: 3, step: 0.05, default: 1.5, unit: "s" },
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const pitch = num(v, "pitch");
    const seconds = num(v, "seconds");
    const out = gain(ctx, num(v, "level"));
    out.connect(dest);
    const env = gain(ctx);
    const lp = filter(ctx, "lowpass", 800, 1.2);
    lp.connect(env).connect(out);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.5;
    const depth = gain(ctx, pitch * 0.012);
    lfo.connect(depth);
    const end = t + seconds + 0.7;
    const sources = [lfo];
    const reeds = [
      ["sawtooth", 1, 0.2],
      ["square", 1.004, 0.08],
      ["sawtooth", 2, 0.07]
    ];
    for (const [type, ratio, level] of reeds) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = pitch * ratio;
      depth.connect(osc.frequency);
      const g = gain(ctx, level);
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(end);
      sources.push(osc);
    }
    lfo.start(t);
    lfo.stop(end);
    envelope(env.gain, t, 1, 0.2, seconds, 0.5);
    return voiceOf(out, sources, end);
  }
});

// sounds/designs/shipEngines.ts
var SPEED2 = { name: "speed", title: "Speed", kind: "number", min: 0, max: 1, step: 0.01, default: 0.7 };
var LOAD3 = { name: "load", title: "Pull", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var SIZE5 = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
function shipFiring(size) {
  return 60 * Math.pow(10 / 60, size);
}
var PADDLE_RATE = 7;
var PADDLE_FLOATS = 10;
var SCREW_REV = 1.3;
var CRANKS = 3;
function wash(ctx, out, t, sources) {
  const rush = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 420, 0.5)]);
  const spray = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 2300, 0.6)]);
  return (speed, turn, level = 1) => {
    turn(rush.gain, (0.04 + 0.6 * speed * speed) * level, 0.8);
    turn(spray.gain, (0.01 + 0.16 * speed * speed) * level, 0.8);
  };
}
var shipEngineDiesel = /* @__PURE__ */ loop({
  id: "ship-engine-diesel",
  title: "Motor ship",
  category: "ships",
  description: "A motor ship under way: its diesel's throb, quick in a small boat and slow and deep in a big ship, the ventilation's hum and the wash along the hull.",
  params: [SPEED2, LOAD3, SIZE5, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.15);
    out.connect(dest);
    const sources = [];
    const gate = gain(ctx, 0.5);
    gate.connect(out);
    const beat = tone(ctx, gate.gain, t, sources, "sine", 30, 0.42).osc;
    const rumbleLp = filter(ctx, "lowpass", 190, 0.8);
    const rumble = noiseBand(ctx, gate, t, sources, [filter(ctx, "highpass", 40), rumbleLp]);
    const note = tone(ctx, gate, t, sources, "sawtooth", 60);
    const vent = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 310, 2)]);
    const water = wash(ctx, out, t, sources);
    return driven(out, sources, t, initial, (v, turn) => {
      const speed = num(v, "speed");
      const size = num(v, "size");
      const load = num(v, "load");
      const rate = shipFiring(size) * (0.45 + 0.55 * speed);
      turn(beat.frequency, rate, 0.6);
      turn(note.osc.frequency, rate * Math.ceil(45 / rate), 0.6);
      turn(note.g.gain, 0.05 + 0.07 * load * (1 - 0.5 * size), 0.6);
      turn(rumble.gain, 1 + 0.9 * load + 0.7 * size, 0.6);
      turn(rumbleLp.frequency, 240 - 110 * size, 0.6);
      turn(vent.gain, 0.12 + 0.12 * size, 0.6);
      water(speed, turn);
    });
  }
});
var shipEngineSteam = /* @__PURE__ */ loop({
  id: "ship-engine-steam",
  title: "Steamer",
  category: "ships",
  description: "A steamer under way: the soft beat of its big engines, a breath of steam and the wash along the hull.",
  params: [SPEED2, LOAD3, SIZE5, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.12);
    out.connect(dest);
    const sources = [];
    const thudLp = filter(ctx, "lowpass", 130, 1);
    const thud2 = noiseBand(ctx, out, t, sources, [filter(ctx, "highpass", 35), thudLp]);
    const sigh = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 900, 0.6)]);
    const hum = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 210, 2)], 0.22);
    const water = wash(ctx, out, t, sources);
    let next = t;
    let crank = 0;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => {
        turn(hum.gain, 0.16 + 0.14 * num(v, "load"), 0.6);
        turn(thudLp.frequency, 160 - 60 * num(v, "size"), 0.6);
        water(num(v, "speed"), turn);
      },
      (v, from, to) => {
        if (next < from) next = from;
        while (next < to) {
          const speed = num(v, "speed");
          if (speed <= 0.02) {
            next += 0.1;
            continue;
          }
          const period = 1 / (SCREW_REV * CRANKS * (0.35 + 0.65 * speed) * (1.35 - 0.35 * num(v, "size")));
          const k = crank++ % CRANKS === 0 ? 1 : 0.75;
          thud2.gain.setTargetAtTime((1.6 + 1.4 * num(v, "load")) * k, next, 0.03);
          thud2.gain.setTargetAtTime(0.5, next + 0.1, period * 0.25);
          sigh.gain.setTargetAtTime(0.1 * k, next + 0.05, 0.05);
          sigh.gain.setTargetAtTime(0.02, next + 0.16, period * 0.2);
          next += period;
        }
      }
    );
  }
});
var shipEnginePaddle = /* @__PURE__ */ loop({
  id: "ship-engine-paddle",
  title: "Paddle steamer",
  category: "ships",
  description: "A paddle steamer under way: the floats slapping the water one after another, the wheel's churning and the engine breathing slowly.",
  params: [SPEED2, LOAD3, SIZE5, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.12);
    out.connect(dest);
    const sources = [];
    const slap = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 620, 0.7)]);
    const thump = noiseBand(ctx, out, t, sources, [filter(ctx, "lowpass", 170, 0.9)]);
    const churn = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 1500, 0.5)]);
    const breath = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 420, 0.8)]);
    const water = wash(ctx, out, t, sources);
    const rnd = seeded(39645);
    let next = t;
    let float = 0;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => {
        const speed = num(v, "speed");
        turn(churn.gain, 0.12 * Math.sqrt(speed), 0.5);
        water(speed, turn, 0.6);
      },
      (v, from, to) => {
        if (next < from) next = from;
        while (next < to) {
          const speed = num(v, "speed");
          if (speed <= 0.02) {
            next += 0.1;
            continue;
          }
          const period = 1 / (PADDLE_RATE * (0.35 + 0.65 * speed) * (1.2 - 0.4 * num(v, "size")));
          const hit = 0.7 + 0.5 * rnd();
          slap.gain.setTargetAtTime(0.85 * hit, next, 8e-3);
          slap.gain.setTargetAtTime(0.12, next + 0.03, period * 0.3);
          thump.gain.setTargetAtTime(1.5 * hit, next, 0.01);
          thump.gain.setTargetAtTime(0.1, next + 0.04, period * 0.25);
          if (float++ % (PADDLE_FLOATS / 2) === 0) {
            breath.gain.setTargetAtTime(0.35 + 0.3 * num(v, "load"), next, 0.08);
            breath.gain.setTargetAtTime(0.02, next + 0.25, 0.14);
          }
          next += period;
        }
      }
    );
  }
});
var shipSail = /* @__PURE__ */ loop({
  id: "ship-sail",
  title: "Sailing ship",
  category: "ships",
  description: "A ship under sail: the water rushing along her hull, the wind in the rigging and a creak of timber now and then.",
  params: [SPEED2, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.14);
    out.connect(dest);
    const sources = [];
    const water = wash(ctx, out, t, sources);
    const windBp = filter(ctx, "bandpass", 640, 2.5);
    const wind = noiseBand(ctx, out, t, sources, [windBp], 0.12);
    const creakBp = filter(ctx, "bandpass", 480, 5);
    creakBp.connect(out);
    const creak = tone(ctx, creakBp, t, sources, "sawtooth", 90);
    const rnd = seeded(23057);
    let gust = t;
    let next = t + 1.5;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => water(num(v, "speed"), turn, 1.1),
      (_v, from, to) => {
        if (gust < from) gust = from;
        while (gust < to) {
          windBp.frequency.setTargetAtTime(480 + 420 * rnd(), gust, 0.9);
          wind.gain.setTargetAtTime(0.06 + 0.16 * rnd(), gust, 0.9);
          gust += 1.3;
        }
        if (next < from) next = from;
        while (next < to) {
          const f = 60 + 50 * rnd();
          creak.osc.frequency.setTargetAtTime(f, next, 0.02);
          creak.osc.frequency.setTargetAtTime(f * 1.5, next + 0.1, 0.25);
          creak.g.gain.setTargetAtTime(0.16, next, 0.05);
          creak.g.gain.setTargetAtTime(0, next + 0.35, 0.08);
          next += 3 + 4 * rnd();
        }
      }
    );
  }
});

// sounds/designs/stations.ts
var DOOR_TITLES = { open: "Opening", close: "Closing", warn: "Warning" };
var callParam = (calls) => ({
  name: "call",
  title: "Call",
  kind: "choice",
  values: calls.map((value) => ({ value, title: DOOR_TITLES[value] })),
  default: "open"
});
var DOOR_RUN = 1.4;
var WARN_BEEPS = 4;
var WARN_GAP = 0.24;
function puff(ctx, dest, sources, at, freq, q, peak, attack, hold, release) {
  const src = noiseSource(ctx, true);
  const g = gain(ctx);
  src.connect(filter(ctx, "bandpass", freq, q)).connect(g).connect(dest);
  envelope(g.gain, at, peak, attack, hold, release);
  src.start(at);
  src.stop(at + attack + hold + release + 0.02);
  sources.push(src);
}
function thud(ctx, dest, sources, at, freq, peak) {
  const { osc, g } = tone(ctx, dest, at, sources, "sine", freq);
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.6, at + 0.12);
  strike(g.gain, at, peak, 0.16);
  osc.stop(at + 0.18);
  puff(ctx, dest, sources, at, 1400, 0.8, peak * 0.7, 2e-3, 4e-3, 0.04);
}
var doorsSliding = /* @__PURE__ */ oneShot({
  id: "doors-sliding",
  title: "Sliding doors",
  category: "stations",
  description: "A modern train's, metro's or tram's doors: a hiss and a slide, a soft thud as the leaves meet, and the beeps that warn before they close.",
  params: [callParam(["open", "close", "warn"]), LEVEL],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level") * 0.3);
    out.connect(dest);
    const sources = [];
    const call = choice(v, "call");
    if (call === "warn") {
      for (let i = 0; i < WARN_BEEPS; i++) {
        const at = t + i * WARN_GAP;
        for (const [f, level] of [[1760, 0.12], [3520, 0.018]]) {
          const { osc: osc2, g: g2 } = tone(ctx, out, at, sources, "sine", f);
          envelope(g2.gain, at, level, 6e-3, 0.09, 0.02);
          osc2.stop(at + 0.14);
        }
      }
      return voiceOf(out, sources, t + WARN_BEEPS * WARN_GAP);
    }
    const open = call === "open";
    puff(ctx, out, sources, t, open ? 2600 : 2100, 0.7, 0.22, 0.03, 0.12, 0.3);
    puff(ctx, out, sources, t + 0.08, 620, 0.9, 0.42, 0.12, DOOR_RUN - 0.45, 0.25);
    const { osc, g } = tone(ctx, out, t + 0.08, sources, "triangle", open ? 150 : 190);
    osc.frequency.setValueAtTime(open ? 150 : 190, t + 0.08);
    osc.frequency.linearRampToValueAtTime(open ? 205 : 140, t + DOOR_RUN);
    envelope(g.gain, t + 0.08, 0.1, 0.1, DOOR_RUN - 0.45, 0.25);
    osc.stop(t + DOOR_RUN + 0.05);
    thud(ctx, out, sources, t + DOOR_RUN - 0.05, open ? 105 : 85, open ? 0.35 : 0.65);
    return voiceOf(out, sources, t + DOOR_RUN + 0.2);
  }
});
var doorsCoach = /* @__PURE__ */ oneShot({
  id: "doors-coach",
  title: "Coach doors",
  category: "stations",
  description: "An old coach's hinged doors: latches and a creak as they open, a slam or two as they shut.",
  params: [callParam(["open", "close"]), LEVEL],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level") * 0.32);
    out.connect(dest);
    const sources = [];
    if (choice(v, "call") === "open") {
      for (const [d, k] of [[0, 1], [0.34, 0.6]]) {
        puff(ctx, out, sources, t + d, 2900, 2, 0.5 * k, 1e-3, 6e-3, 0.03);
        puff(ctx, out, sources, t + d + 0.06, 1900, 2, 0.35 * k, 1e-3, 6e-3, 0.04);
        thud(ctx, out, sources, t + d + 0.5, 120, 0.25 * k);
      }
    } else {
      for (const [d, k] of [[0.1, 1], [0.62, 0.7]]) {
        thud(ctx, out, sources, t + d, 92, 0.95 * k);
        puff(ctx, out, sources, t + d + 0.045, 2400, 1.6, 0.5 * k, 1e-3, 6e-3, 0.04);
      }
    }
    return voiceOf(out, sources, t + 1.1);
  }
});
var doorsBus = /* @__PURE__ */ oneShot({
  id: "doors-bus",
  title: "Bus doors and air brake",
  category: "stations",
  description: "A bus at a stop: the brakes let their air go as the doors fold open with a hiss, and another hiss and a clap shut them.",
  params: [callParam(["open", "close"]), LEVEL],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level") * 0.3);
    out.connect(dest);
    const sources = [];
    if (choice(v, "call") === "open") {
      puff(ctx, out, sources, t, 4200, 0.5, 0.55, 5e-3, 0.06, 0.45);
      puff(ctx, out, sources, t + 0.55, 2600, 0.6, 0.32, 0.02, 0.25, 0.4);
      thud(ctx, out, sources, t + 1.15, 110, 0.35);
      return voiceOf(out, sources, t + 1.4);
    }
    puff(ctx, out, sources, t, 2900, 0.6, 0.34, 0.02, 0.3, 0.35);
    thud(ctx, out, sources, t + 0.75, 95, 0.55);
    return voiceOf(out, sources, t + 1);
  }
});
var TALKERS = 6;
var platformCrowd = /* @__PURE__ */ loop({
  id: "platform-crowd",
  title: "Platform crowd",
  category: "stations",
  description: "People waiting on a platform: a murmur of voices nobody can make out, with steps and shuffling, fuller the more there are.",
  params: [{ name: "people", title: "People", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 }, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.15);
    out.connect(dest);
    const sources = [];
    const rnd = seeded(49370);
    const far = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 480, 0.9)], 0.1);
    const step = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 1500, 1.5)]);
    const talkers = Array.from({ length: TALKERS }, (_, i) => {
      const pitch = (i % 2 === 0 ? 112 : 195) * (0.9 + 0.25 * rnd());
      const vowel = filter(ctx, "bandpass", 550, 3);
      const bright = filter(ctx, "bandpass", 1500, 4);
      const mouth = gain(ctx);
      mouth.connect(out);
      vowel.connect(mouth);
      const half = gain(ctx, 0.35);
      bright.connect(half).connect(mouth);
      const { osc, g } = tone(ctx, vowel, t, sources, "sawtooth", pitch, 1);
      g.connect(bright);
      return { osc, pitch, vowel, bright, mouth, next: t + rnd() * 1.5, left: 0, loud: 0.5 + 0.5 * rnd() };
    });
    let nextStep = t;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => turn(far.gain, 0.15 + 0.45 * num(v, "people"), 0.6),
      (v, from, to) => {
        const people = num(v, "people");
        talkers.forEach((w, i) => {
          if (w.next < from) w.next = from;
          while (w.next < to) {
            if (w.left <= 0) w.left = 4 + Math.floor(rnd() * 9);
            const length = 0.1 + 0.12 * rnd();
            const heard = i < 1 + people * (TALKERS - 1) ? w.loud : 0;
            w.osc.frequency.setTargetAtTime(w.pitch * (0.9 + 0.25 * rnd()), w.next, 0.04);
            w.vowel.frequency.setTargetAtTime(350 + 450 * rnd(), w.next, 0.03);
            w.bright.frequency.setTargetAtTime(1e3 + 1200 * rnd(), w.next, 0.03);
            w.mouth.gain.setTargetAtTime(0.34 * heard * (0.5 + 0.5 * rnd()), w.next, 0.02);
            w.mouth.gain.setTargetAtTime(0.02 * heard, w.next + length, 0.03);
            w.left--;
            w.next += length + 0.05 + (w.left <= 0 ? (0.4 + 2 * rnd()) * (1.4 - people) : 0);
          }
        });
        if (nextStep < from) nextStep = from;
        while (nextStep < to) {
          step.gain.setTargetAtTime(0.16 * people * rnd(), nextStep, 3e-3);
          step.gain.setTargetAtTime(0, nextStep + 0.012, 0.018);
          nextStep += (0.14 + 0.5 * rnd()) / (0.4 + people);
        }
      }
    );
  }
});
var CHIME_VOICES = {
  vibraphone: [[1, 1, 1.5], [4, 0.22, 0.5], [10, 0.04, 0.12]],
  bell: [[1, 1, 1.9], [2, 0.35, 1.3], [2.99, 0.2, 0.7], [5.4, 0.08, 0.25]],
  marimba: [[1, 1, 0.6], [3.93, 0.2, 0.14], [9.2, 0.05, 0.05]]
};
var midiHz2 = (n) => 440 * Math.pow(2, (n - 69) / 12);
function chime2(c) {
  return oneShot({
    id: c.id,
    title: c.title,
    category: "stations",
    description: c.description,
    params: [LEVEL],
    play(ctx, dest, t, v) {
      const out = gain(ctx, num(v, "level") * 0.16);
      out.connect(dest);
      const sources = [];
      let end = t;
      for (const [d, midi, strength] of c.notes) {
        for (const [ratio, level, ring] of CHIME_VOICES[c.voice]) {
          const at = t + d;
          const { osc, g } = tone(ctx, out, at, sources, "sine", midiHz2(midi) * ratio);
          strike(g.gain, at, level * strength, ring);
          osc.stop(at + ring + 0.02);
          end = Math.max(end, at + ring + 0.02);
        }
      }
      return voiceOf(out, sources, end);
    }
  });
}
var stationChimeMorning = /* @__PURE__ */ chime2({
  id: "station-chime-morning",
  title: "Morning chime",
  description: "A station chime: a light vibraphone phrase climbing in uneven steps and settling.",
  voice: "vibraphone",
  notes: [[0, 74, 0.8], [0.22, 78, 0.7], [0.44, 76, 0.75], [0.88, 81, 1], [1.32, 79, 0.7], [1.54, 86, 0.9]]
});
var stationChimeHarbour = /* @__PURE__ */ chime2({
  id: "station-chime-harbour",
  title: "Harbour chime",
  description: "A station chime: slow low bells, like buoys in a harbour.",
  voice: "bell",
  notes: [[0, 67, 0.9], [0.55, 74, 0.8], [1.1, 69, 0.8], [1.65, 62, 1]]
});
var stationChimeMeadow = /* @__PURE__ */ chime2({
  id: "station-chime-meadow",
  title: "Meadow chime",
  description: "A station chime: a quick, playful marimba figure.",
  voice: "marimba",
  notes: [[0, 72, 0.8], [0.15, 79, 0.9], [0.3, 76, 0.7], [0.6, 81, 1], [0.75, 79, 0.7], [0.9, 74, 0.8], [1.2, 84, 1]]
});
var stationChimeLantern = /* @__PURE__ */ chime2({
  id: "station-chime-lantern",
  title: "Lantern chime",
  description: "A station chime: soft paired bells in the minor, for an evening platform.",
  voice: "bell",
  notes: [[0, 69, 0.7], [0, 76, 0.6], [0.6, 72, 0.8], [0.6, 79, 0.6], [1.2, 71, 0.8], [1.2, 74, 0.7]]
});
var stationChimeValley = /* @__PURE__ */ chime2({
  id: "station-chime-valley",
  title: "Valley chime",
  description: "A station chime: a vibraphone call and its echo an octave below.",
  voice: "vibraphone",
  notes: [[0, 82, 0.9], [0.2, 77, 0.8], [0.4, 79, 0.9], [0.95, 70, 0.7], [1.15, 65, 0.6], [1.35, 67, 0.75]]
});
var stationChimeSummit = /* @__PURE__ */ chime2({
  id: "station-chime-summit",
  title: "Summit chime",
  description: "A station chime: a marimba striding down and leaping to a bright last note.",
  voice: "marimba",
  notes: [[0, 85, 0.9], [0.18, 80, 0.8], [0.36, 78, 0.8], [0.54, 73, 0.9], [0.9, 75, 0.7], [1.08, 87, 1]]
});

// sounds/designs/rolling.ts
var RAIL = 25;
var AXLES = 2.5;
var BOGIES = 17;
function rumbleLevel(kmh) {
  const v = Math.max(0, kmh) / 100;
  return v <= 1 ? Math.pow(v, 1.5) : v;
}
function clatterLevel(kmh, smooth) {
  const slow = Math.min(1, Math.max(0, (160 - kmh) / 60));
  return slow * Math.min(1, kmh / 25) * (1 - smooth);
}
var JOINT_STEPS = [AXLES, BOGIES - AXLES, AXLES, RAIL - BOGIES - AXLES];
var railRolling = /* @__PURE__ */ loop({
  id: "rail-rolling",
  title: "Train wheels",
  category: "trains",
  description: "A train's wheels on the rail: a rumble that grows with its speed and length, the ta-dam of the rail joints at lower speeds, hollow on a bridge and closed in in a tunnel.",
  params: [
    { name: "kmh", title: "Speed", kind: "number", min: 0, max: 350, step: 1, default: 70, unit: "km/h" },
    { name: "cars", title: "Cars", kind: "number", min: 1, max: 20, step: 1, default: 5 },
    { name: "place", title: "Where", kind: "choice", values: [{ value: "open", title: "Open line" }, { value: "bridge", title: "Bridge" }, { value: "tunnel", title: "Tunnel" }], default: "open" },
    { name: "smooth", title: "Smoothness", kind: "number", min: 0, max: 1, step: 0.05, default: 0.2 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.075);
    out.connect(dest);
    const sources = [];
    const body = gain(ctx, 1);
    const close = filter(ctx, "lowpass", 9e3, 0.5);
    body.connect(close).connect(out);
    const low = noiseBand(ctx, body, t, sources, [filter(ctx, "highpass", 50), filter(ctx, "lowpass", 260, 0.7)]);
    const ringBp = filter(ctx, "bandpass", 700, 0.7);
    const ring = noiseBand(ctx, body, t, sources, [ringBp]);
    const hollow = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 170, 3.5)]);
    const boom = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 95, 1.6)]);
    const strikeG = gain(ctx, 1);
    strikeG.connect(close);
    const knock2 = tone(ctx, strikeG, t, sources, "triangle", 115);
    const clink2 = noiseBand(ctx, strikeG, t, sources, [filter(ctx, "bandpass", 1300, 1.2)]);
    const rnd = seeded(31249);
    let next = t;
    let axle = 0;
    return driven(
      out,
      sources,
      t,
      initial,
      (v, turn) => {
        const kmh = num(v, "kmh");
        const place = choice(v, "place");
        const level = rumbleLevel(kmh) * (0.6 + 0.4 * Math.sqrt(num(v, "cars") / 5)) * (1 - 0.45 * num(v, "smooth"));
        turn(low.gain, level * 1.5);
        turn(ring.gain, level * 0.5);
        turn(ringBp.frequency, 450 + 5 * Math.min(kmh, 250));
        turn(hollow.gain, place === "bridge" ? level * 7 : 0);
        turn(boom.gain, place === "tunnel" ? level * 6 : 0);
        turn(close.frequency, place === "tunnel" ? 1100 : 9e3);
      },
      (v, from, to) => {
        if (next < from) next = from;
        while (next < to) {
          const kmh = num(v, "kmh");
          const heard = clatterLevel(kmh, num(v, "smooth"));
          if (heard <= 0 || kmh < 4) {
            next += 0.1;
            continue;
          }
          const ms = kmh / 3.6;
          const loud = heard * Math.min(1.3, 0.55 + kmh / 130) * (choice(v, "place") === "bridge" ? 1.3 : 1);
          const hit = loud * (0.8 + 0.4 * rnd());
          knock2.g.gain.setTargetAtTime(0.9 * hit, next, 2e-3);
          knock2.g.gain.setTargetAtTime(0, next + 8e-3, 0.022);
          clink2.gain.setTargetAtTime(1.1 * hit, next, 12e-4);
          clink2.gain.setTargetAtTime(0, next + 4e-3, 0.011);
          next += JOINT_STEPS[axle++ % JOINT_STEPS.length] / ms;
        }
      }
    );
  }
});
var electricEngineTram = /* @__PURE__ */ loop({
  id: "electric-engine-tram",
  title: "Electric tram",
  category: "trains",
  description: "A tram under way: gears whining up with its speed, over a low hum, or a modern tram's singing inverter.",
  params: [
    { name: "speed", title: "Speed", kind: "number", min: 0, max: 1, step: 0.01, default: 0.5 },
    { name: "load", title: "Pull", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    { name: "drive", title: "Drive", kind: "choice", values: [{ value: "classic", title: "Classic" }, { value: "modern", title: "Modern" }], default: "classic" },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.1);
    out.connect(dest);
    const sources = [];
    const hum = tone(ctx, out, t, sources, "triangle", 100);
    const fan = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 520, 0.6)]);
    const gears = gain(ctx);
    gears.connect(filter(ctx, "lowpass", 2600, 0.5)).connect(out);
    const g1 = tone(ctx, gears, t, sources, "sine", 100, 0.5).osc;
    const g2 = tone(ctx, gears, t, sources, "sine", 200, 0.28).osc;
    const g3 = tone(ctx, gears, t, sources, "triangle", 50, 0.3).osc;
    const inverter = gain(ctx);
    inverter.connect(out);
    const i1 = tone(ctx, inverter, t, sources, "triangle", 400, 0.5).osc;
    const i2 = tone(ctx, inverter, t, sources, "sine", 800, 0.3).osc;
    return driven(out, sources, t, initial, (v, turn) => {
      const speed = num(v, "speed");
      const load = num(v, "load");
      const modern = choice(v, "drive") === "modern";
      const mesh = Math.max(1, tramMesh(speed));
      turn(g1.frequency, mesh);
      turn(g2.frequency, mesh * 2);
      turn(g3.frequency, mesh / 2);
      turn(gears.gain, Math.min(1, speed * 6) * (0.3 + 0.7 * load) * (modern ? 0.2 : 0.42));
      const f = inverterTone(speed);
      turn(i1.frequency, f, 0.06);
      turn(i2.frequency, f * 2, 0.06);
      turn(inverter.gain, modern && speed > 0 ? Math.max(0.1, load) * Math.max(0.15, 1 - 1.3 * speed) * 0.75 : 0);
      turn(hum.g.gain, modern ? 0.06 : 0.16);
      turn(fan.gain, (modern ? 0.14 : 0.3) * (0.6 + 0.4 * speed));
    });
  }
});
function tramMesh(speed) {
  return speed * 18 / (Math.PI * 0.7) * 7.36 * 10;
}
function inverterTone(speed) {
  const s = Math.min(0.45, Math.max(0, speed));
  const gear = Math.min(2, Math.floor(s / 0.15));
  return 330 + 110 * gear + (s - gear * 0.15) / 0.15 * 190;
}

// sounds/designs/night.ts
var CRICKETS = [
  { hz: 4800, rate: 2.6, pulses: 4, level: 1 },
  { hz: 4530, rate: 2.1, pulses: 3, level: 0.6 },
  { hz: 5080, rate: 3.1, pulses: 3, level: 0.4 }
];
var CRICKET_PULSE = 0.036;
var OWL_HZ = 850;
var OWL_CALL = [
  { length: 0.7, level: 1, waver: false, gap: 3 },
  { length: 0.15, level: 0.6, waver: false, gap: 0.5 },
  { length: 1.1, level: 1, waver: true }
];
var owlGap = (r) => 18 + 24 * r;
var woodsNight = /* @__PURE__ */ loop({
  id: "woods-night",
  title: "Night in the woods",
  category: "nature",
  description: "The woods after dark: crickets chirping near and far, and an owl hooting once in a while.",
  params: [
    { name: "density", title: "Density", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 },
    { name: "owl", title: "Owl", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.06);
    out.connect(dest);
    const sources = [];
    const rnd = seeded(241);
    const chirpers = CRICKETS.map((c) => ({ c, ...tone(ctx, out, t, sources, "sine", c.hz), next: t + rnd() / c.rate }));
    const owl = tone(ctx, out, t, sources, "sine", OWL_HZ);
    const breath = tone(ctx, out, t, sources, "triangle", OWL_HZ);
    let nextOwl = t + 5;
    let hoots = 0;
    const hoot = (at, length, peak, waver) => {
      for (const [v, k] of [[owl, 1], [breath, 0.25]]) {
        v.osc.frequency.setTargetAtTime(OWL_HZ * 1.04, at, 0.02);
        v.osc.frequency.setTargetAtTime(OWL_HZ * 0.94, at + length * 0.5, length * 0.4);
        if (waver) {
          for (let i = 0; i * 0.07 < length; i++) v.g.gain.setTargetAtTime(peak * k * (i % 2 === 0 ? 1 : 0.45), at + i * 0.07, 0.02);
        } else v.g.gain.setTargetAtTime(peak * k, at, 0.04);
        v.g.gain.setTargetAtTime(0, at + length, 0.06);
      }
    };
    return driven(out, sources, t, initial, () => {
    }, (v, from, to) => {
      const density = num(v, "density");
      for (const w of chirpers) {
        if (w.next < from) w.next = from;
        while (w.next < to) {
          const peak = 0.16 * w.c.level * (0.4 + 0.6 * density) * (0.8 + 0.4 * rnd());
          for (let i = 0; i < w.c.pulses; i++) {
            const at = w.next + i * CRICKET_PULSE;
            w.g.gain.setTargetAtTime(peak * (0.6 + 0.4 * (i + 1) / w.c.pulses), at, 3e-3);
            w.g.gain.setTargetAtTime(0, at + 0.018, 3e-3);
          }
          w.next += (0.9 + 0.2 * rnd()) / w.c.rate + (rnd() < 0.05 ? 1 + 2 * rnd() : 0);
        }
      }
      if (nextOwl < from) nextOwl = from;
      while (nextOwl < to) {
        const h = OWL_CALL[hoots++ % OWL_CALL.length];
        const peak = num(v, "owl") * 0.34 * h.level;
        if (peak > 0) hoot(nextOwl, h.length, peak, h.waver);
        nextOwl += h.gap ?? owlGap(rnd());
      }
    });
  }
});
var cityMurmur = /* @__PURE__ */ loop({
  id: "city-murmur",
  title: "City murmur",
  category: "nature",
  description: "A town heard from above: a low, steady hum of far streets that swells and settles, fuller the denser the town.",
  params: [{ name: "density", title: "Density", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 }, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.05);
    out.connect(dest);
    const sources = [];
    const humLp = filter(ctx, "lowpass", 260, 0.6);
    const hum = noiseBand(ctx, out, t, sources, [filter(ctx, "highpass", 60), humLp], 0.6);
    const streets = noiseBand(ctx, out, t, sources, [filter(ctx, "bandpass", 620, 0.7)], 0.15);
    const rnd = seeded(49431);
    let next = t;
    return driven(out, sources, t, initial, () => {
    }, (v, from, to) => {
      const density = num(v, "density");
      if (next < from) next = from;
      while (next < to) {
        hum.gain.setTargetAtTime((0.5 + 1.1 * density) * (0.8 + 0.4 * rnd()), next, 1.2);
        streets.gain.setTargetAtTime((0.08 + 0.3 * density) * (0.6 + 0.8 * rnd()), next, 1);
        humLp.frequency.setTargetAtTime(200 + 120 * rnd(), next, 1.4);
        next += 1.6;
      }
    });
  }
});

// sounds/designs/trains.ts
var CALL = {
  name: "call",
  title: "Call",
  kind: "choice",
  values: [
    { value: "departure", title: "Departure (two blasts)" },
    { value: "crossing", title: "Level crossing (one long)" },
    { value: "tunnel", title: "Tunnel (one longer)" },
    { value: "player", title: "Player (one short)" }
  ],
  default: "departure"
};
function hornPattern(kind, call) {
  if (kind === "whistle") {
    if (call === "departure") return [[0, 0.35, 1], [0.5, 0.9, 1]];
    if (call === "crossing") return [[0, 1.1, 1]];
    if (call === "tunnel") return [[0, 1.4, 1]];
    return [[0, 0.8, 1]];
  }
  if (call === "departure") return [[0, 0.3, 1.26], [0.36, 0.45, 1]];
  if (call === "crossing") return [[0, 1, 1]];
  if (call === "tunnel") return [[0, 1.3, 1]];
  return [[0, 0.6, 1]];
}
var locoHorn = /* @__PURE__ */ oneShot({
  id: "loco-horn",
  title: "Locomotive horn",
  category: "trains",
  description: "A diesel's, an electric's or a multiple unit's two-tone air horn: leaving a platform, before a crossing or a tunnel, or on the player's Horn.",
  params: [
    { name: "pitch", title: "Pitch", kind: "number", min: 150, max: 500, step: 5, default: 300, unit: "Hz" },
    CALL,
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level"));
    out.connect(dest);
    const sources = [];
    let end = t;
    for (const [offset, length, factor] of hornPattern("horn", choice(v, "call"))) {
      const at = t + offset;
      const pitch = num(v, "pitch") * factor;
      const env = gain(ctx);
      const lp = filter(ctx, "lowpass", 2400);
      lp.connect(env).connect(out);
      [1, 1.25, 1.5].forEach((ratio, i) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = pitch * ratio;
        osc.detune.value = (i - 1) * 6;
        const g = gain(ctx, 0.11);
        osc.connect(g).connect(lp);
        osc.start(at);
        osc.stop(at + length + 0.2);
        sources.push(osc);
      });
      envelope(env.gain, at, 1, 0.03, length, 0.12);
      end = Math.max(end, at + length + 0.4);
    }
    return voiceOf(out, sources, end);
  }
});
var WHISTLE_PIPES = [
  [0.357, 0.077],
  [1, 0.095],
  [1.438, 0.095],
  [1.727, 0.146]
];
var steamWhistle = /* @__PURE__ */ oneShot({
  id: "steam-whistle",
  title: "Steam whistle",
  category: "trains",
  description: "A steam locomotive's whistle, played where another locomotive would sound its horn.",
  params: [
    { name: "pitch", title: "Pitch", kind: "number", min: 400, max: 1100, step: 10, default: 700, unit: "Hz" },
    CALL,
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level"));
    out.connect(dest);
    const sources = [];
    let end = t;
    for (const [offset, length, factor] of hornPattern("whistle", choice(v, "call"))) {
      const at = t + offset;
      const pitch = num(v, "pitch") * factor;
      const env = gain(ctx);
      env.connect(out);
      const pipes = WHISTLE_PIPES;
      for (const [ratio, level] of pipes) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(pitch * ratio * 0.92, at);
        osc.frequency.exponentialRampToValueAtTime(pitch * ratio, at + 0.12);
        const g = gain(ctx, level);
        osc.connect(g).connect(env);
        osc.start(at);
        osc.stop(at + length + 0.35);
        sources.push(osc);
      }
      const hiss = noiseSource(ctx, true);
      const bp = filter(ctx, "bandpass", pitch * 1.2, 5);
      const hg = gain(ctx, 0.35);
      hiss.connect(bp).connect(hg).connect(env);
      hiss.start(at);
      hiss.stop(at + length + 0.35);
      sources.push(hiss);
      envelope(env.gain, at, 1, 0.08, length, 0.25);
      end = Math.max(end, at + length + 0.4);
    }
    return voiceOf(out, sources, end);
  }
});
function chuffLevel(intensity) {
  return 0.3 + 0.7 * Math.min(1, Math.max(0, intensity));
}
var steamChuff = /* @__PURE__ */ loop({
  id: "steam-chuff",
  title: "Steam exhaust beat",
  category: "trains",
  description: "A running steam locomotive's exhaust: one burst of steam per beat, at the rate its speed gives and as strong as it works.",
  params: [
    { name: "rate", title: "Beats per second", kind: "number", min: 0, max: 12, step: 0.1, default: 4, unit: "/s" },
    { name: "intensity", title: "Effort", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level"));
    out.connect(dest);
    const pulse = gain(ctx);
    const bp = filter(ctx, "bandpass", 650, 0.9);
    const lp = filter(ctx, "lowpass", 2600);
    const src = noiseSource(ctx, true);
    src.connect(bp).connect(lp).connect(pulse).connect(out);
    src.start(t);
    const base = voiceOf(out, [src], Infinity);
    let v = initial;
    let next = t;
    let beat = 0;
    return {
      endsAt: Infinity,
      stop: (at) => base.stop(at),
      set(values) {
        v = values;
      },
      tick(now, horizon) {
        const rate = num(v, "rate");
        if (rate <= 0) {
          next = now;
          return;
        }
        if (next < now) next = now;
        const level = chuffLevel(num(v, "intensity"));
        while (next < now + horizon) {
          const accent = beat % 4 === 0 ? 1 : 0.78;
          strike(pulse.gain, next, 0.9 * level * accent, Math.min(0.22, 0.75 / rate));
          next += 1 / rate;
          beat++;
        }
      }
    };
  }
});
var BELL_PARTIALS = [
  // ring: seconds to fall 60 dB
  { ratio: 0.566, level: 0.13, ring: 3.2 },
  { ratio: 1, level: 1, ring: 2.8 },
  { ratio: 1.0038, level: 0.45, ring: 2.8 },
  { ratio: 1.512, level: 0.6, ring: 2.2 },
  { ratio: 2.083, level: 0.06, ring: 1.2 },
  { ratio: 3.078, level: 0.03, ring: 0.9 }
];
function bellGap(n, interval, uneven) {
  return interval * (n % 2 === 0 ? 1 - uneven : 1 + uneven);
}
var crossingBell = /* @__PURE__ */ loop({
  id: "crossing-bell",
  title: "Level crossing bell",
  category: "trains",
  description: "A level crossing's electric bell, ringing for as long as its lamps blink.",
  params: [
    { name: "pitch", title: "Pitch", kind: "number", min: 600, max: 2400, step: 10, default: 1590, unit: "Hz" },
    { name: "interval", title: "Strike every", kind: "number", min: 0.15, max: 1.2, step: 0.01, default: 0.49, unit: "s" },
    { name: "uneven", title: "Uneven strokes", kind: "number", min: 0, max: 0.3, step: 5e-3, default: 0.085 },
    { name: "ring", title: "Ring", kind: "number", min: 0.2, max: 2, step: 0.05, default: 1 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.22);
    out.connect(dest);
    const sources = [];
    const tones = BELL_PARTIALS.map((p) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = num(initial, "pitch") * p.ratio;
      const g = gain(ctx);
      osc.connect(g).connect(out);
      osc.start(t);
      sources.push(osc);
      return { osc, g, p };
    });
    const click = noiseSource(ctx, true);
    const hp = filter(ctx, "highpass", 3e3);
    const cg = gain(ctx);
    click.connect(hp).connect(cg).connect(out);
    click.start(t);
    sources.push(click);
    const base = voiceOf(out, sources, Infinity);
    let v = initial;
    let next = t;
    let n = 0;
    let stopped = false;
    return {
      endsAt: Infinity,
      stop(at) {
        stopped = true;
        base.stop(at);
      },
      set(values) {
        v = values;
      },
      tick(now, horizon) {
        if (stopped) return;
        if (next < now) next = now;
        while (next < now + horizon) {
          const ring = num(v, "ring");
          for (const { osc, g, p } of tones) {
            osc.frequency.setValueAtTime(num(v, "pitch") * p.ratio, next);
            g.gain.setTargetAtTime(p.level, next, 15e-4);
            g.gain.setTargetAtTime(0, next + 6e-3, p.ring * ring / 6.9);
          }
          cg.gain.setTargetAtTime(0.25, next, 5e-4);
          cg.gain.setTargetAtTime(0, next + 2e-3, 6e-3);
          next += bellGap(n, num(v, "interval"), num(v, "uneven"));
          n++;
        }
      }
    };
  }
});
var TRAM_BELL_PARTIALS = [
  { freq: 1565, level: 0.56, decay: 0.9 },
  { freq: 3647, level: 0.25, decay: 0.45 },
  { freq: 6230, level: 1, decay: 0.4 },
  { freq: 9295, level: 0.71, decay: 0.28 },
  { freq: 12452, level: 0.13, decay: 0.16 }
];
var TRAM_BELL_STRIKES = 50;
function tramBellPresses(call) {
  if (call === "warning") return [[0, 2.8]];
  return [
    [0, 0.27],
    [0.51, 0.29]
  ];
}
var tramBell = /* @__PURE__ */ oneShot({
  id: "tram-bell",
  title: "Tram bell",
  category: "trains",
  description: "The bell of a Czech Tatra tram: two short rings before it leaves a stop, or one long ring as a warning.",
  params: [
    {
      name: "call",
      title: "Call",
      kind: "choice",
      values: [
        { value: "departure", title: "Departure (two short rings)" },
        { value: "warning", title: "Warning (one long ring)" }
      ],
      default: "departure"
    },
    LEVEL
  ],
  play(ctx, dest, t, v) {
    const out = gain(ctx, num(v, "level") * 0.128);
    out.connect(dest);
    const presses = tramBellPresses(choice(v, "call"));
    const end = presses[presses.length - 1];
    const stopAt = t + end[0] + end[1] + 5 * Math.max(...TRAM_BELL_PARTIALS.map((p) => p.decay));
    const sources = [];
    const hammer = ctx.createOscillator();
    hammer.type = "sawtooth";
    hammer.frequency.value = TRAM_BELL_STRIKES;
    const depth = gain(ctx);
    hammer.connect(depth);
    hammer.start(t);
    hammer.stop(stopAt);
    sources.push(hammer);
    const ring = gain(ctx, 0.8);
    ring.connect(out);
    depth.connect(ring.gain);
    const tick = noiseSource(ctx, true);
    const hp = filter(ctx, "highpass", 4e3);
    const tickG = gain(ctx);
    tick.connect(hp).connect(tickG).connect(out);
    depth.connect(tickG.gain);
    tick.start(t);
    tick.stop(stopAt);
    sources.push(tick);
    const partials = TRAM_BELL_PARTIALS.map((p) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = p.freq;
      const g = gain(ctx);
      osc.connect(g).connect(ring);
      osc.start(t);
      osc.stop(stopAt);
      sources.push(osc);
      return { g, p };
    });
    for (const [offset, length] of presses) {
      const a = t + offset;
      const b = a + length;
      for (const { g, p } of partials) {
        g.gain.setTargetAtTime(p.level, a, 0.03);
        g.gain.setTargetAtTime(0, b, p.decay);
      }
      depth.gain.setTargetAtTime(0.2, a, 0.01);
      depth.gain.setTargetAtTime(0, b, 5e-3);
    }
    return voiceOf(out, sources, stopAt);
  }
});

// sounds/designs/electric.ts
var SPEED3 = { name: "speed", title: "Speed", kind: "number", min: 0, max: 1, step: 0.01, default: 0.5 };
var LOAD4 = { name: "load", title: "Pull", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
var WHEEL = 1.25;
var GEAR_TEETH = 79;
function gearMesh(v) {
  return v / (Math.PI * WHEEL) * GEAR_TEETH;
}
var GLIDE2 = 0.25;
var NOTCH_BELOW = 0.66;
var CONVERTER_TONES = [
  { freq: 1180, level: 1 },
  { freq: 1830, level: 0.7 },
  { freq: 2420, level: 0.8 },
  { freq: 2750, level: 0.5 },
  { freq: 3070, level: 0.4 }
];
var AUX_TONE = 620;
var CONVERTER_RISE = 0.08;
var CONVERTER_RISE_AT = 0.35;
var TOP_SPEED = { resistor: 33, converter: 44, shinkansen: 83 };
function glide2(param, value, at, tau = GLIDE2) {
  param.setTargetAtTime(value, at, tau);
}
function rolling(ctx, out, t, cutoff) {
  const src = noiseSource(ctx, true);
  const lp = filter(ctx, "lowpass", cutoff);
  const hp = filter(ctx, "highpass", 45);
  const g = gain(ctx);
  src.connect(hp).connect(lp).connect(g).connect(out);
  src.start(t);
  return { src, g };
}
function rollingLevel(speed) {
  return Math.pow(Math.max(0, speed), 1.3);
}
function running(out, sources, initial, update, events) {
  const base = voiceOf(out, sources, Infinity);
  let v = initial;
  let scheduled = -Infinity;
  let stopped = false;
  return {
    endsAt: Infinity,
    stop(at) {
      stopped = true;
      base.stop(at);
    },
    set(values) {
      v = values;
    },
    tick(now, horizon) {
      if (stopped) return;
      update(v, now);
      const from = Math.max(now, scheduled);
      if (events && from < now + horizon) events(v, from, now + horizon);
      scheduled = Math.max(scheduled, now + horizon);
    }
  };
}
var electricEngineResistor = /* @__PURE__ */ loop({
  id: "electric-engine-resistor",
  title: "Electric locomotive, resistor control",
  category: "trains",
  description: "An old DC electric locomotive: blowers, a compressor while it stands, gears whining with its speed and the controller clacking notch by notch as it pulls away.",
  params: [SPEED3, LOAD4, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.028);
    out.connect(dest);
    const sources = [];
    const fan = noiseSource(ctx, true);
    const fanLp = filter(ctx, "lowpass", 1400);
    const fanBlade = filter(ctx, "bandpass", 290, 4);
    const fanG = gain(ctx, 0.18);
    const bladeG = gain(ctx, 0.5);
    fan.connect(fanLp).connect(fanG).connect(out);
    fan.connect(fanBlade).connect(bladeG).connect(out);
    fan.start(t);
    sources.push(fan);
    const motor = gain(ctx);
    const notch = gain(ctx, 1);
    motor.connect(notch).connect(out);
    const tones = [
      [1, 0.5],
      [2, 0.22],
      [0.5, 0.18]
    ].map(([ratio, level]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const g = gain(ctx, level);
      osc.connect(g).connect(motor);
      osc.start(t);
      sources.push(osc);
      return { osc, ratio };
    });
    const brush = noiseSource(ctx, true);
    const brushBp = filter(ctx, "bandpass", 2400, 1.5);
    const brushG = gain(ctx, 0.25);
    brush.connect(brushBp).connect(brushG).connect(motor);
    brush.start(t);
    sources.push(brush);
    const comp = noiseSource(ctx, true);
    const compLp = filter(ctx, "lowpass", 180, 0.9);
    const compG = gain(ctx);
    comp.connect(compLp).connect(compG).connect(out);
    comp.start(t);
    sources.push(comp);
    const clack = noiseSource(ctx, true);
    const clackBp = filter(ctx, "bandpass", 2600, 2);
    const clackG = gain(ctx);
    clack.connect(clackBp).connect(clackG).connect(out);
    clack.start(t);
    sources.push(clack);
    const roll = rolling(ctx, out, t, 1800);
    sources.push(roll.src);
    const random = seeded(31);
    let nextNotch = t;
    let nextStroke = t;
    return running(
      out,
      sources,
      initial,
      (v, at) => {
        const speed = num(v, "speed");
        const ms = speed * TOP_SPEED.resistor;
        for (const { osc, ratio } of tones) glide2(osc.frequency, Math.max(1, gearMesh(ms) * ratio), at);
        glide2(motor.gain, (0.25 + 0.75 * num(v, "load")) * Math.min(1, ms / 6) * 2.4, at);
        glide2(roll.g.gain, rollingLevel(speed) * 0.9, at);
      },
      (v, from, to) => {
        const speed = num(v, "speed");
        if (speed <= 0) {
          if (nextStroke < from) nextStroke = from;
          while (nextStroke < to) {
            compG.gain.setTargetAtTime(2.2, nextStroke, 4e-3);
            compG.gain.setTargetAtTime(0, nextStroke + 0.015, 0.02);
            nextStroke += 1 / 12;
          }
        } else nextStroke = to;
        if (speed > 0 && speed < NOTCH_BELOW && num(v, "load") > 0.5) {
          if (nextNotch < from) nextNotch = from + 0.4;
          while (nextNotch < to) {
            clackG.gain.setTargetAtTime(1.6, nextNotch, 8e-4);
            clackG.gain.setTargetAtTime(0, nextNotch + 3e-3, 8e-3);
            notch.gain.setTargetAtTime(0.55, nextNotch, 0.01);
            notch.gain.setTargetAtTime(1, nextNotch + 0.04, 0.3);
            nextNotch += 1.1 + 0.3 * random();
          }
        } else nextNotch = to;
      }
    );
  }
});
var electricEngineConverter = /* @__PURE__ */ loop({
  id: "electric-engine-converter",
  title: "Electric train, three-phase",
  category: "trains",
  description: "A modern electric train or locomotive: the converters' cluster of high tones while it pulls, rising a little with its speed, over a steady hum.",
  params: [SPEED3, LOAD4, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.079);
    out.connect(dest);
    const sources = [];
    const converter = gain(ctx);
    converter.connect(out);
    const tones = CONVERTER_TONES.map((c, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.detune.value = (i - 2) * 3;
      const g = gain(ctx, c.level * 0.12);
      osc.connect(g).connect(converter);
      osc.start(t);
      sources.push(osc);
      return { osc, freq: c.freq };
    });
    const aux = ctx.createOscillator();
    aux.type = "sine";
    aux.frequency.value = AUX_TONE;
    const auxG = gain(ctx, 0.05);
    aux.connect(auxG).connect(out);
    aux.start(t);
    sources.push(aux);
    const gear = ctx.createOscillator();
    gear.type = "sine";
    const gearG = gain(ctx);
    gear.connect(gearG).connect(out);
    gear.start(t);
    sources.push(gear);
    const fan = noiseSource(ctx, true);
    const fanBp = filter(ctx, "bandpass", 1800, 0.5);
    const fanG = gain(ctx, 0.12);
    fan.connect(fanBp).connect(fanG).connect(out);
    fan.start(t);
    sources.push(fan);
    const roll = rolling(ctx, out, t, 2200);
    sources.push(roll.src);
    return running(out, sources, initial, (v, at) => {
      const speed = num(v, "speed");
      const ms = speed * TOP_SPEED.converter;
      const rise = 1 + CONVERTER_RISE * Math.min(1, speed / CONVERTER_RISE_AT);
      for (const { osc, freq } of tones) glide2(osc.frequency, freq * rise, at);
      const pulling = speed > 0 ? Math.min(1, num(v, "load") * 1.2) * Math.max(0.4, 1 - ms / 50) : 0;
      glide2(converter.gain, pulling, at);
      glide2(gear.frequency, Math.max(1, gearMesh(ms)), at);
      glide2(gearG.gain, 0.25 * Math.min(1, ms / 10), at);
      glide2(roll.g.gain, rollingLevel(speed) * 0.9, at);
    });
  }
});
var electricEngineShinkansen = /* @__PURE__ */ loop({
  id: "electric-engine-shinkansen",
  title: "Shinkansen",
  category: "trains",
  description: "A Japanese high-speed train: a soft inverter whine pulling out, the roar of the wind and the pantograph's hiss at speed.",
  params: [SPEED3, LOAD4, LEVEL],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.112);
    out.connect(dest);
    const sources = [];
    const whine = gain(ctx);
    whine.connect(out);
    const partials = [
      [1, 0.5],
      [1.5, 0.18],
      [2, 0.15]
    ].map(([ratio, level]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const g = gain(ctx, level);
      osc.connect(g).connect(whine);
      osc.start(t);
      sources.push(osc);
      return { osc, ratio };
    });
    const panto = noiseSource(ctx, true);
    const pantoHp = filter(ctx, "highpass", 2500);
    const pantoLp = filter(ctx, "lowpass", 9e3);
    const pantoG = gain(ctx);
    panto.connect(pantoHp).connect(pantoLp).connect(pantoG).connect(out);
    panto.start(t);
    sources.push(panto);
    const roll = rolling(ctx, out, t, 1200);
    sources.push(roll.src);
    return running(out, sources, initial, (v, at) => {
      const speed = num(v, "speed");
      const ms = speed * TOP_SPEED.shinkansen;
      const f = 420 + 24 * Math.min(ms, 45);
      for (const { osc, ratio } of partials) glide2(osc.frequency, f * ratio, at);
      const level = ms < 0.3 ? 0 : Math.min(1, ms / 3) * Math.max(0.15, 1 - ms / 70) * (0.5 + 0.5 * num(v, "load"));
      glide2(whine.gain, level * 0.6, at);
      glide2(pantoG.gain, Math.pow(speed, 3) * 0.5, at);
      glide2(roll.g.gain, rollingLevel(speed) * 1.6, at);
    });
  }
});

// sounds/designs/diesel.ts
var DIESEL_PROFILES = {
  railcar: {
    title: "Railcar (inline six)",
    cylinders: 6,
    strokes: 4,
    idleRpm: 600,
    maxRpm: 2e3,
    uneven: 0.4,
    pulse: 0.5,
    bright: [2e3, 3e3],
    body: [190, 1.4, 6],
    knock: [2300, 0.5],
    breath: 0.8,
    turbo: [2400, 5200, 0.012],
    fan: 0,
    rundown: 1.6,
    trim: 1.24
  },
  shunter: {
    title: "Shunter (medium-speed six)",
    cylinders: 6,
    strokes: 4,
    idleRpm: 420,
    maxRpm: 1250,
    uneven: 0.45,
    pulse: 0.55,
    bright: [1700, 2600],
    body: [120, 1.3, 7],
    knock: [1600, 0.45],
    breath: 0.9,
    turbo: [1800, 4200, 0.014],
    fan: 0,
    rundown: 2.6,
    trim: 1.26
  },
  mainline: {
    title: "Mainline (V12, turbocharged)",
    cylinders: 12,
    strokes: 4,
    idleRpm: 400,
    maxRpm: 1100,
    uneven: 0.35,
    pulse: 0.55,
    bright: [1800, 2800],
    body: [140, 1.2, 6],
    knock: [1500, 0.35],
    breath: 1,
    turbo: [1500, 3800, 0.03],
    fan: 0,
    rundown: 3.4,
    trim: 1
  },
  "two-stroke": {
    title: "Two-stroke (V16, turbocharged)",
    cylinders: 16,
    strokes: 2,
    idleRpm: 315,
    maxRpm: 904,
    uneven: 0.3,
    pulse: 0.6,
    bright: [2e3, 3e3],
    body: [170, 1.1, 5],
    knock: [1300, 0.25],
    breath: 1.1,
    turbo: [1200, 3400, 0.04],
    fan: 0,
    rundown: 4,
    trim: 0.84
  },
  bus: {
    title: "Bus (inline six, turbocharged)",
    cylinders: 6,
    strokes: 4,
    idleRpm: 600,
    maxRpm: 2200,
    uneven: 0.3,
    pulse: 0.55,
    bright: [1400, 2400],
    body: [180, 1.2, 5],
    knock: [2e3, 0.4],
    breath: 0.7,
    turbo: [2800, 6200, 0.01],
    fan: 0,
    rundown: 1.2,
    trim: 1.3
  },
  truck: {
    title: "Truck (air-cooled V8)",
    cylinders: 8,
    strokes: 4,
    idleRpm: 650,
    maxRpm: 2300,
    uneven: 0.5,
    pulse: 0.45,
    bright: [2400, 3400],
    body: [210, 1.5, 6],
    knock: [2500, 0.65],
    breath: 0.7,
    turbo: [0, 0, 0],
    fan: 0.25,
    rundown: 1.1,
    trim: 1.33
  }
};
function dieselProfile(engine) {
  return DIESEL_PROFILES[engine] ?? DIESEL_PROFILES.mainline;
}
var SIZE6 = { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 };
function sizeScale(size) {
  return 1.2 - 0.4 * size;
}
function dieselRpm(engine, size, rpm) {
  const p = dieselProfile(engine);
  return (p.idleRpm + (p.maxRpm - p.idleRpm) * rpm) * sizeScale(size);
}
function cycleRate(p, revs) {
  return revs / 60 / (p.strokes === 4 ? 2 : 1);
}
function dieselLevel(rpm, load) {
  return 0.35 + 0.3 * rpm + 0.35 * load;
}
var HARMONICS = 192;
var SAMPLES = 2048;
function cycleShape(p, decay, power) {
  const rnd = seeded(p.cylinders * 977 + p.idleRpm);
  const n = p.cylinders;
  const gap = 1 / n;
  const out = new Float64Array(SAMPLES);
  for (let c = 0; c < n; c++) {
    const strength = 1 - p.uneven * rnd();
    const at = c * gap + (rnd() - 0.5) * p.uneven * 0.15 * gap;
    for (let i = 0; i < SAMPLES; i++) {
      let dt = i / SAMPLES - at;
      dt -= Math.floor(dt);
      const rise = 1 - Math.exp(-dt / (0.04 * gap));
      out[i] += strength * rise * Math.exp(-dt / (decay * gap)) ** power;
    }
  }
  return out;
}
function cycleSeries(shape) {
  const real = new Float32Array(HARMONICS + 1);
  const imag = new Float32Array(HARMONICS + 1);
  let mean = 0;
  let peak = 0;
  for (const v of shape) {
    mean += v;
    peak = Math.max(peak, v);
  }
  mean /= shape.length;
  for (let k = 1; k <= HARMONICS; k++) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const a = 2 * Math.PI * k * i / SAMPLES;
      re += shape[i] * Math.cos(a);
      im += shape[i] * Math.sin(a);
    }
    real[k] = 2 * re / SAMPLES;
    imag[k] = 2 * im / SAMPLES;
  }
  return { real, imag, mean, peak };
}
var waveCache = /* @__PURE__ */ new WeakMap();
function wavesOf(ctx, p) {
  let byProfile = waveCache.get(ctx);
  if (!byProfile) {
    byProfile = /* @__PURE__ */ new Map();
    waveCache.set(ctx, byProfile);
  }
  let w = byProfile.get(p);
  if (!w) {
    const make = (decay, power) => {
      const s = cycleSeries(cycleShape(p, decay, power));
      const scale = 1 / Math.max(1e-6, s.peak - s.mean);
      const real = s.real.map((v) => v * scale);
      const imag = s.imag.map((v) => v * scale);
      return { wave: ctx.createPeriodicWave(real, imag, { disableNormalization: true }), mean: s.mean * scale };
    };
    const tone2 = make(p.pulse, 1);
    const knock2 = make(0.1, 1);
    const breath = make(0.8, 1);
    w = { tone: tone2.wave, knock: knock2.wave, breath: breath.wave, knockMean: knock2.mean, breathMean: breath.mean };
    byProfile.set(p, w);
  }
  return w;
}
var KNOCK_FLOOR = 0.35;
var BREATH_FLOOR = 0.8;
function buildEngine(ctx, into, t, p) {
  const w = wavesOf(ctx, p);
  const master = gain(ctx);
  master.connect(into);
  const dest = master;
  const tone2 = ctx.createOscillator();
  tone2.setPeriodicWave(w.tone);
  const toneGain = gain(ctx);
  const lp = filter(ctx, "lowpass", p.bright[0], 0.8);
  const body = filter(ctx, "peaking", p.body[0], p.body[1]);
  body.gain.value = p.body[2];
  const shelf = filter(ctx, "lowshelf", 160);
  shelf.gain.value = -12;
  tone2.connect(toneGain).connect(shelf).connect(body).connect(lp).connect(dest);
  const knockSrc = noiseSource(ctx, true);
  const knockBand = filter(ctx, "bandpass", p.knock[0], 0.9);
  const knockGate = gain(ctx);
  const knockLevel = gain(ctx);
  const knockOsc = ctx.createOscillator();
  knockOsc.setPeriodicWave(w.knock);
  const knockDepth = gain(ctx, 1);
  knockOsc.connect(knockDepth).connect(knockGate.gain);
  knockSrc.connect(knockBand).connect(knockGate).connect(knockLevel).connect(dest);
  const breathSrc = noiseSource(ctx, true);
  const breathLp = filter(ctx, "lowpass", 1200, 0.5);
  const breathGate = gain(ctx);
  const breathLevel = gain(ctx);
  const breathOsc = ctx.createOscillator();
  breathOsc.setPeriodicWave(w.breath);
  const breathDepth = gain(ctx, 1);
  breathOsc.connect(breathDepth).connect(breathGate.gain);
  breathSrc.connect(breathLp).connect(breathGate).connect(breathLevel).connect(dest);
  const turbo = ctx.createOscillator();
  turbo.type = "sine";
  const turboGain = gain(ctx);
  turbo.connect(turboGain).connect(dest);
  const fanSrc = noiseSource(ctx, true);
  const fanBand = filter(ctx, "bandpass", 900, 0.6);
  const fanGain = gain(ctx);
  fanSrc.connect(fanBand).connect(fanGain).connect(dest);
  const cyclers = [tone2, knockOsc, breathOsc];
  for (const o of cyclers) o.frequency.value = 0;
  tone2.start(t);
  knockOsc.start(t);
  breathOsc.start(t);
  turbo.start(t);
  knockSrc.start(t, 0);
  breathSrc.start(t, 0.61);
  fanSrc.start(t, 1.27);
  const driven2 = [
    ...cyclers.map((o) => o.frequency),
    toneGain.gain,
    lp.frequency,
    knockGate.gain,
    knockLevel.gain,
    knockBand.frequency,
    breathGate.gain,
    breathLevel.gain,
    breathLp.frequency,
    master.gain,
    turbo.frequency,
    turboGain.gain,
    fanGain.gain
  ];
  return {
    sources: [tone2, knockOsc, breathOsc, turbo, knockSrc, breathSrc, fanSrc],
    cancel(at) {
      for (const param of driven2) param.cancelScheduledValues(at);
    },
    drive(at, s, tau) {
      const idle = p.idleRpm;
      const turning = s.revs / idle;
      const speed = Math.min(1, turning);
      const rev01 = Math.max(0, Math.min(1, (s.revs - idle) / (p.maxRpm - idle)));
      const rate = cycleRate(p, s.revs);
      for (const o of cyclers) o.frequency.setTargetAtTime(rate, at, tau);
      const work = s.fire * (0.55 + 0.45 * s.load);
      toneGain.gain.setTargetAtTime(speed * (0.35 + 0.65 * s.fire) * (0.7 + 0.3 * rev01) * 0.4, at, tau);
      lp.frequency.setTargetAtTime(
        (0.45 + 0.55 * s.fire) * (p.bright[0] + (p.bright[1] - p.bright[0]) * Math.min(1, 0.5 * s.load + 0.5 * rev01)),
        at,
        tau
      );
      const k = p.knock[1] * s.fire * speed * (1 - 0.4 * s.load) * 0.5;
      knockGate.gain.setTargetAtTime(w.knockMean + KNOCK_FLOOR, at, tau);
      knockLevel.gain.setTargetAtTime(k, at, tau);
      knockBand.frequency.setTargetAtTime(p.knock[0] * (0.9 + 0.3 * rev01), at, tau);
      const b = p.breath * speed * (0.25 + 0.75 * work) * 0.6;
      breathGate.gain.setTargetAtTime(w.breathMean + BREATH_FLOOR, at, tau);
      breathLevel.gain.setTargetAtTime(b, at, tau);
      breathLp.frequency.setTargetAtTime(450 + 700 * rev01 + 350 * s.load, at, tau);
      master.gain.setTargetAtTime(dieselLevel(rev01, s.load) * p.trim, at, tau);
      const [tLo, tHi, tLevel] = p.turbo;
      turbo.frequency.setTargetAtTime(Math.max(1, tLo * 0.3 + (tHi - tLo * 0.3) * s.turbo), at, tau);
      turboGain.gain.setTargetAtTime(tLevel * Math.min(1, s.turbo * 1.6), at, tau);
      fanGain.gain.setTargetAtTime(p.fan * speed * (0.4 + 0.6 * rev01) * 0.3, at, tau);
    }
  };
}
function turboSpeed(rpm, load) {
  return 0.25 + 0.45 * rpm + 0.3 * load * (0.4 + 0.6 * rpm);
}
var DIESEL_TRIM = 0.138;
var STATE = {
  name: "state",
  title: "State",
  kind: "choice",
  values: [
    { value: "run", title: "Running" },
    { value: "start", title: "Starting" },
    { value: "stop", title: "Stopping" },
    { value: "off", title: "Off" }
  ],
  default: "run"
};
function dieselRuns(state) {
  return state === "run" || state === "start";
}
var COUGHING = 0.5;
function dieselStartTimes(_engine) {
  const catches = COUGHING;
  return { catches, idles: catches + 1.8 };
}
function dieselStopTimes(engine) {
  const p = dieselProfile(engine);
  const cut = 0.3;
  const still = cut + p.rundown;
  return { cut, still, ends: still + Math.max(0.6, p.turbo[2] > 0 ? p.rundown * 0.8 : 0.6) };
}
function playStart(engine, kind, p, idle, t) {
  const coughRevs = Math.min(220, idle * 0.45);
  const { catches } = dieselStartTimes(kind);
  const rnd = seeded(p.cylinders * 31 + p.idleRpm);
  const coughs = 6;
  for (let i = 0; i < coughs; i++) {
    const at = t + i * COUGHING / coughs;
    const fire = i % 2 === 0 ? 0.3 + 0.5 * rnd() : 0.05;
    engine.drive(at, { revs: coughRevs * (1 + i * 0.12), load: 0.3, fire, turbo: 0 }, 0.03);
  }
  engine.drive(t + catches, { revs: idle * 1.45, load: 0.6, fire: 1, turbo: 0.3 }, 0.22);
  engine.drive(t + catches + 0.8, { revs: idle, load: 0.1, fire: 1, turbo: turboSpeed(0, 0.1) }, 0.4);
}
function playStop(ctx, out, engine, kind, p, idle, t) {
  const { cut, still, ends } = dieselStopTimes(kind);
  engine.drive(t, { revs: idle, load: 0.1, fire: 1, turbo: turboSpeed(0, 0.1) }, 0.1);
  engine.drive(t + cut, { revs: idle * 0.55, load: 0, fire: 0, turbo: turboSpeed(0, 0.1) }, p.rundown * 0.25);
  engine.drive(t + cut + p.rundown * 0.45, { revs: 0, load: 0, fire: 0, turbo: 0 }, p.rundown * 0.22);
  engine.drive(t + still, { revs: 0, load: 0, fire: 0, turbo: 0 }, (ends - still) / 3);
  const thud2 = noiseSource(ctx, false);
  const lp = filter(ctx, "lowpass", 180, 1.5);
  const tg = gain(ctx);
  thud2.connect(lp).connect(tg).connect(out);
  tg.gain.setValueAtTime(0, t + still - 0.1);
  tg.gain.linearRampToValueAtTime(0.9, t + still - 0.09);
  tg.gain.setTargetAtTime(0, t + still - 0.08, 0.06);
  thud2.start(t + still - 0.1, 0.9);
  thud2.stop(t + still + 0.4);
  return thud2;
}
var ENGINE_WORDS = {
  railcar: "A diesel railcar's or DMU's underfloor inline six",
  shunter: "A shunting locomotive's medium-speed six",
  mainline: "A mainline diesel locomotive's turbocharged V12",
  "two-stroke": "A big two-stroke V16 locomotive engine, the EMD kind",
  bus: "A city bus's turbocharged inline six, muffled",
  truck: "A truck's air-cooled V8, open and clattering, with its fan"
};
function dieselEngineOf(kind) {
  const p = DIESEL_PROFILES[kind];
  return loop({
    id: `diesel-engine-${kind}`,
    title: `Diesel engine: ${p.title}`,
    category: "trains",
    description: `${ENGINE_WORDS[kind]}: idling and revving with the speed (\`rpm\`), growling and knocking harder as it works (\`load\`). \`state\` starts it (it coughs, catches and settles to idle) and shuts it down (it runs down and rocks to a stop).`,
    params: [
      { name: "rpm", title: "Revs", kind: "number", min: 0, max: 1, step: 0.05, default: 0.4 },
      { name: "load", title: "Effort", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
      SIZE6,
      STATE,
      LEVEL
    ],
    start(ctx, dest, t, initial) {
      const out = gain(ctx, num(initial, "level") * DIESEL_TRIM);
      out.connect(dest);
      const engine = buildEngine(ctx, out, t, p);
      const sources = [...engine.sources];
      const base = voiceOf(out, sources, Infinity);
      const rnd = seeded(53733);
      let v = initial;
      let phase = "off";
      let until = t;
      let endsAt = Infinity;
      let next = t;
      let stopped = false;
      const idle = () => dieselRpm(kind, num(v, "size"), 0);
      const apply = (at, wobble, tau) => {
        const rpm = num(v, "rpm");
        const load = num(v, "load");
        engine.drive(at, { revs: dieselRpm(kind, num(v, "size"), rpm) * wobble, load, fire: 1, turbo: turboSpeed(rpm, load) }, tau);
      };
      const begin = (at) => {
        engine.cancel(at);
        playStart(engine, kind, p, idle(), at);
        phase = "starting";
        until = at + dieselStartTimes(kind).idles;
        endsAt = Infinity;
      };
      const end = (at) => {
        engine.cancel(at);
        sources.push(playStop(ctx, out, engine, kind, p, idle(), at));
        phase = "stopping";
        until = at + dieselStopTimes(kind).ends;
        endsAt = until;
      };
      const first = choice(initial, "state");
      if (first === "run") {
        phase = "running";
        apply(t, 1, 0.01);
        next = t + 0.3;
      } else if (first === "start") {
        begin(t);
      } else {
        phase = "off";
        engine.drive(t, { revs: 0, load: 0, fire: 0, turbo: 0 }, 0.01);
        endsAt = t;
      }
      return {
        get endsAt() {
          return endsAt;
        },
        stop(at) {
          stopped = true;
          base.stop(at);
        },
        set(values) {
          v = values;
        },
        tick(now, horizon) {
          if (stopped) return;
          const runs = phase === "starting" || phase === "running";
          if (dieselRuns(choice(v, "state")) !== runs) {
            if (runs) end(now);
            else begin(now);
          }
          if (phase === "stopping" && now >= until) phase = "off";
          if (phase === "starting" && until < now + horizon) {
            phase = "running";
            next = until;
          }
          if (phase !== "running") return;
          if (next < now) next = now;
          while (next < now + horizon) {
            apply(next, 0.99 + 0.02 * rnd(), 0.35);
            next += 0.3;
          }
        }
      };
    }
  });
}
var dieselEngineRailcar = /* @__PURE__ */ dieselEngineOf("railcar");
var dieselEngineShunter = /* @__PURE__ */ dieselEngineOf("shunter");
var dieselEngineMainline = /* @__PURE__ */ dieselEngineOf("mainline");
var dieselEngineTwoStroke = /* @__PURE__ */ dieselEngineOf("two-stroke");
var dieselEngineBus = /* @__PURE__ */ dieselEngineOf("bus");
var dieselEngineTruck = /* @__PURE__ */ dieselEngineOf("truck");

// sounds/designs/nature.ts
var BIRD_CALLS = ["chirps", "whistle", "trill"];
function birdGap(density, birds, r) {
  return (2 + 6 * r) / (0.15 + 1.2 * birds * (0.3 + 0.7 * density));
}
var woods = /* @__PURE__ */ loop({
  id: "woods",
  title: "Woods",
  category: "nature",
  description: "A forest around the listener: leaves rustling softly in the wind, and now and then a bird chirping, whistling or trilling somewhere among the trees.",
  params: [
    { name: "density", title: "Density", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 },
    { name: "birds", title: "Birds", kind: "number", min: 0, max: 1, step: 0.05, default: 0.6 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * 0.24);
    out.connect(dest);
    const air = noiseSource(ctx, true);
    const leaves = filter(ctx, "bandpass", 3200, 0.5);
    const leavesSoft = filter(ctx, "lowpass", 6500, 0.5);
    const leavesGain = gain(ctx, 0.04);
    const wind = filter(ctx, "lowpass", 300, 0.6);
    const windGain = gain(ctx, 0.05);
    air.connect(leaves).connect(leavesSoft).connect(leavesGain).connect(out);
    air.connect(wind).connect(windGain).connect(out);
    air.start(t);
    const base = voiceOf(out, [air], Infinity);
    const rnd = seeded(45525);
    let v = initial;
    let nextGust = t;
    let nextBird = t + 0.8;
    let stopped = false;
    const flock = Array.from({ length: 5 }, () => ({ pitch: 2200 + rnd() * 2800, level: 0.25 + 0.75 * rnd(), call: BIRD_CALLS[Math.floor(rnd() * BIRD_CALLS.length)] }));
    const note = (at, from, to, length, peak) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + length);
      const g = gain(ctx);
      osc.connect(g).connect(out);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(peak, at + Math.min(0.015, length / 3));
      g.gain.linearRampToValueAtTime(0, at + length);
      osc.start(at);
      osc.stop(at + length + 0.02);
    };
    const call = (at, bird, loud) => {
      const p = bird.pitch * (0.95 + 0.1 * rnd());
      const peak = 0.05 * bird.level * loud;
      if (bird.call === "chirps") {
        const n = 2 + Math.floor(rnd() * 4);
        for (let i = 0; i < n; i++) note(at + i * (0.09 + 0.05 * rnd()), p * 1.25, p * 0.85, 0.05 + 0.03 * rnd(), peak);
      } else if (bird.call === "whistle") {
        const len = 0.18 + 0.12 * rnd();
        const second = rnd() < 0.5 ? 0.84 : 1.19;
        note(at, p * 0.6, p * 0.62, len, peak * 0.8);
        note(at + len + 0.06, p * 0.6 * second, p * 0.6 * second * 0.98, len * 1.2, peak * 0.8);
      } else {
        const n = 8 + Math.floor(rnd() * 8);
        for (let i = 0; i < n; i++) {
          const f = p * (i % 2 === 0 ? 1 : 1.12);
          note(at + i * 0.045, f, f * 0.97, 0.035, peak * (0.6 + 0.4 * (1 - i / n)));
        }
      }
    };
    return {
      endsAt: Infinity,
      stop(at) {
        stopped = true;
        base.stop(at);
      },
      set(values) {
        v = values;
      },
      tick(now, horizon) {
        if (stopped) return;
        if (nextGust < now) nextGust = now;
        if (nextBird < now) nextBird = now;
        const density = num(v, "density");
        while (nextGust < now + horizon) {
          const gust = 0.5 + rnd();
          leavesGain.gain.setTargetAtTime((0.02 + 0.05 * density) * gust, nextGust, 0.8);
          windGain.gain.setTargetAtTime((0.03 + 0.03 * density) * (0.6 + 0.8 * rnd()), nextGust, 1);
          leaves.frequency.setTargetAtTime(2600 + 1400 * rnd(), nextGust, 0.8);
          nextGust += 1.2;
        }
        while (nextBird < now + horizon) {
          const birds = num(v, "birds");
          if (birds > 0) call(nextBird, flock[Math.floor(rnd() * flock.length)], 0.5 + 0.5 * density);
          nextBird += birdGap(density, birds, rnd());
        }
      }
    };
  }
});

// sounds/designs/water.ts
var WATER_TRIM = {
  "river-rapids": 0.12,
  waterfall: 0.14,
  "spring-fountain": 0.15,
  "sea-surf": 0.25
};
function waterLoop(ctx, out, sources, t, initial, seed, step, wander, gap, event) {
  const base = voiceOf(out, sources, Infinity);
  const rnd = seeded(seed);
  let v = initial;
  let nextWander = t;
  let nextEvent = t;
  let stopped = false;
  void ctx;
  return {
    endsAt: Infinity,
    stop(at) {
      stopped = true;
      base.stop(at);
    },
    set(values) {
      v = values;
    },
    tick(now, horizon) {
      if (stopped) return;
      if (nextWander < now) nextWander = now;
      if (nextEvent < now) nextEvent = now;
      while (nextWander < now + horizon) {
        wander(nextWander, v, rnd);
        nextWander += step;
      }
      while (nextEvent < now + horizon) {
        event(nextEvent, v, rnd);
        nextEvent += gap(v, rnd);
      }
    }
  };
}
var riverRapids = /* @__PURE__ */ loop({
  id: "river-rapids",
  title: "River rapids",
  category: "water",
  description: "A river running fast over rocks: a rushing bed of water with bubbles and gurgles on top, stronger the steeper and wider the rapid.",
  params: [
    { name: "strength", title: "Strength", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * WATER_TRIM["river-rapids"]);
    out.connect(dest);
    const bed = noiseSource(ctx, true);
    const low = filter(ctx, "bandpass", 500, 0.7);
    const high = filter(ctx, "bandpass", 1800, 1.1);
    const lowGain = gain(ctx, 0.5);
    const highGain = gain(ctx, 0.22);
    const soften = filter(ctx, "lowpass", 2600, 0.5);
    soften.connect(out);
    bed.connect(low).connect(lowGain).connect(soften);
    bed.connect(high).connect(highGain).connect(soften);
    bed.start(t);
    return waterLoop(
      ctx,
      out,
      [bed],
      t,
      initial,
      20907,
      0.12,
      (at, v, rnd) => {
        const s = num(v, "strength");
        low.frequency.setTargetAtTime(380 + rnd() * 380, at, 0.08);
        high.frequency.setTargetAtTime(1300 + rnd() * 1300, at, 0.06);
        lowGain.gain.setTargetAtTime((0.35 + 0.35 * s) * (0.8 + 0.4 * rnd()), at, 0.1);
        highGain.gain.setTargetAtTime((0.12 + 0.2 * s) * (0.6 + 0.8 * rnd()), at, 0.05);
      },
      // more bubbles the stronger the rapid
      (v, rnd) => (0.03 + rnd() * 0.12) / (0.5 + num(v, "strength")),
      (at, v, rnd) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        const f = 350 + rnd() * 900;
        osc.frequency.setValueAtTime(f, at);
        osc.frequency.exponentialRampToValueAtTime(f * (1.6 + rnd()), at + 0.04);
        const g = gain(ctx);
        osc.connect(g).connect(out);
        strike(g.gain, at, (0.04 + 0.08 * rnd()) * (0.5 + num(v, "strength")), 0.05 + rnd() * 0.04);
        osc.start(at);
        osc.stop(at + 0.12);
      }
    );
  }
});
var waterfall = /* @__PURE__ */ loop({
  id: "waterfall",
  title: "Waterfall",
  category: "water",
  description: "Water falling over a lip into a pool: a steady roar, deeper and louder the bigger the fall, with a hiss of spray.",
  params: [
    { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * WATER_TRIM["waterfall"]);
    out.connect(dest);
    const roar = noiseSource(ctx, true);
    const body = filter(ctx, "lowpass", 900, 0.5);
    const bodyGain = gain(ctx, 0.6);
    const spray = filter(ctx, "bandpass", 3200, 0.8);
    const sprayGain = gain(ctx, 0.08);
    const spraySoft = filter(ctx, "lowpass", 5e3, 0.5);
    const thunder = filter(ctx, "lowpass", 180, 0.7);
    const thunderGain = gain(ctx, 0.5);
    roar.connect(body).connect(bodyGain).connect(out);
    roar.connect(spray).connect(spraySoft).connect(sprayGain).connect(out);
    roar.connect(thunder).connect(thunderGain).connect(out);
    roar.start(t);
    return waterLoop(
      ctx,
      out,
      [roar],
      t,
      initial,
      64017,
      0.25,
      (at, v, rnd) => {
        const s = num(v, "size");
        body.frequency.setTargetAtTime((1100 - 600 * s) * (0.9 + 0.2 * rnd()), at, 0.2);
        bodyGain.gain.setTargetAtTime((0.45 + 0.35 * s) * (0.9 + 0.2 * rnd()), at, 0.2);
        thunderGain.gain.setTargetAtTime((0.15 + 0.9 * s) * (0.85 + 0.3 * rnd()), at, 0.25);
        sprayGain.gain.setTargetAtTime((0.05 + 0.05 * s) * (0.8 + 0.4 * rnd()), at, 0.1);
      },
      () => 1,
      () => {
      }
    );
  }
});
var springFountain = /* @__PURE__ */ loop({
  id: "spring-fountain",
  title: "Spring fountain",
  category: "water",
  description: "A spring, which the game draws as a fountain: jets splashing back into a basin, a bright patter of droplets over a soft hiss.",
  params: [
    { name: "size", title: "Size", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * WATER_TRIM["spring-fountain"]);
    out.connect(dest);
    const hiss = noiseSource(ctx, true);
    const jet2 = filter(ctx, "highpass", 2500, 0.6);
    const jetGain = gain(ctx, 0.08);
    const basin = filter(ctx, "bandpass", 1100, 0.9);
    const basinGain = gain(ctx, 0.25);
    hiss.connect(jet2).connect(jetGain).connect(out);
    hiss.connect(basin).connect(basinGain).connect(out);
    hiss.start(t);
    const drops = noiseSource(ctx, true);
    const dropFilter = filter(ctx, "bandpass", 3e3, 3);
    const dropGain = gain(ctx);
    drops.connect(dropFilter).connect(dropGain).connect(out);
    drops.start(t);
    return waterLoop(
      ctx,
      out,
      [hiss, drops],
      t,
      initial,
      61680,
      0.15,
      (at, v, rnd) => {
        const s = num(v, "size");
        basin.frequency.setTargetAtTime(900 + rnd() * 500, at, 0.1);
        basinGain.gain.setTargetAtTime((0.15 + 0.2 * s) * (0.8 + 0.4 * rnd()), at, 0.08);
        jetGain.gain.setTargetAtTime((0.05 + 0.06 * s) * (0.85 + 0.3 * rnd()), at, 0.1);
      },
      (v, rnd) => (0.012 + rnd() * 0.04) / (0.6 + num(v, "size")),
      (at, v, rnd) => {
        dropFilter.frequency.setValueAtTime(1800 + rnd() * 4200, at);
        strike(dropGain.gain, at, (0.15 + 0.35 * rnd()) * (0.6 + 0.6 * num(v, "size")), 0.012 + rnd() * 0.02);
      }
    );
  }
});
var seaSurf = /* @__PURE__ */ loop({
  id: "sea-surf",
  title: "Sea surf",
  category: "water",
  description: "The sea on the shore: a steady wash that slowly swells and settles, fuller the stronger.",
  params: [
    { name: "strength", title: "Strength", kind: "number", min: 0, max: 1, step: 0.05, default: 0.5 },
    LEVEL
  ],
  start(ctx, dest, t, initial) {
    const out = gain(ctx, num(initial, "level") * WATER_TRIM["sea-surf"]);
    out.connect(dest);
    const sea = noiseSource(ctx, true);
    const rush = filter(ctx, "lowpass", 700, 0.5);
    const rushGain = gain(ctx, 0.3);
    const hiss = filter(ctx, "bandpass", 2400, 0.6);
    const hissGain = gain(ctx, 0.05);
    sea.connect(rush).connect(rushGain).connect(out);
    sea.connect(hiss).connect(hissGain).connect(out);
    sea.start(t);
    return waterLoop(
      ctx,
      out,
      [sea],
      t,
      initial,
      24133,
      0.7,
      (at, v, rnd) => {
        const s = num(v, "strength");
        rush.frequency.setTargetAtTime(500 + 300 * s + rnd() * 250, at, 0.9);
        rushGain.gain.setTargetAtTime((0.18 + 0.22 * s) * (0.8 + 0.4 * rnd()), at, 0.9);
        hissGain.gain.setTargetAtTime((0.03 + 0.04 * s) * (0.7 + 0.6 * rnd()), at, 0.7);
      },
      () => 1,
      () => {
      }
    );
  }
});

// sounds/index.ts
var SOUNDS_FORMAT = 1;
var SOUNDS = [
  locoHorn,
  steamWhistle,
  steamChuff,
  dieselEngineRailcar,
  dieselEngineShunter,
  dieselEngineMainline,
  dieselEngineTwoStroke,
  dieselEngineBus,
  dieselEngineTruck,
  electricEngineResistor,
  electricEngineConverter,
  electricEngineShinkansen,
  electricEngineTram,
  railRolling,
  crossingBell,
  tramBell,
  trainCrash,
  shipHorn,
  shipEngineDiesel,
  shipEngineSteam,
  shipEnginePaddle,
  shipSail,
  helicopter,
  jetEngineAirliner,
  jetEngineSmall,
  jetEngineSupersonic,
  propellerEngine,
  cableCarCabin,
  cableCarStation,
  doorsSliding,
  doorsCoach,
  doorsBus,
  platformCrowd,
  stationChimeMorning,
  stationChimeHarbour,
  stationChimeMeadow,
  stationChimeLantern,
  stationChimeValley,
  stationChimeSummit,
  hoofBeat,
  animalCall,
  riverRapids,
  waterfall,
  springFountain,
  seaSurf,
  woods,
  woodsNight,
  cityMurmur,
  churchBell,
  bigBen,
  notreDameBell,
  tokenCoins,
  giftFanfare,
  giftTake,
  shopBuy,
  editBuild,
  editDemolish
];
var CATEGORIES = [
  { id: "trains", title: "Trains", description: "Locomotives and the railway: horns, whistles, the exhaust beat, diesel engines (railcars, shunters, mainline locomotives, buses and trucks) running, starting and stopping, electric locomotives and trains old and new, the Shinkansen, trams, the wheels on the rail, the level crossing's bell, the tram bell and a crash." },
  { id: "ships", title: "Ships", description: "Vessels in port and at sea: the horn, and motor ships, steamers, paddle steamers and a sailing ship under way." },
  { id: "aircraft", title: "Aircraft", description: "Aircraft in the air and on the pad: the helicopter's rotor and turbine, jets and propellers." },
  { id: "cablecars", title: "Cable cars", description: "A cabin gliding on its rope and the machinery of its stations." },
  { id: "stations", title: "Stations", description: "What is heard at a stop: doors opening and closing, the people waiting, and the station chimes." },
  { id: "animals", title: "Animals", description: "Draft animals: their hooves and their calls." },
  { id: "water", title: "Water", description: "Ambient water, played while it is in view: rivers, waterfalls, springs and the sea." },
  { id: "nature", title: "Nature", description: "Ambient life of the land: woods and their birds, the woods at night and the murmur of a town." },
  { id: "bells", title: "Bells", description: "Tower bells tolling: a village church, Westminster's Great Bell and Notre-Dame's bourdon." },
  { id: "rewards", title: "Rewards", description: "What the player hears when something is given to them: tokens earned, a gift arriving and taken, an item bought." },
  { id: "editor", title: "Editor", description: "Feedback of the map editor: building and demolishing." }
];
function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id);
}
function soundsIn(category) {
  return SOUNDS.filter((s) => s.category === category);
}
function soundById(id) {
  return SOUNDS.find((s) => s.id === id);
}
function soundMeta(s) {
  return { id: s.id, title: s.title, category: s.category, description: s.description, kind: s.kind, params: s.params };
}
export {
  CATEGORIES,
  SOUNDS,
  SOUNDS_FORMAT,
  categoryById,
  resolve as resolveValues,
  soundById,
  soundMeta,
  soundsIn
};
