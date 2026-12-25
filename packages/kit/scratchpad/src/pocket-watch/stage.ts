/**
 * Renders the watch and owns everything that changes per frame: the clock, the
 * turntable, picking and labels. The page drives it through {@link Stage} and
 * hears back through {@link StageEvents}.
 */

import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type MeshPhysicalMaterial,
} from 'three';
import {
  amplitudeAt,
  BEATS_PER_SECOND,
  RESERVE_HOURS,
  secondsAt,
  TEETH,
} from './calibre';
import { createMaterials, highlighted } from './materials';
import type { PartId } from './parts';
import { createSound } from './sound';
import { createDialTexture, createEngravingTexture } from './textures';
import { createWatch, LAYERS, type LayerId } from './watch';

export type ViewId = 'dial' | 'movement' | 'escapement' | 'exploded';

export interface StageEvents {
  onSelect: (part: PartId | undefined) => void;

  /** The part under the pointer, with its position in the canvas. */
  onHover: (part: PartId | undefined, x: number, y: number) => void;

  /** Mainspring wind changed noticeably. */
  onReserve: (reserve: number) => void;
}

export interface Stage {
  /** Move to a framing. Returns how far apart the watch will be, 0 to 1. */
  setView: (view: ViewId) => number;
  setApart: (amount: number) => void;
  setRate: (rate: number) => void;
  setWinding: (winding: boolean) => void;
  setSound: (enabled: boolean) => void;
  select: (part: PartId | undefined) => void;

  /** Set the hands to the present, as if by pulling the crown. */
  syncTime: () => void;
  dispose: () => void;
}

interface Framing {
  yaw: number;
  pitch: number;
  distance: number;
  target: [number, number, number];
  apart: number;
  hidden?: readonly LayerId[];
}

const framing = (view: ViewId, aspect: number): Framing => {
  const portrait = aspect < 1;

  // Distances are for a landscape stage. Back off to fit a narrower one.
  const fit = Math.max(1, 1.12 / aspect);
  switch (view) {
    case 'dial':
      return {
        yaw: -0.34,
        pitch: 0.16,
        distance: 215 * fit ** 0.8,
        target: [0, 6.5, 0],
        apart: 0,
      };
    case 'movement':
      return {
        yaw: Math.PI + 0.22,
        pitch: 0.14,
        distance: 205 * fit ** 0.8,
        target: [0, 6, 0],
        apart: 0,
      };
    case 'escapement':
      return {
        yaw: 0.3,
        pitch: -0.42,
        distance: 62 * fit,
        target: [-7.6, -6.2, -2],
        apart: 0,
        hidden: [
          'bezel',
          'hands',
          'dial',
          'motion',
          'plate',
          'crown',
          'band',
          'back',
        ],
      };
    case 'exploded':
      return portrait
        ? {
            yaw: Math.PI + 0.1,
            pitch: 1.02,
            distance: 640 * Math.max(1, 0.68 / aspect),
            target: [14, 0, -8],
            apart: 1,
          }
        : {
            yaw: Math.PI + 0.98,
            pitch: 0.26,
            distance: 330 * Math.max(1, 2 / aspect),
            target: [0, 5, -19],
            apart: 1,
          };
  }
};

