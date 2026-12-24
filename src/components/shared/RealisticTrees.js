import * as THREE from 'three';
import { createRng } from '../../utils/math';

/**
 * Replaces crude triangular cone trees with organic, multi-cluster Himalayan
 * botanical silhouettes crafted from irregular jittered sub-crowns:
 *  - createCedarGeometry(): layered feathery deodar/spruce bough pads (NOT sharp cones!)
 *  - createBroadleafGeometry(): rounded mossy oak/rhododendron multi-lobe crown
 *  - createShrubGeometry(): low lush fern / understory bush clump
 */

function displaceOrganic(geo, ampXZ, ampY, seed) {
  const rng = createRng(seed);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const f = 0.85 + rng() * 0.3;
    pos.setXYZ(i, x * f + (rng() - 0.5) * ampXZ, y + (rng() - 0.5) * ampY, z * f + (rng() - 0.5) * ampXZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function mergeColoredParts(parts) {
  let total = 0;
  const list = parts.map(({ geo, hex, shadeY = true }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.computeVertexNormals();
    const count = g.attributes.position.count;
    total += count;
    const c = new THREE.Color(hex);
    const cols = new Float32Array(count * 3);
    const pos = g.attributes.position;
    for (let i = 0; i < count; i++) {
      const s = shadeY ? THREE.MathUtils.clamp(0.78 + pos.getY(i) * 0.036, 0.72, 1.15) : 1.0;
      cols[i * 3] = c.r * s;
      cols[i * 3 + 1] = c.g * s;
      cols[i * 3 + 2] = c.b * s;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  });

  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  let off = 0;
  for (const g of list) {
    positions.set(g.attributes.position.array, off);
    normals.set(g.attributes.normal.array, off);
    colors.set(g.attributes.color.array, off);
    off += g.attributes.position.array.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

export function createCedarGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.16, 0.38, 4.6, 6);
  trunk.translate(0, 2.3, 0);
  parts.push({ geo: trunk, hex: '#7a634d', shadeY: false });

  // Layered irregular flattened foliage pads (authentic Himalayan deodar/cedar silhouette)
  const layers = [
    { y: 3.1, rx: 2.55, ry: 0.78, rz: 2.35, ox: 0.14, oz: -0.08, col: '#b6cab4', seed: 101 },
    { y: 4.35, rx: 2.2, ry: 0.74, rz: 2.1, ox: -0.18, oz: 0.12, col: '#c4d6c1', seed: 202 },
    { y: 5.55, rx: 1.82, ry: 0.72, rz: 1.78, ox: 0.1, oz: 0.14, col: '#d2e2cf', seed: 303 },
    { y: 6.72, rx: 1.42, ry: 0.68, rz: 1.38, ox: -0.08, oz: -0.1, col: '#dfecdc', seed: 404 },
    { y: 7.78, rx: 0.95, ry: 0.64, rz: 0.92, ox: 0.04, oz: 0.05, col: '#ebf4e8', seed: 505 },
  ];

  layers.forEach((l) => {
    const pad = new THREE.IcosahedronGeometry(1, 1);
    pad.scale(l.rx, l.ry, l.rz);
    displaceOrganic(pad, 0.35, 0.24, l.seed);
    pad.translate(l.ox, l.y, l.oz);
    parts.push({ geo: pad, hex: l.col });
  });

  const merged = mergeColoredParts(parts);
  parts.forEach((p) => p.geo.dispose());
  return merged;
}

export function createBroadleafGeometry() {
  const parts = [];
  const trunk = new THREE.CylinderGeometry(0.18, 0.4, 3.2, 6);
  trunk.translate(0, 1.6, 0);
  parts.push({ geo: trunk, hex: '#7c6450', shadeY: false });

  const clusters = [
    { x: 0.0, y: 3.9, z: 0.0, sx: 2.15, sy: 1.45, sz: 2.0, col: '#d6e3cf', seed: 601 },
    { x: 1.35, y: 3.35, z: 0.75, sx: 1.55, sy: 1.15, sz: 1.45, col: '#c6d6bf', seed: 602 },
    { x: -1.25, y: 3.5, z: -0.65, sx: 1.5, sy: 1.2, sz: 1.42, col: '#dce8d5', seed: 603 },
    { x: 0.35, y: 4.95, z: -0.45, sx: 1.35, sy: 1.05, sz: 1.3, col: '#e7f0e0', seed: 604 },
    { x: -0.65, y: 3.15, z: 1.15, sx: 1.25, sy: 0.92, sz: 1.2, col: '#b8cbb1', seed: 605 },
  ];

  clusters.forEach((c) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(c.sx, c.sy, c.sz);
    displaceOrganic(g, 0.28, 0.22, c.seed);
    g.translate(c.x, c.y, c.z);
    parts.push({ geo: g, hex: c.col });
  });

  const merged = mergeColoredParts(parts);
  parts.forEach((p) => p.geo.dispose());
  return merged;
}

export function createShrubGeometry() {
  const parts = [];
  const tufts = [
    { x: 0, y: 0.45, z: 0, sx: 1.45, sy: 0.58, sz: 1.35, col: '#cfe0c4', seed: 701 },
    { x: 0.85, y: 0.32, z: 0.4, sx: 0.95, sy: 0.46, sz: 0.9, col: '#b8cfa9', seed: 702 },
    { x: -0.78, y: 0.36, z: -0.35, sx: 0.92, sy: 0.48, sz: 0.88, col: '#d8e7ce', seed: 703 },
  ];
  tufts.forEach((t) => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    g.scale(t.sx, t.sy, t.sz);
    displaceOrganic(g, 0.22, 0.16, t.seed);
    g.translate(t.x, t.y, t.z);
    parts.push({ geo: g, hex: t.col });
  });
  const merged = mergeColoredParts(parts);
  parts.forEach((p) => p.geo.dispose());
  return merged;
}
