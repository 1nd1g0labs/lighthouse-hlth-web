'use client';

import { useEffect, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Spherical,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { elevationAt, reliefKm, shadedColors, toWorld, worldSize } from '@/lib/front-range/terrain';
import type { Heights, TerrainMeta } from '@/lib/front-range/terrain';
import { LINE_COLORS, MAX_PX_PER_KM } from './stage';
import type { StageProps } from './stage';

const FIELD_OF_VIEW = 32;
const HALF_VIEW_TANGENT = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
// The opening view: from the south-east, looking across the plains to the mountains.
const START_WIDE = { azimuth: 0.34, polar: 0.92 };
// On a tall, narrow screen the block is seen more from above and more head-on, so it fills the height.
const START_TALL = { azimuth: 0.12, polar: 0.74 };
const SLAB_DEPTH_KM = 6;
const LINE_LIFT_KM = 0.25;

interface Pose {
  target: Vector3;
  distance: number;
  azimuth: number;
  polar: number;
}

// Colors are stored the way screens show them. The renderer works in linear light.
const LINEAR = Float32Array.from({ length: 256 }, (_, byte) => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

function cellPosition(heights: Heights, meta: TerrainMeta, col: number, row: number): [number, number, number] {
  const { widthKm, depthKm } = worldSize(meta);
  return [
    ((col + 0.5) / meta.width - 0.5) * widthKm,
    reliefKm(heights[row * meta.width + col], meta),
    ((row + 0.5) / meta.height - 0.5) * depthKm,
  ];
}

/** The ground: one point per elevation cell, colored once from the shaded map. */
function terrainGeometry(heights: Heights, meta: TerrainMeta): BufferGeometry {
  const { width, height } = meta;
  const shaded = shadedColors(heights, meta);
  const positions = new Float32Array(width * height * 3);
  const colors = new Float32Array(width * height * 3);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = row * width + col;
      positions.set(cellPosition(heights, meta, col, row), i * 3);
      for (let k = 0; k < 3; k++) colors[i * 3 + k] = LINEAR[shaded[i * 4 + k]];
    }
  }
  const index = new Uint32Array((width - 1) * (height - 1) * 6);
  let n = 0;
  for (let row = 0; row < height - 1; row++) {
    for (let col = 0; col < width - 1; col++) {
      const a = row * width + col;
      const below = a + width;
      index.set([a, below, a + 1, a + 1, below, below + 1], n);
      n += 6;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

/** The four cut sides, so the terrain reads as a solid block and not a floating sheet. */
function wallGeometry(heights: Heights, meta: TerrainMeta): BufferGeometry {
  const { width, height } = meta;
  const cols = Array.from({ length: width }, (_, i) => i);
  const rows = Array.from({ length: height }, (_, i) => i);
  const sides: { cells: [number, number][]; color: number[] }[] = [
    { cells: cols.map((c) => [c, 0]), color: [23, 41, 31] },
    { cells: rows.map((r) => [width - 1, r]), color: [29, 53, 40] },
    { cells: cols.map((c) => [c, height - 1]), color: [37, 67, 51] },
    { cells: rows.map((r) => [0, r]), color: [29, 53, 40] },
  ];
  const positions: number[] = [];
  const colors: number[] = [];
  for (const side of sides) {
    const tint = side.color.map((byte) => LINEAR[byte]);
    for (let i = 0; i < side.cells.length - 1; i++) {
      const p = cellPosition(heights, meta, ...side.cells[i]);
      const q = cellPosition(heights, meta, ...side.cells[i + 1]);
      const pBase = [p[0], -SLAB_DEPTH_KM, p[2]];
      const qBase = [q[0], -SLAB_DEPTH_KM, q[2]];
      positions.push(...p, ...q, ...qBase, ...p, ...qBase, ...pBase);
      for (let k = 0; k < 6; k++) colors.push(...tint);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  return geometry;
}

/** A line laid over the ground, with a point about every half kilometer so it follows the relief. */
function drapedLine(points: number[][], heights: Heights, meta: TerrainMeta, material: LineMaterial): Line2 {
  const positions: number[] = [];
  points.forEach(([lon, lat], i) => {
    const [fromLon, fromLat] = points[Math.max(i - 1, 0)];
    const a = toWorld(meta, fromLon, fromLat);
    const b = toWorld(meta, lon, lat);
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const stepLon = fromLon + (lon - fromLon) * t;
      const stepLat = fromLat + (lat - fromLat) * t;
      const p = toWorld(meta, stepLon, stepLat);
      positions.push(p.x, reliefKm(elevationAt(heights, meta, stepLon, stepLat), meta) + LINE_LIFT_KM, p.z);
    }
  });
  const geometry = new LineGeometry();
  geometry.setPositions(positions);
  const line = new Line2(geometry, material);
  line.computeLineDistances();
  return line;
}

/** The relief model: a block of terrain the visitor can turn, tilt and zoom. */
export default function Stage3D({ heights, meta, lines, reducedMotion, handle, onView, onFail }: StageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onViewRef = useRef(onView);
  onViewRef.current = onView;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFailRef.current?.();
      return;
    }
    const frameElement = host.parentElement ?? host;
    const canvas = renderer.domElement;
    canvas.className = 'absolute inset-0 h-full w-full';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    const { widthKm, depthKm } = worldSize(meta);
    const topKm = reliefKm(meta.maxElevation ?? 4300, meta);
    const scene = new Scene();
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 4000);
    const probe = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 4000);
    const home = new Vector3(0, 0, 0);

    const terrain = new Mesh(terrainGeometry(heights, meta), new MeshBasicMaterial({ vertexColors: true }));
    const walls = new Mesh(wallGeometry(heights, meta), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    const roadMaterial = new LineMaterial({ color: LINE_COLORS.i25, linewidth: 3 });
    const frontMaterial = new LineMaterial({
      color: LINE_COLORS.mountainFront,
      linewidth: 1.75,
      dashed: true,
      dashSize: 2.2,
      gapSize: 1.6,
    });
    const road = drapedLine(lines.i25, heights, meta, roadMaterial);
    const front = drapedLine(lines.mountainFront, heights, meta, frontMaterial);
    scene.add(terrain, walls, front, road);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !reducedMotion;
    controls.dampingFactor = 0.14;
    controls.rotateSpeed = 0.6;
    controls.zoomSpeed = 0.8;
    controls.minPolarAngle = 0.1;
    controls.maxPolarAngle = 1.22;
    controls.screenSpacePanning = false;
    // The wheel scrolls the page until the visitor has pressed on the map.
    controls.enableZoom = false;
    // A finger moving up or down scrolls the page. Sideways turns the model, two fingers zoom.
    canvas.style.touchAction = 'pan-y';
    let immersive = false;

    let width = 1;
    let height = 1;
    let fitDistance = 500;
    let START = START_WIDE;
    let started = false;
    let frame = 0;
    let dirty = true;
    let interacting = false;
    let tween: { from: Pose; to: Pose; start: number; ms: number } | null = null;
    const spherical = new Spherical();
    const offset = new Vector3();
    const point = new Vector3();

    const corners = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [0, topKm].map((y) => new Vector3((x * widthKm) / 2, y, (z * depthKm) / 2))),
    );
    const viewRight = new Vector3();
    const viewAway = new Vector3();
    /** Finds the point to look at and the distance from which the whole block sits centered in the view. */
    const measureFit = () => {
      START = width / height < 0.8 ? START_TALL : START_WIDE;
      // Directions on the ground as the opening view sees them: to its right, and away from it.
      viewRight.set(Math.cos(START.azimuth), 0, -Math.sin(START.azimuth));
      viewAway.set(-Math.sin(START.azimuth), 0, -Math.cos(START.azimuth));
      probe.aspect = width / height;
      probe.updateProjectionMatrix();
      home.set(0, 0, 0);
      let distance = 500;
      for (let i = 0; i < 8; i++) {
        spherical.set(distance, START.polar, START.azimuth);
        probe.position.setFromSpherical(spherical).add(home);
        probe.lookAt(home);
        probe.updateMatrixWorld();
        let left = Infinity;
        let right = -Infinity;
        let bottom = Infinity;
        let top = -Infinity;
        for (const corner of corners) {
          point.copy(corner).project(probe);
          left = Math.min(left, point.x);
          right = Math.max(right, point.x);
          bottom = Math.min(bottom, point.y);
          top = Math.max(top, point.y);
        }
        const halfHeightKm = distance * HALF_VIEW_TANGENT;
        home.addScaledVector(viewRight, ((left + right) / 2) * halfHeightKm * probe.aspect);
        home.addScaledVector(viewAway, (((bottom + top) / 2) * halfHeightKm) / Math.cos(START.polar));
        distance *= Math.max(right - left, top - bottom) / 2 / 0.92;
      }
      return distance;
    };

    const readPose = (): Pose => {
      spherical.setFromVector3(offset.copy(camera.position).sub(controls.target));
      return {
        target: controls.target.clone(),
        distance: spherical.radius,
        azimuth: spherical.theta,
        polar: spherical.phi,
      };
    };
    const applyPose = (pose: Pose) => {
      spherical.set(pose.distance, pose.polar, pose.azimuth);
      controls.target.copy(pose.target);
      camera.position.setFromSpherical(spherical).add(pose.target);
      camera.lookAt(pose.target);
    };

    const project = (lon: number, lat: number) => {
      const p = toWorld(meta, lon, lat);
      point.set(p.x, reliefKm(elevationAt(heights, meta, lon, lat), meta), p.z).project(camera);
      return {
        x: ((point.x + 1) / 2) * width,
        y: ((1 - point.y) / 2) * height,
        visible: point.z > -1 && point.z < 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1,
      };
    };

    const tick = () => {
      frame = 0;
      if (tween) {
        const t = Math.min(1, (performance.now() - tween.start) / tween.ms);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const mix = (a: number, b: number) => a + (b - a) * eased;
        applyPose({
          target: tween.from.target.clone().lerp(tween.to.target, eased),
          distance: mix(tween.from.distance, tween.to.distance),
          azimuth: mix(tween.from.azimuth, tween.to.azimuth),
          polar: mix(tween.from.polar, tween.to.polar),
        });
        if (t >= 1) tween = null;
        dirty = true;
      }
      const target = controls.target;
      target.set(clamp(target.x, -widthKm / 2, widthKm / 2), clamp(target.y, 0, topKm), clamp(target.z, -depthKm / 2, depthKm / 2));
      const moved = controls.update();
      if (moved || dirty) {
        dirty = false;
        renderer.render(scene, camera);
        const distance = camera.position.distanceTo(controls.target);
        onViewRef.current({
          project,
          pxPerKm: height / (2 * distance * HALF_VIEW_TANGENT),
          width,
          height,
          bearing: controls.getAzimuthalAngle(),
        });
      }
      if (moved || tween || interacting) frame = requestAnimationFrame(tick);
    };
    const requestRender = () => {
      dirty = true;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const moveTo = (goal: Partial<Pose>, ms: number) => {
      const from = readPose();
      const to: Pose = {
        target: goal.target ?? from.target,
        distance: clamp(goal.distance ?? from.distance, controls.minDistance, controls.maxDistance),
        azimuth: goal.azimuth ?? from.azimuth,
        polar: clamp(goal.polar ?? from.polar, controls.minPolarAngle, controls.maxPolarAngle),
      };
      // Turn the short way round.
      to.azimuth = from.azimuth + Math.atan2(Math.sin(to.azimuth - from.azimuth), Math.cos(to.azimuth - from.azimuth));
      if (reducedMotion) {
        applyPose(to);
        tween = null;
      } else {
        tween = { from, to, start: performance.now(), ms };
      }
      requestRender();
    };

    const resize = () => {
      const box = host.getBoundingClientRect();
      width = Math.max(1, box.width);
      height = Math.max(1, box.height);
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      roadMaterial.resolution.set(width, height);
      frontMaterial.resolution.set(width, height);
      fitDistance = measureFit();
      controls.maxDistance = fitDistance * 1.2;
      controls.minDistance = height / (2 * HALF_VIEW_TANGENT * MAX_PX_PER_KM);
      if (!started) {
        started = true;
        applyPose({ target: home.clone(), distance: fitDistance, ...START });
      }
      requestRender();
    };

    handle.current = {
      zoomBy: (factor) => moveTo({ distance: readPose().distance / factor }, 260),
      turnBy: (radians) => moveTo({ azimuth: readPose().azimuth + radians }, 260),
      tiltBy: (radians) => moveTo({ polar: readPose().polar + radians }, 260),
      show(area) {
        if (!area) {
          moveTo({ target: home.clone(), distance: fitDistance, ...START }, 700);
          return;
        }
        const lon = (area.west + area.east) / 2;
        const lat = (area.south + area.north) / 2;
        const middle = toWorld(meta, lon, lat);
        const spanKm = Math.max(area.heightKm, area.widthKm / camera.aspect);
        moveTo(
          {
            target: new Vector3(middle.x, reliefKm(elevationAt(heights, meta, lon, lat), meta), middle.z),
            distance: (spanKm / (2 * HALF_VIEW_TANGENT)) * 1.1,
          },
          700,
        );
      },
      setImmersive(on) {
        immersive = on;
        controls.enableZoom = immersive;
        canvas.style.touchAction = on ? 'none' : 'pan-y';
      },
    };

    const onStart = () => {
      interacting = true;
      tween = null;
      requestRender();
    };
    const onEnd = () => {
      interacting = false;
      requestRender();
    };
    const arm = () => {
      controls.enableZoom = true;
    };
    const disarm = () => {
      controls.enableZoom = immersive;
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      onFailRef.current?.();
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    frameElement.addEventListener('pointerdown', arm, true);
    frameElement.addEventListener('pointerleave', disarm);
    canvas.addEventListener('webglcontextlost', onLost);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      frameElement.removeEventListener('pointerdown', arm, true);
      frameElement.removeEventListener('pointerleave', disarm);
      canvas.removeEventListener('webglcontextlost', onLost);
      for (const mesh of [terrain, walls, road, front]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      canvas.remove();
      handle.current = null;
    };
  }, [heights, meta, lines, reducedMotion, handle]);

  return <div ref={hostRef} className="absolute inset-0" />;
}
