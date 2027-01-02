import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { useLight, type Light } from '@/app/light';
import { navigate } from '@/app/router';
import { BOX_HUES, boxHue } from '@/domain/boxes';
import { textOf } from '@/domain/filters';
import { arrange, colourOf, depthOf, extent, inkOn, isLayout, lift, pileBlock, pileOf, pinch, place, placePile, quirk, restore, sameLayout, settle, sizeOf, slide, snapshot, standsAlone, withinRoom, type BoxSize, type Held, type Look, type Placed, type Pose, type Room, type Spot } from '@/domain/space';
import { useT } from '@/i18n';
import { useEditing } from '@/store/useAccess';
import { usePrefs } from '@/store/usePrefs';
import type { Game, Layout } from '@/types';
import styles from './Library3D.module.css';

// The library in 3D: the whole bookcase on the screen, with nothing to scroll. Passing over a box says which game it
// is, and a click opens it. With the key, holding a box down picks it up: it goes wherever the pointer goes, the boxes
// in its way make room, and letting go leaves it there. A click of the right button turns it upright or lays it down.
// Dragging with the right button looks at the library from another angle, always around the same point.
//
// Where each box stands, and what happens when one is let go, is worked out in src/domain/space.ts, in millimetres;
// this file only draws that and finds what is under the pointer. three.js is loaded with this file, only when this
// view is opened.

const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif';
/** The bookcase is dark blue wood (Ángela, 19/12): the colour of its boards, of its grain, and of its back. */
/** The library's wood in each light: dark blue by night, sky blue by day. Its grain, its back and the floor's lines. */
interface Wood { main: string; light: string; shade: string; back: string; grid: string; floor: string }
const WOODS: Record<Light, Wood> = {
  night: { main: '#213473', light: '#3a55a8', shade: '#141f4d', back: '#0f1838', grid: '#9db4ff', floor: 'rgba(70, 95, 200, 0.07)' },
  day: { main: '#b7c6e6', light: '#ccd8f0', shade: '#9fb1d8', back: '#d6dff1', grid: '#7f93c8', floor: 'rgba(70, 95, 200, 0.05)' },
};
/** How far a box comes out of the shelf when the pointer is over it, and when it is in the hand, in mm. */
const PULL = 26;
const IN_HAND = 190;
/** How far the camera may go round the library, to each side and from level to above, in radians. */
const SWING = { side: 0.8, low: -0.04, high: 1.1 };
/** How much of the way to its place a box covers in each frame: sliding on the shelf, and following the hand. */
const SLIDE = 0.16;
const FOLLOW = 0.42;
/** How much of the way to where it was turned the camera covers in each frame, and how far a pixel of drag turns it. */
const GLIDE = 0.1;
const TURN_PER_PIXEL = 0.0034;
/** How a box let go falls: how much faster each frame, in mm, and how much of its speed it keeps when it lands. */
const GRAVITY = 2.6;
const BOUNCE = 0.3;
/** How see-through a box is when someone else has the game. */
const AWAY = 0.62;
/** How long a box has to be held down before it is picked up. */
const HOLD_MS = 550;
/**
 * Where each box was left on this device, from before the layout was saved with the collection. Read once, to carry
 * it over. It keeps the app's old name on purpose: that is the name it was saved under.
 */
const LAYOUT_KEY = 'volkos-ludoteca:space:v1';

const shade = (colour: string, by: number) => `#${new THREE.Color(colour).offsetHSL(0, 0, by).getHexString()}`;

