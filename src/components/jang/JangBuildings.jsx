import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { getJangHeight, getJangRoadX, getJangRoadYaw } from './JangGeography';

function createShopSignTexture(text, bg, fg = '#f4f0e4') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#e5be54';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = fg;
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCorrugatedBump(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < size; x++) {
    const val = Math.round(128 + Math.sin((x / size) * Math.PI * 24) * 90);
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.fillRect(x, 0, 1, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Individually designed Himalayan hillside building with stepped stone foundation
 * anchored cleanly into uneven terrain, painted walls, recessed multi-pane windows,
 * balconies, pitched corrugated gable roof with ridge cap & fascia trim, and optional
 * roadside shop awning, signboard & rooftop prayer flags.
 */
function HimalayanBuilding({ spec, signTex, roofBump }) {
  const { x, y, z, yaw, w, h, d, wallColor, roofColor, floors, hasShop, hasBalcony, hasWaterTank, monpaTrim } = spec;

  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]}>
      {/* Deep stepped stone foundation extending safely into sloped terrain */}
      <mesh position={[0, -3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.55, 6.8, d + 0.55]} />
        <meshStandardMaterial color="#737169" roughness={0.95} />
      </mesh>
      {/* Stone plinth drip ledge collar */}
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[w + 0.34, 0.44, d + 0.34]} />
        <meshStandardMaterial color="#87847c" roughness={0.94} />
      </mesh>

      {/* Main plaster exterior body */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={wallColor} roughness={0.88} />
      </mesh>

      {/* Subtle Monpa/Tibetan painted crimson upper frieze trim on selected buildings */}
      {monpaTrim && (
        <mesh position={[0, h - 0.38, 0]}>
          <boxGeometry args={[w + 0.14, 0.58, d + 0.14]} />
          <meshStandardMaterial color="#78221e" roughness={0.8} />
        </mesh>
      )}

      {/* Ground-floor roadside shopfront with colorful awning & painted signboard */}
      {hasShop && (
        <group position={[0, 0, -d / 2 - 0.15]}>
          {/* Dark recessed shop bay */}
          <mesh position={[0, 1.55, 0.1]}>
            <boxGeometry args={[w * 0.72, 2.7, 0.25]} />
            <meshStandardMaterial color="#232528" roughness={0.7} />
          </mesh>
          {/* Corrugated tin rain awning */}
          <mesh position={[0, 3.05, -0.75]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[w * 0.92, 0.14, 1.8]} />
            <meshStandardMaterial color={roofColor} roughness={0.62} metalness={0.35} />
          </mesh>
          {/* Painted roadside signboard */}
          {signTex && (
            <mesh position={[0, 3.55, -0.02]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[Math.min(w * 0.8, 5.8), 1.05]} />
              <meshStandardMaterial map={signTex} roughness={0.6} />
            </mesh>
          )}
        </group>
      )}

      {/* Cantilevered upper balcony with simple railing */}
      {hasBalcony && floors >= 2 && (
        <group position={[0, 3.45, -d / 2 - 0.7]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w * 0.84, 0.22, 1.35]} />
            <meshStandardMaterial color="#87847d" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.58, -0.58]}>
            <boxGeometry args={[w * 0.84, 0.1, 0.1]} />
            <meshStandardMaterial color="#3c2d24" roughness={0.8} />
          </mesh>
          {[-0.36, 0, 0.36].map((f) => (
            <mesh key={f} position={[w * f, 0.32, -0.58]}>
              <boxGeometry args={[0.1, 0.62, 0.1]} />
              <meshStandardMaterial color="#3c2d24" roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {/* Multi-floor dark framed multi-pane windows on front, back & side facades */}
      {Array.from({ length: floors }, (_, fl) => {
        const wy = fl === 0 ? 1.75 : 1.75 + fl * 3.1;
        if (fl === 0 && hasShop) return null;
        return [-0.28, 0.28].map((fx) => (
          <React.Fragment key={`${fl}-${fx}`}>
            <mesh position={[w * fx, wy, -d / 2 - 0.04]}>
              <boxGeometry args={[1.38, 1.48, 0.14]} />
              <meshStandardMaterial color="#2a2320" roughness={0.76} />
            </mesh>
            <mesh position={[w * fx, wy, -d / 2 - 0.08]}>
              <boxGeometry args={[1.0, 1.1, 0.12]} />
              <meshStandardMaterial color="#1f2d38" roughness={0.24} metalness={0.5} />
            </mesh>
            {/* Window cross-mullion & projecting sill ledge */}
            <mesh position={[w * fx, wy, -d / 2 - 0.13]}>
              <boxGeometry args={[0.08, 1.12, 0.05]} />
              <meshStandardMaterial color="#3c2d24" roughness={0.8} />
            </mesh>
            <mesh position={[w * fx, wy - 0.78, -d / 2 - 0.1]}>
              <boxGeometry args={[1.52, 0.12, 0.24]} />
              <meshStandardMaterial color="#87847d" roughness={0.9} />
            </mesh>
            <mesh position={[w * fx, wy, d / 2 + 0.04]}>
              <boxGeometry args={[1.38, 1.48, 0.14]} />
              <meshStandardMaterial color="#2a2320" roughness={0.76} />
            </mesh>
          </React.Fragment>
        ));
      })}

      {/* Two-slope corrugated Himalayan gable roof with timber fascia & metal ridge cap */}
      <mesh position={[0, h + 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.25, 0.22, d + 1.25]} />
        <meshStandardMaterial color="#3a2d24" roughness={0.85} />
      </mesh>
      <mesh position={[0, h + 0.92, -d * 0.28]} rotation={[0.36, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.5, 0.16, d * 0.68]} />
        <meshStandardMaterial color={roofColor} bumpMap={roofBump} bumpScale={0.07} roughness={0.56} metalness={0.4} />
      </mesh>
      <mesh position={[0, h + 0.92, d * 0.28]} rotation={[-0.36, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 1.5, 0.16, d * 0.68]} />
        <meshStandardMaterial color={roofColor} bumpMap={roofBump} bumpScale={0.07} roughness={0.56} metalness={0.4} />
      </mesh>
      {/* Roof ridge cap beam */}
      <mesh position={[0, h + 1.66, 0]} castShadow>
        <boxGeometry args={[w + 1.55, 0.22, 0.36]} />
        <meshStandardMaterial color="#283035" roughness={0.5} metalness={0.55} />
      </mesh>

      {/* Authentic rooftop water storage tank on select houses */}
      {hasWaterTank && (
        <mesh position={[w * 0.26, h + 1.0, d * 0.2]} castShadow>
          <cylinderGeometry args={[0.58, 0.58, 1.15, 12]} />
          <meshStandardMaterial color="#1f2428" roughness={0.5} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Hand-arranged diverse settlement of Jang town built along NH-13 and the
 * terraced eastern hillside slopes (individual sizes, roofs, colors & shopfronts).
 */
export function JangBuildings() {
  const { specs, signTexes, roofBump } = useMemo(() => {
    const raw = [
      // Roadside commercial row lining the EAST side of Jang main street
      { z: 18, dx: 12.2, w: 8.6, d: 7.4, floors: 2, wall: '#e2dcd0', roof: '#3b5870', shop: 'TEA & MOMOS', signBg: '#7b221e', balc: true },
      { z: 6, dx: 13.0, w: 7.8, d: 6.8, floors: 2, wall: '#d9c5a0', roof: '#345e4b', shop: 'JANG STORE', signBg: '#1c4d6e', balc: true },
      { z: -6, dx: 11.8, w: 9.2, d: 7.6, floors: 3, wall: '#e5e2d8', roof: '#6e342d', shop: 'MOUNTAIN CAFE', signBg: '#23593a', balc: true, monpa: true },
      { z: -18, dx: 12.8, w: 8.2, d: 7.0, floors: 2, wall: '#d2c2b2', roof: '#4e565c', shop: 'PROVISIONS', signBg: '#8c4b1f', tank: true },
      { z: -30, dx: 12.4, w: 9.6, d: 7.8, floors: 3, wall: '#dfd5be', roof: '#345269', shop: 'HOTEL JANG', signBg: '#1b3f66', balc: true, monpa: true, tank: true },
      { z: -43, dx: 13.2, w: 7.6, d: 6.6, floors: 2, wall: '#d6dfd7', roof: '#5b3932', shop: 'BAKERY', signBg: '#6e1f1c' },
      { z: -55, dx: 14.0, w: 8.4, d: 7.2, floors: 2, wall: '#e0d6c2', roof: '#3b564a', balc: true, tank: true },

      // Small roadside structures & guest lodges on the WEST edge overlooking valley
      { z: 12, dx: -12.6, w: 7.4, d: 6.2, floors: 1, wall: '#d8d2c5', roof: '#4f5d66', shop: 'VIEWPOINT TEA', signBg: '#24583c' },
      { z: -4, dx: -13.2, w: 7.8, d: 6.4, floors: 2, wall: '#e2d7be', roof: '#69342d', balc: true },
      { z: -46, dx: -12.4, w: 8.2, d: 6.8, floors: 2, wall: '#d5dad6', roof: '#35574a', monpa: true },

      // Second hillside residential tier stepping up the gradual EAST slope
      { z: 22, dx: 29.0, w: 8.4, d: 7.2, floors: 2, wall: '#ddd4c4', roof: '#3d586e', balc: true, tank: true },
      { z: 8, dx: 31.0, w: 9.0, d: 7.6, floors: 2, wall: '#d8c5a5', roof: '#6c3830', balc: true, monpa: true },
      { z: -10, dx: 28.5, w: 7.6, d: 6.8, floors: 2, wall: '#e6e3da', roof: '#355c4a', tank: true },
      { z: -24, dx: 32.0, w: 9.4, d: 8.0, floors: 3, wall: '#d5ccb8', roof: '#49545c', balc: true, monpa: true },
      { z: -38, dx: 29.5, w: 8.0, d: 6.6, floors: 2, wall: '#dfd0bc', roof: '#3b566c', balc: true },
      { z: -52, dx: 31.0, w: 8.8, d: 7.2, floors: 2, wall: '#d4ddd6', roof: '#64352f' },

      // Third upper terraced residential row framing the hillside skyline
      { z: 10, dx: 48.0, w: 8.6, d: 7.4, floors: 2, wall: '#e1d8c8', roof: '#4f5a60', balc: true },
      { z: -8, dx: 47.0, w: 9.2, d: 7.6, floors: 2, wall: '#d6c6ac', roof: '#36566b', monpa: true, tank: true },
      { z: -28, dx: 50.0, w: 8.2, d: 6.8, floors: 1, wall: '#dfd9ce', roof: '#3b5c49' },
      { z: -44, dx: 48.0, w: 9.0, d: 7.4, floors: 2, wall: '#e4dfd3', roof: '#6b372e', balc: true },
    ];

    const list = [];
    const signs = [];
    raw.forEach((r) => {
      const roadX = getJangRoadX(r.z);
      const yaw = getJangRoadYaw(r.z) + (r.dx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const x = roadX + r.dx;
      const y = getJangHeight(x, r.z) + 0.1;
      const h = r.floors === 1 ? 3.8 : r.floors === 2 ? 6.8 : 9.8;
      list.push({
        x,
        y,
        z: r.z,
        yaw,
        w: r.w,
        h,
        d: r.d,
        wallColor: r.wall,
        roofColor: r.roof,
        floors: r.floors,
        hasShop: !!r.shop,
        hasBalcony: !!r.balc,
        hasWaterTank: !!r.tank,
        monpaTrim: !!r.monpa,
      });
      signs.push(r.shop ? createShopSignTexture(r.shop, r.signBg) : null);
    });

    return { specs: list, signTexes: signs, roofBump: createCorrugatedBump(128) };
  }, []);

  useEffect(() => {
    return () => {
      signTexes.forEach((t) => t?.dispose());
      roofBump.dispose();
    };
  }, [signTexes, roofBump]);

  return (
    <group name="jang-town-buildings">
      {specs.map((s, i) => (
        <HimalayanBuilding key={i} spec={s} signTex={signTexes[i]} roofBump={roofBump} />
      ))}
    </group>
  );
}