/** Studio surroundings: dark room, big soft lamps. Metal shows little else. */
const createStudio = (): Scene => {
  const studio = new Scene();
  const room = new Mesh(
    new BoxGeometry(100, 100, 100),
    new MeshBasicMaterial({
      color: new Color().setRGB(0.085, 0.09, 0.1),
      side: BackSide,
    }),
  );
  studio.add(room);
  const lamp = (
    [x, y, z]: [number, number, number],
    width: number,
    height: number,
    [r, g, b]: [number, number, number],
  ) => {
    const panel = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color().setRGB(r, g, b) }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  };

  // Behind the camera: a wide gradient, brighter overhead.
  for (let i = 0; i < 6; i++) {
    const level = 0.16 + 0.2 * i;
    lamp([0, -14 + i * 9, 44], 72, 9.2, [level, level * 0.98, level * 0.94]);
  }
  lamp([-14, 44, 12], 34, 26, [5, 4.8, 4.5]);
  lamp([-45, 8, 14], 9, 46, [6, 6.2, 6.6]);
  lamp([45, 14, 2], 12, 50, [3.2, 3.3, 3.7]);
  lamp([26, 30, 34], 11, 11, [4.5, 4.1, 3.6]);
  lamp([0, -42, 14], 56, 12, [0.75, 0.6, 0.45]);

  // Dim cards around the horizon give curved metal something to grade across.
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2 + 0.3;
    const level = 0.12 + (0.34 * ((i * 5) % 9)) / 9;
    lamp(
      [Math.sin(angle) * 47, -8 + ((i * 7) % 5) * 4, Math.cos(angle) * 47],
      15,
      34,
      [level, level, level * 1.05],
    );
  }
  lamp([12, 12, -46], 44, 14, [1.6, 1.8, 2.2]);
  return studio;
};

const createBackdrop = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d')!;
  const glow = context.createRadialGradient(230, 210, 20, 256, 256, 400);
  glow.addColorStop(0, '#39434a');
  glow.addColorStop(0.45, '#20272d');
  glow.addColorStop(1, '#0b0e11');
  context.fillStyle = glow;
  context.fillRect(0, 0, 512, 512);

  // A little noise keeps the falloff from banding.
  const pixels = context.getImageData(0, 0, 512, 512);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const offset = (Math.random() - 0.5) * 3;
    for (let c = 0; c < 3; c++) pixels.data[i + c] += offset;
  }
  context.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const damp = (from: number, to: number, speed: number, dt: number) =>
  to + (from - to) * Math.exp(-speed * dt);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

const secondsToday = () => {
  const now = new Date();
  return (
    now.getHours() * 3600 +
    now.getMinutes() * 60 +
    now.getSeconds() +
    now.getMilliseconds() / 1000
  );
};

const LAYER_IDS = Object.keys(LAYERS) as LayerId[];
const FULL_TRAVEL = 106;

