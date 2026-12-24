import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * Instanced traditional Tibetan black-bordered trapezoidal windows.
 * Renders hundreds of detailed multi-part window frames (dark surround,
 * timber lintel, red-ochre drip cornice, recessed glass pane) in 4 draw calls.
 */
export function TibetanWindows({ placements, materials }) {
  const frameRef = useRef();
  const lintelRef = useRef();
  const trimRef = useRef();
  const glassRef = useRef();
  const mullionRef = useRef();
  const sillRef = useRef();

  const geos = useMemo(() => {
    // Slightly tapering trapezoidal Tibetan window surround
    const frameGeo = new THREE.BoxGeometry(1.75, 2.25, 0.24);
    const pos = frameGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        pos.setX(i, pos.getX(i) * 0.88);
      }
    }
    frameGeo.computeVertexNormals();

    const lintelGeo = new THREE.BoxGeometry(2.12, 0.34, 0.38);
    const trimGeo = new THREE.BoxGeometry(1.92, 0.16, 0.3);
    const glassGeo = new THREE.BoxGeometry(1.12, 1.56, 0.28);
    const mullionGeo = new THREE.BoxGeometry(0.11, 1.56, 0.31);
    const sillGeo = new THREE.BoxGeometry(2.04, 0.16, 0.42);
    const gPos = glassGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      if (gPos.getY(i) > 0) {
        gPos.setX(i, gPos.getX(i) * 0.88);
      }
    }
    glassGeo.computeVertexNormals();

    return { frameGeo, lintelGeo, trimGeo, glassGeo, mullionGeo, sillGeo };
  }, []);

  useEffect(() => {
    if (!placements.length) return;
    const dummy = new THREE.Object3D();
    const localOffset = new THREE.Vector3();
    const q = new THREE.Quaternion();

    placements.forEach((p, i) => {
      const s = p.scale ?? 1;
      q.setFromEuler(new THREE.Euler(0, p.rotY || 0, 0));

      // Frame
      dummy.position.set(p.x, p.y, p.z);
      dummy.quaternion.copy(q);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      frameRef.current?.setMatrixAt(i, dummy.matrix);

      // Lintel (raised above frame)
      localOffset.set(0, 1.18 * s, 0.06 * s).applyQuaternion(q);
      dummy.position.set(p.x + localOffset.x, p.y + localOffset.y, p.z + localOffset.z);
      dummy.updateMatrix();
      lintelRef.current?.setMatrixAt(i, dummy.matrix);

      // Red accent valance trim right under lintel
      localOffset.set(0, 0.92 * s, 0.05 * s).applyQuaternion(q);
      dummy.position.set(p.x + localOffset.x, p.y + localOffset.y, p.z + localOffset.z);
      dummy.updateMatrix();
      trimRef.current?.setMatrixAt(i, dummy.matrix);

      // Dark recessed glass pane
      localOffset.set(0, -0.06 * s, 0.03 * s).applyQuaternion(q);
      dummy.position.set(p.x + localOffset.x, p.y + localOffset.y, p.z + localOffset.z);
      dummy.updateMatrix();
      glassRef.current?.setMatrixAt(i, dummy.matrix);

      // Center vertical timber mullion bar
      localOffset.set(0, -0.06 * s, 0.055 * s).applyQuaternion(q);
      dummy.position.set(p.x + localOffset.x, p.y + localOffset.y, p.z + localOffset.z);
      dummy.updateMatrix();
      mullionRef.current?.setMatrixAt(i, dummy.matrix);

      // Projecting stone/timber sill ledge
      localOffset.set(0, -1.08 * s, 0.08 * s).applyQuaternion(q);
      dummy.position.set(p.x + localOffset.x, p.y + localOffset.y, p.z + localOffset.z);
      dummy.updateMatrix();
      sillRef.current?.setMatrixAt(i, dummy.matrix);
    });

    [frameRef, lintelRef, trimRef, glassRef, mullionRef, sillRef].forEach((ref) => {
      if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [placements]);

  useEffect(() => {
    return () => {
      geos.frameGeo.dispose();
      geos.lintelGeo.dispose();
      geos.trimGeo.dispose();
      geos.glassGeo.dispose();
      geos.mullionGeo.dispose();
      geos.sillGeo.dispose();
    };
  }, [geos]);

  if (!placements.length) return null;

  return (
    <group name="tibetan-windows">
      <instancedMesh ref={frameRef} args={[geos.frameGeo, materials.darkTimber, placements.length]} castShadow />
      <instancedMesh ref={lintelRef} args={[geos.lintelGeo, materials.darkTimber, placements.length]} castShadow />
      <instancedMesh ref={trimRef} args={[geos.trimGeo, materials.redAccent, placements.length]} />
      <instancedMesh ref={glassRef} args={[geos.glassGeo, materials.windowGlass, placements.length]} />
      <instancedMesh ref={mullionRef} args={[geos.mullionGeo, materials.darkTimber, placements.length]} />
      <instancedMesh ref={sillRef} args={[geos.sillGeo, materials.ochreWall, placements.length]} />
    </group>
  );
}
