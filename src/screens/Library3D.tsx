import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { navigate } from '@/app/router';
import { BOX_HUES, boxHue } from '@/domain/boxes';
import { arrange, colourOf, inkOn, sizeOf, type Placed, type Room } from '@/domain/space';
import { useT } from '@/i18n';
import { usePrefs } from '@/store/usePrefs';
import type { Game } from '@/types';
import styles from './Library3D.module.css';

// The library in 3D: the whole bookcase on the screen, with nothing to scroll. Passing over a box says which game it
// is, and a click opens it. Where each box stands is worked out in src/domain/space.ts, in millimetres; this file only
// draws it and finds what is under the pointer. three.js is loaded with this file, only when this view is opened.

const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif';
const WOOD = '#b98852';
const WOOD_DARK = '#8c6239';
/** How far a box comes out of the shelf when the pointer is over it, in mm. */
const PULL = 26;

const shade = (colour: string, by: number) => `#${new THREE.Color(colour).offsetHSL(0, 0, by).getHexString()}`;

/** The side of a box that faces out: its colour, a stripe of its second colour, its emoji and its name. */
function faceTexture(game: Game, width: number, height: number, main: string, accent: string): THREE.CanvasTexture {
  const scale = Math.min(3, 640 / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(8, Math.round(width * scale));
  canvas.height = Math.max(8, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (context) {
    const { width: w, height: h } = canvas;
    context.fillStyle = main;
    context.fillRect(0, 0, w, h);
    context.fillStyle = accent;
    context.fillRect(0, 0, Math.max(3, h * 0.16), h);
    // A box thinner than a finger has no room for letters: its colour is all it shows.
    if (height >= 14) {
      const size = Math.min(h * 0.62, 64);
      const left = Math.max(3, h * 0.16) + size * 0.3;
      context.textBaseline = 'middle';
      context.font = `${size * 0.9}px ${FONT}`;
      context.fillText(game.emoji, left, h / 2 + size * 0.04);
      const afterEmoji = left + size * 1.25;
      context.fillStyle = inkOn(main) === 'light' ? '#fffaf0' : '#25211b';
      context.font = `800 ${size}px ${FONT}`;
      const room = w - afterEmoji - size * 0.3;
      const wide = context.measureText(game.name).width;
      // A long name gets narrower before it gets cut: it is never shortened.
      if (wide > room) context.font = `800 ${Math.max(size * 0.45, size * (room / wide))}px ${FONT}`;
      context.fillText(game.name, afterEmoji, h / 2 + size * 0.04, room);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

interface Scene {
  dim: (shown: Set<number>) => void;
  dispose: () => void;
}

function build(host: HTMLDivElement, label: HTMLDivElement, games: Game[], palette: Record<string, string>): Scene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearAlpha(0);
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-0.5, 0.9, 1.6);
  scene.add(sun);

  const aspect = Math.max(0.3, host.clientWidth / Math.max(1, host.clientHeight));
  const byId = new Map(games.map(game => [game.id, game]));
  const { room, placed }: { room: Room; placed: Placed[] } = arrange(games.map(game => ({ id: game.id, size: sizeOf(game) })), aspect);

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T): T => { disposables.push(thing); return thing; };

  // The furniture: boards and sides, a dark back, and the table beside it.
  const wood = keep(new THREE.MeshLambertMaterial({ color: WOOD }));
  const back = keep(new THREE.MeshLambertMaterial({ color: WOOD_DARK }));
  for (const board of room.fixed) {
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(board.w, board.h, board.d)), wood);
    mesh.position.set(board.x + board.w / 2, board.y + board.h / 2, -board.d / 2);
    scene.add(mesh);
  }
  const caseWidth = room.inside.x1 - room.inside.x0;
  const panel = new THREE.Mesh(keep(new THREE.PlaneGeometry(caseWidth, room.height)), back);
  panel.position.set(room.inside.x0 + caseWidth / 2, room.height / 2, -room.depth + 1);
  scene.add(panel);

  const floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(room.width * 3, room.depth * 3)), keep(new THREE.MeshLambertMaterial({ color: '#e4d9c1' })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(room.width / 2, -1, -room.depth / 2);
  scene.add(floor);

  // The boxes.
  const boxes = new Map<number, { mesh: THREE.Mesh; materials: THREE.MeshLambertMaterial[]; home: number; want: number }>();
  for (const spot of placed) {
    const game = byId.get(spot.id);
    if (!game) continue;
    const main = colourOf(game, 'boxColor') || palette[boxHue(game)] || '#d8392b';
    const accent = colourOf(game, 'boxAccent') || shade(main, -0.18);
    const side = keep(new THREE.MeshLambertMaterial({ color: shade(main, -0.07) }));
    const lid = keep(new THREE.MeshLambertMaterial({ color: shade(main, 0.05) }));
    const face = keep(new THREE.MeshLambertMaterial({ map: keep(faceTexture(game, spot.w, spot.h, main, accent)) }));
    const materials = [side, side, lid, side, face, side];
    const mesh = new THREE.Mesh(keep(new THREE.BoxGeometry(spot.w, spot.h, spot.d)), materials);
    // Every box comes to the front edge of its shelf, whatever its depth.
    mesh.position.set(spot.x + spot.w / 2, spot.y + spot.h / 2, -spot.d / 2);
    mesh.userData.id = spot.id;
    scene.add(mesh);
    boxes.set(spot.id, { mesh, materials: [side, lid, face], home: -spot.d / 2, want: -spot.d / 2 });
  }

  // The camera stands in front and a little above, far enough for the whole of it to fit.
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 60000);
  const frame = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max((room.height * 1.1) / 2 / half, (room.width * 1.06) / 2 / (half * camera.aspect)) + room.depth * 0.2;
    camera.position.set(room.width / 2, room.height / 2 + room.height * 0.09, distance);
    camera.lookAt(room.width / 2, room.height / 2 - room.height * 0.02, -room.depth / 2);
    camera.updateProjectionMatrix();
    invalidate();
  };

  // Drawn only when something changed, and while a box is still sliding out or back.
  let raf = 0;
  const render = () => {
    raf = 0;
    let moving = false;
    for (const box of boxes.values()) {
      const gap = box.want - box.mesh.position.z;
      if (Math.abs(gap) > 0.3) { box.mesh.position.z += gap * 0.28; moving = true; } else box.mesh.position.z = box.want;
    }
    renderer.render(scene, camera);
    if (moving) invalidate();
  };
  function invalidate() { if (!raf) raf = requestAnimationFrame(render); }

  // What is under the pointer.
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hidden = new Set<number>();
  let over: number | null = null;
  let pressed: { id: number | null; x: number; y: number; at: number } | null = null;
  const pick = (event: PointerEvent): number | null => {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([...boxes.values()].map(box => box.mesh), false).find(found => !hidden.has(found.object.userData.id as number));
    return hit ? (hit.object.userData.id as number) : null;
  };
  const hover = (id: number | null, event?: PointerEvent) => {
    if (id !== over) {
      const before = over === null ? undefined : boxes.get(over);
      if (before) before.want = before.home;
      const now = id === null ? undefined : boxes.get(id);
      if (now) now.want = now.home + PULL;
      over = id;
      renderer.domElement.style.cursor = id === null ? '' : 'pointer';
      invalidate();
    }
    const game = id === null ? undefined : byId.get(id);
    label.hidden = !game;
    if (game && event) {
      label.textContent = `${game.emoji} ${game.name}`;
      const bounds = host.getBoundingClientRect();
      const x = Math.min(Math.max(8, event.clientX - bounds.left + 14), bounds.width - label.offsetWidth - 8);
      const y = Math.max(8, event.clientY - bounds.top - label.offsetHeight - 12);
      label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  };
  // A finger has nothing to pass over with: the name shows while it presses, and letting go opens the game.
  const onMove = (event: PointerEvent) => hover(pick(event), event);
  const onLeave = () => hover(null);
  const onDown = (event: PointerEvent) => { const id = pick(event); pressed = { id, x: event.clientX, y: event.clientY, at: performance.now() }; hover(id, event); };
  const onUp = (event: PointerEvent) => {
    const start = pressed;
    pressed = null;
    if (event.pointerType !== 'mouse') hover(null);
    if (!start || start.id === null || event.button !== 0) return;
    const still = Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8 && performance.now() - start.at < 600;
    if (still && pick(event) === start.id) navigate(`/game/${start.id}`);
  };
  const noMenu = (event: Event) => event.preventDefault();
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('contextmenu', noMenu);
  const resize = new ResizeObserver(frame);
  resize.observe(host);
  frame();

  return {
    // What the search and the filters leave out stays in its place, faded, and cannot be picked.
    dim: shown => {
      hidden = new Set([...boxes.keys()].filter(id => !shown.has(id)));
      for (const [id, box] of boxes) {
        const faded = hidden.has(id);
        for (const material of box.materials) {
          // Turning see-through on or off changes how the material is drawn, so it has to be told.
          if (material.transparent !== faded) material.needsUpdate = true;
          material.transparent = faded;
          material.opacity = faded ? 0.14 : 1;
          material.depthWrite = !faded;
        }
      }
      invalidate();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('contextmenu', noMenu);
      for (const thing of disposables) thing.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

/** `games`: every game of the collection that is on the shelf. `shown`: the ones the search and the filters leave. */
export default function Library3D({ games, shown }: { games: Game[]; shown: Game[] }) {
  const t = useT();
  const setView = usePrefs(state => state.setView);
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [state, setState] = useState<'building' | 'ready' | 'failed'>('building');
  const shownIds = useRef(new Set<number>());

  useEffect(() => {
    let alive = true;
    const hostNode = host.current;
    const labelNode = label.current;
    if (!hostNode || !labelNode) return undefined;
    // The names are drawn with the app's own letters, so those have to be there first.
    void document.fonts.load(`800 24px ${FONT}`).catch(() => undefined).then(() => {
      if (!alive) return;
      try {
        const style = getComputedStyle(document.documentElement);
        const palette = Object.fromEntries(BOX_HUES.map(hue => [hue, style.getPropertyValue(`--c-${hue}`).trim()]));
        scene.current = build(hostNode, labelNode, games, palette);
        scene.current.dim(shownIds.current);
        setState('ready');
      } catch {
        // No WebGL on this device, or it was refused.
        setState('failed');
      }
    });
    return () => { alive = false; scene.current?.dispose(); scene.current = null; };
  }, [games]);

  useEffect(() => {
    shownIds.current = new Set(shown.map(game => game.id));
    scene.current?.dim(shownIds.current);
  }, [shown]);

  return (
    <div className={styles.space}>
      <div ref={host} className={styles.canvas} role="img" aria-label={t.space.label} />
      <div ref={label} className={styles.name} hidden />
      {state === 'building' && <p className={styles.note}>{t.space.building}</p>}
      {state === 'failed' && (
        <div className={styles.note}>
          <p>{t.space.failed}</p>
          <button type="button" className={styles.fallback} onClick={() => setView('visual')}>{t.space.useShelf}</button>
        </div>
      )}
    </div>
  );
}