/** The side of a box that faces out: its colour, a stripe of a darker shade of it, its emoji and its name. */
function faceTexture(game: Game, long: number, thick: number, main: string, accent: string, upright: boolean): THREE.CanvasTexture {
  const scale = Math.min(3, 640 / long);
  const w = Math.max(8, Math.round(long * scale));
  const h = Math.max(8, Math.round(thick * scale));
  const canvas = document.createElement('canvas');
  canvas.width = upright ? h : w;
  canvas.height = upright ? w : h;
  const context = canvas.getContext('2d');
  if (context) {
    // Upright, the same face is drawn turned: the name reads from the bottom up, like the spine of a book.
    if (upright) { context.translate(0, canvas.height); context.rotate(-Math.PI / 2); }
    context.fillStyle = main;
    context.fillRect(0, 0, w, h);
    context.fillStyle = accent;
    context.fillRect(0, 0, Math.max(3, h * 0.16), h);
    // A box thinner than a finger has no room for letters: its colour is all it shows.
    if (thick >= 14) {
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

/** The top of a box that lies: its colour, a shade lighter, and its name across it, to be read from the front. */
function lidTexture(game: Game, long: number, deep: number, colour: string): THREE.CanvasTexture {
  const scale = Math.min(2, 420 / long);
  const w = Math.max(8, Math.round(long * scale));
  const h = Math.max(8, Math.round(deep * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = colour;
    context.fillRect(0, 0, w, h);
    // A lid too small for letters keeps its colour alone.
    if (deep >= 60 && long >= 90) {
      const size = Math.min(h * 0.26, w * 0.16, 56);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = `${size * 1.5}px ${FONT}`;
      context.fillText(game.emoji, w / 2, h * 0.36);
      context.fillStyle = inkOn(colour) === 'light' ? '#fffaf0' : '#25211b';
      context.font = `800 ${size}px ${FONT}`;
      const room = w * 0.86;
      const wide = context.measureText(game.name).width;
      if (wide > room) context.font = `800 ${Math.max(size * 0.45, size * (room / wide))}px ${FONT}`;
      context.fillText(game.name, w / 2, h * 0.68, room);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The shadow a box leaves on what it stands on: dark under it, fading out just past its edges. */
function shadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const edge = size * 0.14;
    for (let ring = 0; ring < edge; ring += 1) {
      context.fillStyle = `rgba(0, 0, 0, ${(0.5 * ((ring + 1) / edge) ** 2).toFixed(3)})`;
      context.fillRect(ring, ring, size - ring * 2, size - ring * 2);
      if (ring < edge - 1) context.clearRect(ring + 1, ring + 1, size - (ring + 1) * 2, size - (ring + 1) * 2);
    }
  }
  return new THREE.CanvasTexture(canvas);
}

/** Wood: a blue board with its grain, long streaks that waver a little, and a knot or two. */
function woodTexture(seed: number, wood: Wood): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  let state = seed;
  const roll = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
  if (context) {
    context.fillStyle = wood.main;
    context.fillRect(0, 0, size, size);
    for (let line = 0; line < 170; line += 1) {
      const y = roll() * size;
      const wave = 2 + roll() * 7;
      const phase = roll() * Math.PI * 2;
      context.strokeStyle = roll() < 0.5 ? wood.light : wood.shade;
      context.globalAlpha = 0.1 + roll() * 0.26;
      context.lineWidth = 0.6 + roll() * 2.6;
      context.beginPath();
      for (let x = 0; x <= size; x += 16) context[x === 0 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x / (38 + wave * 9) + phase) * wave);
      context.stroke();
    }
    for (let knot = 0; knot < 3; knot += 1) {
      const x = roll() * size;
      const y = roll() * size;
      for (let ring = 1; ring <= 5; ring += 1) {
        context.strokeStyle = wood.shade;
        context.globalAlpha = 0.34 - ring * 0.05;
        context.lineWidth = 1.4;
        context.beginPath();
        context.ellipse(x, y, ring * 9, ring * 3.2, 0, 0, Math.PI * 2);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The base the library stands on: a grid of pale lines, see-through, that fades out towards its edges. */
function gridTexture(cells: number, wood: Wood): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = wood.floor;
    context.fillRect(0, 0, size, size);
    context.strokeStyle = wood.grid;
    context.globalAlpha = 0.7;
    context.lineWidth = 2;
    context.beginPath();
    for (let line = 0; line <= cells; line += 1) {
      const at = Math.round((line / cells) * size);
      context.moveTo(at, 0); context.lineTo(at, size);
      context.moveTo(0, at); context.lineTo(size, at);
    }
    context.stroke();
    // Only its middle stays: the edges dissolve into the sky.
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-in';
    const fade = context.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
    fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
    fade.addColorStop(0.4, 'rgba(0, 0, 0, 0.7)');
    fade.addColorStop(0.82, 'rgba(0, 0, 0, 0)');
    fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = fade;
    context.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function readOldLayout(): Layout | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? 'null');
    return isLayout(value) ? value : null;
  } catch { return null; }
}

interface Scene {
  dim: (shown: Set<number>) => void;
  /** Whether boxes can be moved: only with the key. */
  allowMoving: (allowed: boolean) => void;
  /** Everything back in tidy piles. */
  tidy: () => void;
  /** The camera back in front of the library. */
  faceIt: () => void;
  /** Where everything is now. */
  layout: () => Layout;
  /** The layout changed somewhere else: the boxes go to their new places. Not while a box is in the hand. */
  adopt: (layout: Layout) => void;
  /** It was arranged on this device before layouts were saved with the collection, and that is what is on screen. */
  carriedOver: boolean;
  dispose: () => void;
}

interface Box {
  game: Game;
  size: BoxSize;
  main: string;
  accent: string;
  mesh: THREE.Mesh;
  side: THREE.MeshLambertMaterial;
  lid: THREE.MeshLambertMaterial;
  face: THREE.MeshLambertMaterial;
  /** Who has the game now, when it is not at home: its box is there, faint, as a reminder of the gap. */
  away: string;
  pose: Pose;
  /** Where it is going: the centre of the box. It gets there in a few frames. */
  want: THREE.Vector3;
  /** How much of the way it covers in each frame. */
  ease: number;
  /** What goes with the box: the shadow under it, and the line where its lid ends. Built with its shape. */
  shade: THREE.Mesh | null;
  seam: THREE.Mesh | null;
  /** Let go by a hand above where it lands: it falls, and how fast it is falling now. null: it slides as always. */
  fall: { speed: number } | null;
}

function build(host: HTMLDivElement, label: HTMLDivElement, games: Game[], palette: Record<string, string>, timber: Wood, given: Layout | null, onArranged: (layout: Layout) => void, onRefused: () => void, onAngle: (turned: boolean) => void, heldBy: (who: string) => string): Scene {
  // Whoever asked their device for less movement gets boxes that slide into place and do not bounce.
  const calm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearAlpha(0);
  host.append(renderer.domElement);
  const canvas = renderer.domElement;

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-0.5, 0.9, 1.6);
  scene.add(sun);

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(thing: T): T => { disposables.push(thing); return thing; };

  // Where everything is: as the collection says it was left, or tidy when nobody arranged it yet.
  const sized = games.map(game => ({ id: game.id, size: sizeOf(game), stands: standsAlone(game) }));
  const aspect = Math.max(0.3, host.clientWidth / Math.max(1, host.clientHeight));
  const old = given ? null : readOldLayout();
  let world: { room: Room; placed: Placed[] } = given ? restore(given, sized) : old ? restore(old, sized) : arrange(sized, aspect);
  // Every change goes to the collection, whole: the queue of saves sends it behind.
  const remember = () => onArranged(snapshot(world.room, world.placed));

  // The furniture: boards and sides of dark blue wood, a darker back, the table beside it, and under everything a
  // see-through grid for it to stand on.
  const furniture = new THREE.Group();
  scene.add(furniture);
  // The grain runs along each board: across for a shelf, up for a side.
  const along = keep(woodTexture(7, timber));
  const upright = keep(woodTexture(19, timber));
  upright.center.set(0.5, 0.5);
  upright.rotation = Math.PI / 2;
  const wood = keep(new THREE.MeshLambertMaterial({ map: along }));
  const woodUp = keep(new THREE.MeshLambertMaterial({ map: upright }));
  const back = keep(new THREE.MeshLambertMaterial({ color: timber.back }));
  const base = keep(new THREE.MeshBasicMaterial({ map: keep(gridTexture(18, timber)), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const furnish = () => {
    for (const child of [...furniture.children]) { furniture.remove(child); ((child as THREE.Mesh).geometry as THREE.BufferGeometry).dispose(); }
    const { room } = world;
    for (const board of room.fixed) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(board.w, board.h, board.d), board.h > board.w ? woodUp : wood);
      mesh.position.set(board.x + board.w / 2, board.y + board.h / 2, -board.d / 2);
      furniture.add(mesh);
    }
    const caseWidth = room.inside.x1 - room.inside.x0;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(caseWidth, room.height), back);
    panel.position.set(room.inside.x0 + caseWidth / 2, room.height / 2, -room.depth + 1);
    furniture.add(panel);
    // The base: square, wider than the library, a little forward so it is seen from the front too.
    const side = room.width * 2.3;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(side, side), base);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(room.width / 2, -2, -room.depth / 2 + side * 0.1);
    floor.renderOrder = -1;
    furniture.add(floor);
  };
  furnish();

  // The boxes.
  const boxes = new Map<number, Box>();
  const shadow = keep(shadowTexture());
  const shadowMaterial = keep(new THREE.MeshBasicMaterial({ map: shadow, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const seamMaterial = keep(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  /** What goes with a box is shown with it: a box the filters left out has no shadow nor seam, and one lent out or in the hand no shadow. */
  const trim = (box: Box, inHand: boolean) => {
    const faded = hidden.has(box.game.id);
    if (box.shade) box.shade.visible = !faded && !inHand && box.away === '';
    if (box.seam) box.seam.visible = !faded && box.away === '';
  };
  const undress = (box: Box) => {
    for (const extra of [box.shade, box.seam]) { if (extra) { box.mesh.remove(extra); extra.geometry.dispose(); } }
    box.shade = null;
    box.seam = null;
  };
  const dress = (box: Box, pose: Pose) => {
    const { w, h, d } = extent(box.size, pose);
    box.mesh.geometry.dispose();
    // A box of cardboard: its edges are a little round.
    box.mesh.geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(3, Math.min(w, h, d) / 5));
    box.face.map?.dispose();
    box.face.map = faceTexture(box.game, box.size.long, box.size.thick, box.main, box.accent, pose === 'upright');
    box.face.needsUpdate = true;
    // Lying, the name is on the lid too, for whoever looks from above.
    box.lid.map?.dispose();
    box.lid.map = pose === 'lying' ? lidTexture(box.game, w, d, shade(box.main, 0.05)) : null;
    box.lid.color.set(box.lid.map ? '#ffffff' : shade(box.main, 0.05));
    box.lid.needsUpdate = true;
    undress(box);
    // The shadow it leaves on what it stands on: a little past its edges.
    box.shade = new THREE.Mesh(new THREE.PlaneGeometry(w + 18, d + 18), shadowMaterial);
    box.shade.rotation.x = -Math.PI / 2;
    box.shade.position.y = -h / 2 + 0.6;
    box.shade.renderOrder = 1;
    box.mesh.add(box.shade);
    // Where the lid ends: a fine dark line all round, near the foot of a box tall enough to have one.
    if (h >= 30 && pose === 'lying') {
      box.seam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.9, d + 0.6), seamMaterial);
      box.seam.position.y = -h / 2 + Math.min(12, h * 0.22);
      box.mesh.add(box.seam);
    }
    // Put down by hand: turned a hair, each one its own way.
    box.mesh.rotation.y = (quirk(box.game.id, 1) - 0.5) * 0.05;
    box.pose = pose;
    trim(box, false);
  };
  /** How deep each box sits, from where the boxes are now. */
  let depths = new Map<number, number>();
  const centreOf = (spot: { id?: number; x: number; y: number; w: number; h: number; d: number }, out = 0) => new THREE.Vector3(spot.x + spot.w / 2, spot.y + spot.h / 2, (spot.id === undefined ? -spot.d / 2 : depths.get(spot.id) ?? -spot.d / 2) + out);
  for (const game of games) {
    const away = textOf(game, 'heldBy').trim();
    const own = colourOf(game, 'boxColor') || palette[boxHue(game)] || '#d8392b';
    // Lent out, the box loses most of its colour.
    const main = away ? `#${new THREE.Color(own).lerp(new THREE.Color('#8e94b3'), 0.7).getHexString()}` : own;
    // One colour a box: the stripe is a shade of it. The second colour a game may have kept is not drawn for now.
    const accent = shade(main, away ? -0.12 : -0.18);
    const side = keep(new THREE.MeshLambertMaterial({ color: shade(main, -0.07) }));
    const lid = keep(new THREE.MeshLambertMaterial({ color: shade(main, 0.05) }));
    const face = keep(new THREE.MeshLambertMaterial());
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), [side, side, lid, side, face, side]);
    mesh.userData.id = game.id;
    scene.add(mesh);
    const box: Box = { game, size: sizeOf(game), main, accent, mesh, side, lid, face, away, pose: 'lying', want: new THREE.Vector3(), ease: SLIDE, shade: null, seam: null, fall: null };
    for (const material of [side, lid, face]) { material.transparent = away !== ''; material.opacity = away ? AWAY : 1; }
    boxes.set(game.id, box);
  }
  /** Every box goes to where the world says it is. `jump`: at once, without sliding there. */
  const follow = (placed: Placed[], jump = false, except: Set<number> | null = null) => {
    depths = depthOf(placed, world.room);
    for (const spot of placed) {
      const box = boxes.get(spot.id);
      if (!box || except?.has(spot.id)) continue;
      if (box.pose !== spot.pose || !box.face.map) dress(box, spot.pose);
      box.want.copy(centreOf(spot, spot.id === over ? PULL : 0));
      if (jump) box.mesh.position.copy(box.want);
    }
    invalidate();
  };

  // The camera stands in front and a little above, far enough for the whole of it to fit. It can go round the
  // library, to the sides and up, always looking at the same point. Two fingers bring it closer and slide it, as on
  // a map: `look` says how many times closer than the whole library in sight, and how far from its middle.
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 60000);
  const FRONT = { side: 0, up: 0.043 };
  const angle = { ...FRONT };
  /** Where the camera is being turned to. It glides there. */
  const wanted = { ...FRONT };
  let view: Look = { zoom: 1, pan: { x: 0, y: 0 } };
  /** How many mm of the library's front a pixel shows with all of it in sight. */
  let units = 1;
  /** Whether the camera is anywhere but in front with all of the library in sight: then the way back is offered. */
  const away = () => Math.abs(wanted.side - FRONT.side) > 0.01 || Math.abs(wanted.up - FRONT.up) > 0.01 || view.zoom > 1.01;
  const place3d = () => {
    const { room } = world;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Seen at an angle the library takes more of the screen, so the camera steps back a little to keep all of it in.
    const back = 1 + 0.5 * Math.abs(angle.side) + 0.32 * Math.max(0, angle.up - FRONT.up);
    const whole = (Math.max((room.height * 1.1) / 2 / half, (room.width * 1.06) / 2 / (half * camera.aspect)) + room.depth * 0.7) * back;
    units = (2 * whole * half) / Math.max(1, host.clientHeight);
    view = withinRoom(view, room);
    const distance = whole / view.zoom;
    const centre = new THREE.Vector3(room.width / 2 + view.pan.x, room.height / 2 - room.height * 0.02 + view.pan.y, -room.depth / 2);
    camera.position.set(centre.x + distance * Math.sin(angle.side) * Math.cos(angle.up), centre.y + distance * Math.sin(angle.up), centre.z + distance * Math.cos(angle.side) * Math.cos(angle.up));
    camera.lookAt(centre);
    camera.updateProjectionMatrix();
  };
  const look = () => { place3d(); invalidate(); };
  const frame = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    look();
  };

  // Drawn only when something changed, and while a box is still on its way.
  let raf = 0;
  const render = () => {
    raf = 0;
    let moving = false;
    for (const box of boxes.values()) {
      const at = box.mesh.position;
      if (box.fall) {
        // Let go above where it lands: it slides into place sideways and falls with its weight, with a short bounce.
        at.x += (box.want.x - at.x) * 0.3;
        at.z += (box.want.z - at.z) * 0.3;
        box.fall.speed -= GRAVITY;
        at.y += box.fall.speed;
        if (at.y <= box.want.y) {
          at.y = box.want.y;
          box.fall.speed = -box.fall.speed * BOUNCE;
          if (box.fall.speed < GRAVITY * 1.5) { box.fall = null; at.copy(box.want); }
        }
        moving = true;
        continue;
      }
      const gap = at.distanceTo(box.want);
      if (gap > 0.4) { at.lerp(box.want, box.ease); moving = true; } else at.copy(box.want);
    }
    if (Math.abs(wanted.side - angle.side) > 0.0004 || Math.abs(wanted.up - angle.up) > 0.0004) {
      angle.side += (wanted.side - angle.side) * GLIDE;
      angle.up += (wanted.up - angle.up) * GLIDE;
      place3d();
      moving = true;
    } else if (angle.side !== wanted.side || angle.up !== wanted.up) {
      // Close enough: it stops exactly where it was turned to, so «De frente» is the very same picture as before.
      angle.side = wanted.side;
      angle.up = wanted.up;
      place3d();
    }
    renderer.render(scene, camera);
    if (moving) invalidate();
  };
  function invalidate() { if (!raf) raf = requestAnimationFrame(render); }

  // Where a let-go box would land: a pale outline of it.
  const ghost = new THREE.Mesh(keep(new THREE.BoxGeometry(1, 1, 1)), keep(new THREE.MeshBasicMaterial({ color: '#25211b', transparent: true, opacity: 0.16, depthWrite: false })));
  ghost.visible = false;
  scene.add(ghost);

  // --- The pointer ---
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const front = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const aim = (event: PointerEvent | MouseEvent) => {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
  };
  let hidden = new Set<number>();
  let over: number | null = null;
  let canMove = false;
  let pressed: { id: number | null; x: number; y: number; at: number; timer: number } | null = null;
  /** The right button is down: where it went down, the angle then, and whether it has been dragged since. */
  let swing: { id: number | null; x: number; y: number; side: number; up: number; dragged: boolean } | null = null;
  /** The fingers on the screen, by pointer; two of them pinch, and one alone slides the library when the camera is close. */
  const fingers = new Map<number, Spot>();
  let pinching: (Look & { mid: Spot; spread: number }) | null = null;
  let sliding: (Look & { x: number; y: number }) | null = null;
  /** Where two fingers are: the point between them, from the middle of the picture, and how far apart. */
  const grip = () => {
    const [a, b] = [...fingers.values()];
    const bounds = canvas.getBoundingClientRect();
    return { mid: { x: (a.x + b.x) / 2 - bounds.left - bounds.width / 2, y: (a.y + b.y) / 2 - bounds.top - bounds.height / 2 }, spread: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const lookAt = (next: Look) => { view = next; host.dataset.zoom = next.zoom.toFixed(2); onAngle(away()); look(); };
  /** The box in the hand: what the world was before it was picked up, the world without it, and where it would land. */
  /** `pile`: the box and what was resting on it, as they were: picked up from below, a pile comes along as one piece. `held` is the room the whole of it takes. */
  let hand: { id: number; before: Placed[]; rest: Placed[]; pile: Placed[]; held: Held; grab: { x: number; y: number }; home: { x: number; y: number }; landing: ReturnType<typeof place> | null; moved: boolean } | null = null;

  const pick = (event: PointerEvent | MouseEvent): number | null => {
    aim(event);
    const hit = ray.intersectObjects([...boxes.values()].map(box => box.mesh), false).find(found => !hidden.has(found.object.userData.id as number));
    return hit ? (hit.object.userData.id as number) : null;
  };
  /** The point of the shelves' front the pointer is on, in mm. */
  const onFront = (event: PointerEvent | MouseEvent): THREE.Vector3 | null => { aim(event); return ray.ray.intersectPlane(front, new THREE.Vector3()); };

  const say = (id: number | null, event?: PointerEvent) => {
    const game = id === null ? undefined : boxes.get(id)?.game;
    label.hidden = !game || hand !== null;
    if (game && event && !label.hidden) {
      const away = id === null ? '' : boxes.get(id)?.away ?? '';
      label.textContent = away ? `${game.emoji} ${game.name} · ${heldBy(away)}` : `${game.emoji} ${game.name}`;
      const bounds = host.getBoundingClientRect();
      const x = Math.min(Math.max(8, event.clientX - bounds.left + 14), bounds.width - label.offsetWidth - 8);
      const y = Math.max(8, event.clientY - bounds.top - label.offsetHeight - 12);
      label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  };
  const hover = (id: number | null, event?: PointerEvent) => {
    if (id !== over) {
      const spots = new Map(world.placed.map(spot => [spot.id, spot]));
      for (const [which, out] of [[over, 0], [id, PULL]] as const) {
        const box = which === null ? undefined : boxes.get(which);
        const spot = which === null ? undefined : spots.get(which);
        if (box && spot) box.want.copy(centreOf(spot, out));
      }
      over = id;
      canvas.style.cursor = id === null ? '' : 'pointer';
      invalidate();
    }
    say(id, event);
  };

  // --- A box in the hand ---
  const tint = (box: Box, colour: number) => { for (const material of [box.side, box.lid, box.face]) material.emissive.setHex(colour); };
  const carry = (event: PointerEvent | MouseEvent) => {
    if (!hand) return;
    const point = onFront(event);
    if (!point) return;
    const x = point.x - hand.grab.x;
    const y = point.y - hand.grab.y;
    // Taken away from where it was: from then on, letting go is putting it somewhere.
    if (Math.hypot(x - hand.home.x, y - hand.home.y) > 10) hand.moved = true;
    hand.landing = placePile(hand.rest, world.room, hand.pile, x, y);
    // Just picked up, still over where it was: letting go there puts everything back, so nothing is shown as wrong
    // and what was piled on it does not drop yet.
    const atHome = !hand.landing.ok && Math.hypot(x - hand.home.x, y - hand.home.y) < 25;
    // What is in the hand goes with the pointer, every box of the pile in its place on the others; the rest show
    // where they would end up.
    const block = pileBlock(hand.pile);
    const inHand = new Set(hand.pile.map(member => member.id));
    for (const member of hand.pile) {
      const box = boxes.get(member.id);
      if (!box) continue;
      box.want.set(x + (member.x - block.x) + member.w / 2, y + (member.y - block.y) + member.h / 2, -member.d / 2 + IN_HAND);
      box.ease = FOLLOW;
      box.fall = null;
      // In the hand it leaves no shadow on a shelf.
      trim(box, true);
      tint(box, hand.landing.ok || atHome ? 0x000000 : 0x7a1410);
    }
    follow(hand.landing.ok ? hand.landing.placed.filter(spot => !inHand.has(spot.id)) : atHome ? hand.before : hand.rest, false, inHand);
    ghost.visible = hand.landing.ok;
    if (hand.landing.ok) { const { spot } = hand.landing; ghost.scale.set(spot.w, spot.h, spot.d); ghost.position.copy(centreOf(spot)); }
    canvas.style.cursor = hand.landing.ok || atHome ? 'grabbing' : 'not-allowed';
    invalidate();
  };
  const grab = (id: number, event: PointerEvent) => {
    const spot = world.placed.find(item => item.id === id);
    const point = onFront(event);
    const box = boxes.get(id);
    if (!spot || !point || !box) return;
    hover(null);
    // Picked up from below, what rests on it comes along, as when a pile is lifted by its lowest box.
    const pile = pileOf(world.placed, id);
    const block = pileBlock(pile);
    hand = {
      id,
      before: world.placed,
      rest: settle(world.placed.filter(item => !pile.includes(item)), world.room.fixed),
      pile,
      held: { id, pose: spot.pose, w: block.w, h: block.h, d: spot.d },
      grab: { x: Math.min(Math.max(point.x - block.x, 0), block.w), y: Math.min(Math.max(point.y - block.y, 0), block.h) },
      home: { x: block.x, y: block.y },
      landing: null,
      moved: false,
    };
    label.hidden = true;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
    carry(event);
  };
  const letGo = () => {
    if (!hand) return;
    // Where it fits, it stays. Where it does not, everything goes back to how it was. Picked up and let go without
    // taking it anywhere, nothing changed: every box is exactly where it was, and nothing is kept again.
    const stayed = !hand.moved;
    world = { room: world.room, placed: hand.landing?.ok && !stayed ? hand.landing.placed : hand.before };
    const carried = hand.pile.flatMap(member => boxes.get(member.id) ?? []);
    for (const box of carried) { tint(box, 0x000000); box.ease = SLIDE; trim(box, false); }
    hand = null;
    ghost.visible = false;
    canvas.style.cursor = '';
    follow(world.placed);
    // What was in the hand falls onto its place, unless movement is to be kept calm.
    if (!calm) for (const box of carried) if (box.mesh.position.y > box.want.y + 2) box.fall = { speed: 0 };
    if (!stayed) remember();
  };
  /** Upright or lying. In the hand, the box turns there; on the shelf, it turns where it stands, if it fits. */
  const turn = (id: number) => {
    const box = boxes.get(id);
    // What stands on its own (a game with no box) is not laid down.
    if (!box || standsAlone(box.game)) return;
    if (hand && hand.id === id) {
      // A pile in the hand is not turned: only a box on its own.
      if (hand.pile.length > 1) return;
      const pose: Pose = hand.held.pose === 'lying' ? 'upright' : 'lying';
      hand.held = { id, pose, ...extent(box.size, pose) };
      hand.pile = [{ ...hand.pile[0], ...hand.held }];
      hand.grab = { x: hand.held.w / 2, y: hand.held.h / 2 };
      dress(box, pose);
      return;
    }
    const spot = world.placed.find(item => item.id === id);
    if (!spot) return;
    const pose: Pose = spot.pose === 'lying' ? 'upright' : 'lying';
    const result = place(lift(world.placed, world.room.fixed, id), world.room, { id, pose, ...extent(box.size, pose) }, spot.x, spot.y);
    if (!result.ok) return;
    world = { room: world.room, placed: result.placed };
    follow(world.placed);
    remember();
  };

  const onMove = (event: PointerEvent) => {
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinching) { if (fingers.size === 2) lookAt(pinch(pinching, grip(), units, world.room)); return; }
    if (sliding) { lookAt(slide(sliding, { x: event.clientX - sliding.x, y: event.clientY - sliding.y }, units, world.room)); return; }
    if (swing) {
      const dx = event.clientX - swing.x;
      const dy = event.clientY - swing.y;
      if (!swing.dragged && Math.hypot(dx, dy) < 6) return;
      if (!swing.dragged) { swing.dragged = true; hover(null); canvas.style.cursor = 'move'; }
      // Dragging right brings the right side of the library closer, as if turning it by hand; dragging down looks from above.
      wanted.side = Math.min(SWING.side, Math.max(-SWING.side, swing.side - dx * TURN_PER_PIXEL));
      wanted.up = Math.min(SWING.high, Math.max(SWING.low, swing.up + dy * TURN_PER_PIXEL));
      host.dataset.side = wanted.side.toFixed(2);
      onAngle(away());
      invalidate();
      return;
    }
    if (hand) { carry(event); return; }
    // A press that moves away is not a hold: nothing is picked up. With the camera close, a finger that moves away
    // slides the library, as on a map.
    if (pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 8) {
      window.clearTimeout(pressed.timer);
      if (event.pointerType === 'touch' && view.zoom > 1.01) { sliding = { ...view, x: pressed.x, y: pressed.y }; pressed = null; hover(null); return; }
    }
    hover(pick(event), event);
  };
  const onLeave = () => { if (!hand) hover(null); };
  const onDown = (event: PointerEvent) => {
    if (event.button === 2) {
      // With a box in the hand, the right button turns it there and then.
      if (hand) { if (canMove) { turn(hand.id); carry(event); } return; }
      // Otherwise it waits: dragged, it moves the camera; let go where it went down, it turns the box under it.
      swing = { id: pick(event), x: event.clientX, y: event.clientY, side: wanted.side, up: wanted.up, dragged: false };
      try { canvas.setPointerCapture(event.pointerId); } catch { /* the pointer is already gone */ }
      return;
    }
    if (event.pointerType === 'touch') {
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      // A second finger: the two of them pinch. What the first one was about to do (open a box, pick it up) is off,
      // and a box it had already picked up goes back where it was: two fingers never move a box.
      if (fingers.size === 2) {
        if (hand) { hand.landing = null; letGo(); }
        if (pressed) window.clearTimeout(pressed.timer);
        pressed = null;
        sliding = null;
        swing = null;
        hover(null);
        pinching = { ...view, ...grip() };
        return;
      }
      if (fingers.size > 1) return;
      // One finger that goes down off every box (the sky, the wood) turns the camera when it is dragged, as the right
      // button of a mouse does. On a box it is what it always was: a tap opens it, a hold picks it up.
      if (!hand && pick(event) === null) { swing = { id: null, x: event.clientX, y: event.clientY, side: wanted.side, up: wanted.up, dragged: false }; return; }
    }
    if (event.button !== 0 || hand) return;
    const id = pick(event);
    // Held down long enough, the box is picked up. Without the key it is not, and the app says why.
    const timer = id === null ? 0 : window.setTimeout(() => {
      if (!pressed || pressed.id !== id) return;
      pressed = null;
      if (canMove) grab(id, event); else onRefused();
    }, HOLD_MS);
    pressed = { id, x: event.clientX, y: event.clientY, at: performance.now(), timer };
    hover(id, event);
  };
  const onUp = (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    // A finger of a pinch, or the one that was sliding, is lifted: that is all it was doing.
    if (pinching || sliding) { if (fingers.size < 2) pinching = null; sliding = null; return; }
    // The finger that was turning the camera is lifted.
    if (swing && event.pointerType === 'touch') { swing = null; canvas.style.cursor = ''; return; }
    if (event.button === 2) {
      const done = swing;
      swing = null;
      if (!done) return;
      canvas.style.cursor = '';
      if (!done.dragged && done.id !== null && canMove) turn(done.id);
      return;
    }
    if (hand) { letGo(); return; }
    const start = pressed;
    pressed = null;
    if (start) window.clearTimeout(start.timer);
    if (event.pointerType !== 'mouse') hover(null);
    if (!start || start.id === null || event.button !== 0) return;
    const still = Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8 && performance.now() - start.at < HOLD_MS;
    if (still && pick(event) === start.id) navigate(`/game/${start.id}`);
  };
  const onCancel = (event: PointerEvent) => { fingers.delete(event.pointerId); pinching = null; sliding = null; if (pressed) window.clearTimeout(pressed.timer); pressed = null; swing = null; if (hand) { hand.landing = null; letGo(); } };
  const noMenu = (event: Event) => event.preventDefault();
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('contextmenu', noMenu);
  const resize = new ResizeObserver(frame);
  resize.observe(host);
  follow(world.placed, true);
  frame();

  return {
    // What the search and the filters leave out stays in its place, faded, and cannot be picked.
    dim: shown => {
      hidden = new Set([...boxes.keys()].filter(id => !shown.has(id)));
      for (const [id, box] of boxes) {
        const faded = hidden.has(id);
        for (const material of [box.side, box.lid, box.face]) {
          // Turning see-through on or off changes how the material is drawn, so it has to be told.
          if (material.transparent !== (faded || box.away !== '')) material.needsUpdate = true;
          material.transparent = faded || box.away !== '';
          material.opacity = faded ? 0.14 : box.away ? AWAY : 1;
          material.depthWrite = !faded;
        }
        trim(box, hand?.pile.some(member => member.id === id) ?? false);
      }
      invalidate();
    },
    allowMoving: allowed => { canMove = allowed; },
    faceIt: () => { wanted.side = FRONT.side; wanted.up = FRONT.up; view = { zoom: 1, pan: { x: 0, y: 0 } }; host.dataset.zoom = '1.00'; host.dataset.side = '0.00'; onAngle(false); look(); },
    layout: () => snapshot(world.room, world.placed),
    carriedOver: old !== null,
    adopt: layout => {
      if (hand || sameLayout(layout, snapshot(world.room, world.placed))) return;
      const sameRoom = layout.inner === world.room.inner && layout.shelves === world.room.shelves;
      world = restore(layout, sized);
      if (!sameRoom) { furnish(); frame(); }
      follow(world.placed);
    },
    tidy: () => {
      if (hand) return;
      const { clientWidth, clientHeight } = host;
      world = arrange(sized, Math.max(0.3, clientWidth / Math.max(1, clientHeight)));
      furnish();
      follow(world.placed);
      frame();
      remember();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      if (pressed) window.clearTimeout(pressed.timer);
      resize.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      canvas.removeEventListener('contextmenu', noMenu);
      for (const box of boxes.values()) { undress(box); box.mesh.geometry.dispose(); box.face.map?.dispose(); box.lid.map?.dispose(); }
      for (const child of furniture.children) ((child as THREE.Mesh).geometry as THREE.BufferGeometry).dispose();
      for (const thing of disposables) thing.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

/** `games`: every game of the collection that is on the shelf. `shown`: the ones the search and the filters leave. */
export default function Library3D({ games, shown, layout, onArrange }: { games: Game[]; shown: Game[]; layout: Layout | null; onArrange: (layout: Layout) => void }) {
  const t = useT();
  const setView = usePrefs(state => state.setView);
  const editing = useEditing();
  const { light } = useLight();
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [state, setState] = useState<'building' | 'ready' | 'failed'>('building');
  // Someone without the key held a box down, to move it.
  const [refused, setRefused] = useState(false);
  // The camera is not in front, with all of the library in sight, any more.
  const [turned, setTurned] = useState(false);
  // A phone or a tablet: what can be done there is done with fingers, and the hint says so.
  const [byTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
  const shownIds = useRef(new Set<number>());
  const canMove = useRef(editing);
  // The newest of both, for the scene, which is built once and lives longer than a render.
  const latest = useRef({ layout, onArrange });
  useEffect(() => { latest.current = { layout, onArrange }; }, [layout, onArrange]);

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
        scene.current = build(hostNode, labelNode, games, palette, WOODS[light], latest.current.layout, arranged => latest.current.onArrange(arranged), () => setRefused(true), setTurned, who => t.space.heldBy(who));
        scene.current.dim(shownIds.current);
        scene.current.allowMoving(canMove.current);
        // What was arranged on this device before layouts were saved goes up with the collection, once.
        if (scene.current.carriedOver && canMove.current) {
          latest.current.onArrange(scene.current.layout());
          try { localStorage.removeItem(LAYOUT_KEY); } catch { /* storage unavailable */ }
        }
        setState('ready');
      } catch {
        // No WebGL on this device, or it was refused.
        setState('failed');
      }
    });
    return () => { alive = false; scene.current?.dispose(); scene.current = null; };
    // Built again when the light changes: the wood and the floor are painted once, in the colours of that light.
  }, [games, light]);

  useEffect(() => {
    shownIds.current = new Set(shown.map(game => game.id));
    scene.current?.dim(shownIds.current);
  }, [shown]);

  useEffect(() => {
    canMove.current = editing;
    scene.current?.allowMoving(editing);
  }, [editing]);

  // Arranged from another device, or by another read: the boxes go where the collection says.
  useEffect(() => { if (layout) scene.current?.adopt(layout); }, [layout]);

  return (
    <div className={styles.space}>
      <div ref={host} className={styles.canvas} role="img" aria-label={t.space.label} />
      <div ref={label} className={styles.name} hidden />
      {state === 'ready' && (
        <div className={styles.tools} role={!editing && refused ? 'status' : undefined}>
          <span className={styles.hint}>{editing ? (byTouch ? t.space.howToMoveTouch : t.space.howToMove) : refused ? t.space.needKey : byTouch ? t.space.howToLookTouch : t.space.howToLook}</span>
          {!editing && refused && <button type="button" className={styles.tidy} onClick={() => navigate('/', { panel: 'key' })}>{t.space.enterKey}</button>}
          {turned && <button type="button" className={styles.tidy} onClick={() => scene.current?.faceIt()}>{t.space.faceIt}</button>}
          {editing && <button type="button" className={styles.tidy} onClick={() => scene.current?.tidy()}>{t.space.tidy}</button>}
        </div>
      )}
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