export const createStage = (
  canvas: HTMLCanvasElement,
  labels: ReadonlyMap<LayerId, HTMLElement>,
  events: StageEvents,
): Stage => {
  const listeners = new AbortController();
  const { signal } = listeners;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = createBackdrop();
  const pmrem = new PMREMGenerator(renderer);
  const studio = pmrem.fromScene(createStudio(), 0.012, 0.1, 200, {
    size: 512,
  });
  scene.environment = studio.texture;
  pmrem.dispose();

  const camera = new PerspectiveCamera(20, 1, 10, 2400);

  const key = new DirectionalLight(0xfff1dc, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(2048);
  key.shadow.radius = 3.5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  const keyDirection = new Vector3(-0.42, 0.74, 0.95).normalize();
  const rim = new DirectionalLight(0xcfe0ff, 1.1);
  rim.position.set(80, 30, 40);
  scene.add(key, key.target, rim);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const materials = createMaterials(
    createEngravingTexture(maxAnisotropy),
    createDialTexture(maxAnisotropy),
  );
  const watch = createWatch(materials);
  const turntable = new Group();
  turntable.add(watch.root);
  scene.add(turntable);

  const meshes: Mesh[] = [];
  watch.root.traverse((object) => {
    if (object instanceof Mesh) meshes.push(object as Mesh);
  });

  // --- Clock ---------------------------------------------------------------

  let rate = 1;
  let beats = secondsToday() * BEATS_PER_SECOND;
  let swing = beats;
  let handOffset = 0;
  let reserve = 0.62;
  let reported = -1;
  let wound = 0;
  let windSpeed = 0;
  let winding = false;
  let amplitude = amplitudeAt(reserve);
  let sync:
    | { elapsed: number; beats: number; done: number; from: number; to: number }
    | undefined;
  const sound = createSound();

  const advanceClock = (dt: number) => {
    // Winding.
    windSpeed = damp(windSpeed, winding && reserve < 1 ? 0.6 : 0, 9, dt);
    const turned = windSpeed * dt;
    if (
      Math.floor((wound + turned) * TEETH.ratchet) >
      Math.floor(wound * TEETH.ratchet)
    )
      sound.click();
    wound += turned;
    reserve = Math.min(1, reserve + turned / 6);

    // The balance dies away without a push from the mainspring.
    amplitude = damp(
      amplitude,
      reserve > 0 ? amplitudeAt(reserve) : 0,
      0.9,
      dt,
    );
    const running = amplitude > 0.6;

    let step = running ? dt * rate * BEATS_PER_SECOND : 0;
    reserve = Math.max(
      0,
      reserve - step / BEATS_PER_SECOND / 3600 / RESERVE_HOURS,
    );
    if (sync) {
      sync.elapsed += dt;
      const t = smooth(sync.elapsed / 1.4);
      step += (t - sync.done) * sync.beats;
      sync.done = t;
      handOffset = sync.from + (sync.to - sync.from) * t;
      if (sync.elapsed >= 1.4) sync = undefined;
    }

    const before = Math.round(beats);
    beats += step;
    const after = Math.round(beats);

    // Sped up, the balance would only strobe. Hold it to a speed that reads.
    if (dt > 0 && step / dt > BEATS_PER_SECOND * 1.6)
      swing += BEATS_PER_SECOND * 1.6 * dt;
    else swing = running ? beats : swing + dt * BEATS_PER_SECOND;
    if (after !== before && step / Math.max(dt, 1e-4) < 8)
      sound.tick(after % 2 === 0);

    const seconds = secondsAt(beats, amplitude);
    watch.pose({
      beats,
      swing,
      amplitude,
      seconds,
      shown: seconds + handOffset,
      reserve,
      wound,
    });
    if (Math.abs(reserve - reported) > 0.004) {
      reported = reserve;
      events.onReserve(reserve);
    }
  };

  // --- Turntable -----------------------------------------------------------

  let aspect = 1;
  let view: ViewId = 'dial';
  const start = framing('dial', 1.6);
  const goal = { ...start, target: new Vector3(...start.target) };
  const now = {
    yaw: start.yaw - 0.7,
    pitch: start.pitch + 0.15,
    distance: start.distance * 1.35,
    target: goal.target.clone(),
    apart: 0,
  };
  const pan = new Vector2();
  const hide = Object.fromEntries(LAYER_IDS.map((id) => [id, 0])) as Record<
    LayerId,
    number
  >;
  let hidden: readonly LayerId[] = [];
  let touched = false;
  let elapsed = 0;

  const placeLayers = (dt: number) => {
    now.apart = damp(now.apart, goal.apart, 4.2, dt);
    for (const id of LAYER_IDS) {
      const { travel } = LAYERS[id];

      // Outer layers leave first and return last, so nothing passes through.
      const wait = 0.42 * (1 - Math.abs(travel) / FULL_TRAVEL);
      const progress = smooth((now.apart - wait) / (1 - 0.42));
      const linear = now.apart * 0.35 + progress * 0.65;
      hide[id] = damp(hide[id], hidden.includes(id) ? 1 : 0, 4.5, dt);
      const away = hide[id];
      const layer = watch.layers[id];
      layer.visible = away < 0.97;
      layer.position.z =
        travel * linear + Math.sign(travel || 1) * away ** 2 * 60;
      layer.position.y = away ** 2 * 90;
      if (id === 'crown') layer.position.y += 13 * smooth(now.apart * 3);
    }
  };

  const world = new Vector3();
  const placeCamera = (dt: number) => {
    const sway =
      touched || calm || view === 'escapement'
        ? 0
        : Math.sin(elapsed * 0.32) * 0.13;
    now.yaw = damp(now.yaw, goal.yaw + sway, 5, dt);
    now.pitch = damp(now.pitch, goal.pitch, 5, dt);
    now.distance = damp(now.distance, goal.distance, 4.5, dt);
    now.target.x = damp(now.target.x, goal.target.x, 4.5, dt);
    now.target.y = damp(now.target.y, goal.target.y, 4.5, dt);
    now.target.z = damp(now.target.z, goal.target.z, 4.5, dt);
    turntable.rotation.set(now.pitch, now.yaw, 0, 'XYZ');
    turntable.position.copy(now.target).applyEuler(turntable.rotation).negate();
    turntable.position.x += pan.x;
    turntable.position.y += pan.y;
    camera.position.set(0, 0, now.distance);
    camera.updateMatrixWorld();
    turntable.updateMatrixWorld(true);

    // Fit the shadow to what's in view, for the sharpest map it can get.
    const reach = 34 + now.apart * 76;
    const shadow = key.shadow.camera;
    if (Math.abs(shadow.right - reach) > 0.5) {
      shadow.left = -reach;
      shadow.right = reach;
      shadow.top = reach;
      shadow.bottom = -reach;
      shadow.near = 10;
      shadow.far = 420;
      shadow.updateProjectionMatrix();

      // Texels grow with the frustum, and so must the offset that hides them.
      key.shadow.normalBias = reach * 0.0032;
    }
    turntable.localToWorld(key.target.position.set(0, 4, 0));
    key.position.copy(key.target.position).addScaledVector(keyDirection, 210);
  };

  // --- Labels --------------------------------------------------------------

  let width = 1;
  let height = 1;
  const project = (id: LayerId, x: number, y: number, z: number) => {
    world.set(x, y, z);
    watch.layers[id].localToWorld(world).project(camera);
    return [(world.x * 0.5 + 0.5) * width, (0.5 - world.y * 0.5) * height];
  };

  /** Rough height of each layer's own geometry, so lines land on it. */
  const REST: Partial<Record<LayerId, number>> = {
    bezel: -6,
    hands: -5.5,
    dial: -4.2,
    motion: -3,
    train: 2,
    balance: 3.5,
    bridges: 5,
    winding: 6,
    cock: 6.5,
    band: 2,
    back: 9,
  };
  const REACH: Partial<Record<LayerId, [number, number]>> = {
    hands: [0, 17],
    motion: [-3, 7],
    train: [-5, 19],
    balance: [11.2, 6],
    winding: [0, 19],
    cock: [14, 15.5],
    band: [0, 40],
  };
  const placeLabels = () => {
    const opacity = smooth((now.apart - 0.55) / 0.35);

    // In landscape the stack runs across the stage, so labels sit above it on
    // two alternating rows. In portrait it runs down, so they sit beside it.
    const upright = aspect < 1;
    let row = 0;
    for (const id of LAYER_IDS) {
      const element = labels.get(id);
      if (!element) continue;
      element.style.opacity = String(opacity * (1 - hide[id]));
      if (opacity <= 0) continue;
      const [ax, ay] = REACH[id] ?? [0, 21];
      const [x, y] = upright
        ? project(id, id === 'balance' ? 19 : -21, 0, REST[id] ?? 0)
        : project(id, ax, ay, REST[id] ?? 0);
      const lane = row++ % 2;
      if (upright) {
        element.style.transform = `translate(12px, ${(y - 8).toFixed(1)}px)`;
        element.style.height = '16px';
      } else {
        const top = Math.max(26, height * 0.07) + lane * 30;
        element.style.transform = `translate(${x.toFixed(1)}px, ${top}px)`;
        element.style.height = `${Math.max(20, y - top - 6).toFixed(1)}px`;
      }
    }
  };

  // --- Picking -------------------------------------------------------------

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  let pointerAt: { x: number; y: number } | undefined;
  let hovered: PartId | undefined;
  let selected: PartId | undefined;
  const twins = new Map<Material, Material>();
  const originals = new Map<Mesh, Material | Material[]>();

  const brighten = (material: Material): Material => {
    let twin = twins.get(material);
    if (!twin) {
      twin =
        material === materials.crystal
          ? material
          : highlighted(material as MeshPhysicalMaterial);
      twins.set(material, twin);
    }
    return twin;
  };
  const paintHighlight = () => {
    for (const [object, material] of originals) object.material = material;
    originals.clear();
    for (const object of meshes) {
      const part = object.userData.part as PartId;
      if (part !== hovered && part !== selected) continue;
      originals.set(object, object.material);
      object.material = Array.isArray(object.material)
        ? object.material.map(brighten)
        : brighten(object.material);
    }
  };
  const pick = (x: number, y: number): PartId | undefined => {
    pointer.set((x / width) * 2 - 1, 1 - (y / height) * 2);
    raycaster.setFromCamera(pointer, camera);
    const visible = meshes.filter((object) => {
      if (object.material === materials.crystal) return false;
      let layer = object.parent;
      while (layer && layer.name === '') layer = layer.parent;
      return layer?.visible ?? true;
    });
    const [hit] = raycaster.intersectObjects(visible, false);
    return hit?.object.userData.part as PartId | undefined;
  };

  // --- Input ---------------------------------------------------------------

  const fingers = new Map<number, { x: number; y: number }>();
  let travelled = 0;
  let pinch = 0;

  const local = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };
  const setHover = (part: PartId | undefined) => {
    if (part !== hovered) {
      hovered = part;
      paintHighlight();
      canvas.style.cursor = part ? 'pointer' : 'grab';
    }
    events.onHover(part, pointerAt?.x ?? 0, pointerAt?.y ?? 0);
  };
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const zoom = (factor: number) => {
    goal.distance = clamp(goal.distance * factor, 32, 1100);
  };

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, local(event));
      if (fingers.size === 1) travelled = 0;
      if (fingers.size === 2) pinch = spread();
      touched = true;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      const point = local(event);
      const last = fingers.get(event.pointerId);
      if (!last) {
        pointerAt = event.pointerType === 'mouse' ? point : undefined;
        return;
      }
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      fingers.set(event.pointerId, point);
      travelled += Math.abs(dx) + Math.abs(dy);
      const mm =
        (2 * Math.tan((camera.fov * Math.PI) / 360) * now.distance) / height;
      if (fingers.size === 2) {
        const next = spread();
        zoom(pinch / Math.max(next, 1));
        pinch = next;
        pan.x += (dx * mm) / 2;
        pan.y -= (dy * mm) / 2;
      } else if (event.buttons & 6 || event.shiftKey) {
        pan.x += dx * mm;
        pan.y -= dy * mm;
      } else {
        goal.yaw += dx * 0.0065;
        goal.pitch = clamp(goal.pitch + dy * 0.0065, -1.5, 1.5);
      }
      if (travelled > 6) {
        pointerAt = undefined;
        setHover(undefined);
      }
    },
    { signal },
  );
  const release = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    if (event.type === 'pointerup' && travelled <= 6 && fingers.size === 0) {
      const { x, y } = local(event);
      const part = pick(x, y);
      events.onSelect(part === selected ? undefined : part);
    }
  };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener(
    'pointerleave',
    () => {
      pointerAt = undefined;
      setHover(undefined);
    },
    { signal },
  );
  canvas.addEventListener('contextmenu', (event) => event.preventDefault(), {
    signal,
  });
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      touched = true;
      const lines = event.deltaMode === 1 ? 16 : 1;
      zoom(Math.exp(clamp(event.deltaY * lines, -120, 120) * 0.0013));
    },
    { signal, passive: false },
  );
  canvas.addEventListener(
    'keydown',
    (event) => {
      const turn = 0.14;
      if (event.key === 'ArrowLeft') goal.yaw -= turn;
      else if (event.key === 'ArrowRight') goal.yaw += turn;
      else if (event.key === 'ArrowUp')
        goal.pitch = clamp(goal.pitch - turn, -1.5, 1.5);
      else if (event.key === 'ArrowDown')
        goal.pitch = clamp(goal.pitch + turn, -1.5, 1.5);
      else if (event.key === '+' || event.key === '=') zoom(0.9);
      else if (event.key === '-') zoom(1.1);
      else return;
      touched = true;
      event.preventDefault();
    },
    { signal },
  );

  // --- Frame loop ----------------------------------------------------------

  let pixelRatio = Math.min(devicePixelRatio, 2);
  const resize = () => {
    const bounds = canvas.parentElement!.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const next = width / height;

    // Reframe only when the shape changes enough to matter.
    if (Math.abs(next - aspect) > 0.15 && !touched) {
      aspect = next;
      goal.distance = framing(view, aspect).distance;
    }
    aspect = next;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement!);
  resize();

  let previous = performance.now();
  let slow = 0;
  let frame = 0;
  renderer.setAnimationLoop((time) => {
    const gap = Math.max(0, (time - previous) / 1000);
    previous = time;
    const dt = Math.min(gap, 0.05);
    elapsed += dt;
    frame += 1;

    // Trade resolution for smoothness on slower GPUs.
    if (frame > 30 && gap < 0.5) {
      slow = damp(slow, gap > 0.024 ? 1 : 0, 1.6, gap);
      if (slow > 0.75 && pixelRatio > 0.7) {
        pixelRatio = Math.max(0.7, pixelRatio * 0.85);
        slow = 0;
        resize();
      }
    }

    // The clock runs on real elapsed time, so a stalled tab stays correct.
    advanceClock(gap);
    placeLayers(dt);
    placeCamera(dt);
    placeLabels();
    if (pointerAt && frame % 4 === 0) setHover(pick(pointerAt.x, pointerAt.y));
    renderer.render(scene, camera);
  });

  return {
    setView: (next) => {
      view = next;
      pixelRatio = Math.min(devicePixelRatio, 2);
      slow = 0;
      resize();
      const { target, hidden: gone = [], ...rest } = framing(next, aspect);

      // Take the short way round.
      const turns = Math.round((now.yaw - rest.yaw) / (Math.PI * 2));
      Object.assign(goal, rest, { yaw: rest.yaw + turns * Math.PI * 2 });
      goal.target.set(...target);
      hidden = gone;
      pan.set(0, 0);
      touched = false;
      elapsed = 0;
      return rest.apart;
    },
    setApart: (amount) => {
      goal.apart = amount;
      hidden = [];

      // Swing round to the side as the watch opens, so the stack reads across
      // the stage. Someone who has turned it by hand keeps their angle.
      if (view === 'exploded' || view === 'escapement') view = 'movement';
      const closed = framing(view, aspect);
      const open = framing('exploded', aspect);
      const mix = (from: number, to: number) => from + (to - from) * amount;
      const turn = open.yaw - closed.yaw;
      const shortest = turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      goal.distance = mix(closed.distance, open.distance);
      goal.target.set(
        mix(closed.target[0], open.target[0]),
        mix(closed.target[1], open.target[1]),
        mix(closed.target[2], open.target[2]),
      );
      if (touched) return;
      const yaw = closed.yaw + shortest * amount;
      const turns = Math.round((now.yaw - yaw) / (Math.PI * 2));
      goal.yaw = yaw + turns * Math.PI * 2;
      goal.pitch = mix(closed.pitch, open.pitch);
    },
    setRate: (next) => {
      rate = next;
    },
    setWinding: (next) => {
      winding = next;
    },
    setSound: sound.setEnabled,
    select: (part) => {
      selected = part;
      paintHighlight();
    },
    syncTime: () => {
      const actual = secondsToday();
      const current = beats / BEATS_PER_SECOND;
      const ahead = (((actual - current) % 60) + 60) % 60;
      const half = 21600;
      const gap = actual - current - ahead - handOffset;
      const shortest = ((((gap + half) % 43200) + 43200) % 43200) - half;
      sync = {
        elapsed: 0,
        beats: ahead * BEATS_PER_SECOND,
        done: 0,
        from: handOffset,
        to: handOffset + shortest,
      };
    },
    dispose: () => {
      listeners.abort();
      observer.disconnect();
      renderer.setAnimationLoop(null);
      sound.dispose();
      for (const object of meshes) object.geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
      for (const material of twins.values()) material.dispose();
      studio.dispose();
      renderer.dispose();
    },
  };
};
