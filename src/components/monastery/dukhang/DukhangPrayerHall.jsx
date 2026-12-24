import React, { useEffect, useMemo } from 'react';
import { createDukhangMaterials } from './dukhangTextures';
import { NorthernAltar } from './NorthernAltar';
import { PrayerHallSeating } from './PrayerHallSeating';

/**
 * Rebuilt Monumental 3-Story Dukhang Prayer Hall (Assembly Hall) of Tawang Monastery:
 * - Full multi-storey vertical atrium (height 12.6 units proportional to ~40 ft interior)
 * - Open 2nd & 3rd floor interior wooden gallery balconies draped in silk brocade valances
 * - Tall lacquered crimson structural columns with painted gold/lapis/malachite capitals
 * - Elaborate coffered painted Tibetan ceiling with heavy cross-beams
 * - Rich mineral-pigment wall murals & hanging silk thangkas along East, West & North walls
 * - Northern altar wall featuring the colossal ~25 ft gilded Shakyamuni Buddha,
 *   flanked by Sariputra & Maudgalyayana, offering bowls, butter lamps & scripture racks
 * - Ground-floor plank flooring, woven runner, monk seating cushions & ritual prayer drums
 */
export function DukhangPrayerHall() {
  const { materials, dispose } = useMemo(() => createDukhangMaterials(), []);

  useEffect(() => dispose, [dispose]);

  const hallW = 19.2;
  const hallD = 18.8;
  const hallH = 12.4;

  // Main structural column coordinates rising continuously from floor to roof beams
  const colXs = [-5.4, 5.4];
  const colZs = [-2.2, 1.8, 5.8];

  return (
    <group name="dukhang-monumental-prayer-hall" position={[0, 2.2, 0.2]}>
      {/* Aged dark Tibetan cedar plank floor */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[hallW, 0.08, hallD]} />
        <primitive object={materials.floorWood} attach="material" />
      </mesh>

      {/* --- OUTER INTERIOR ENVELOPE WITH RICH PAINTED MURALS --- */}
      {/* North rear sanctuary wall */}
      <mesh position={[0, hallH / 2, -hallD / 2]} receiveShadow>
        <boxGeometry args={[hallW, hallH, 0.36]} />
        <primitive object={materials.muralWall} attach="material" />
      </mesh>
      {/* East mural wall */}
      <mesh position={[hallW / 2, hallH / 2, 0]} receiveShadow>
        <boxGeometry args={[0.36, hallH, hallD]} />
        <primitive object={materials.muralWall} attach="material" />
      </mesh>
      {/* West mural wall */}
      <mesh position={[-hallW / 2, hallH / 2, 0]} receiveShadow>
        <boxGeometry args={[0.36, hallH, hallD]} />
        <primitive object={materials.muralWall} attach="material" />
      </mesh>

      {/* Elaborately coffered painted Tibetan ceiling */}
      <mesh position={[0, hallH, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[hallW, hallD]} />
        <primitive object={materials.ceilingCoffer} attach="material" />
      </mesh>

      {/* Heavy painted structural ceiling cross-beams */}
      {[-5.6, -2.2, 1.8, 5.8].map((bz) => (
        <mesh key={bz} position={[0, hallH - 0.35, bz]} castShadow>
          <boxGeometry args={[hallW, 0.65, 0.72]} />
          <primitive object={materials.crimsonLacquer} attach="material" />
        </mesh>
      ))}
      {[-5.4, 5.4].map((bx) => (
        <mesh key={bx} position={[bx, hallH - 0.45, 0]} castShadow>
          <boxGeometry args={[0.68, 0.58, hallD]} />
          <primitive object={materials.antiqueGold} attach="material" />
        </mesh>
      ))}

      {/* --- TALL CARVED CRIMSON & GOLD STRUCTURAL COLUMNS --- */}
      {colXs.map((cx) =>
        colZs.map((cz) => (
          <group key={`${cx}-${cz}`} position={[cx, 0, cz]}>
            {/* Stone & dark wood column base plinth */}
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.96, 0.6, 0.96]} />
              <primitive object={materials.darkCedar} attach="material" />
            </mesh>
            {/* Tall lacquered painted timber shaft */}
            <mesh position={[0, hallH / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.31, 0.36, hallH - 0.8, 12]} />
              <primitive object={materials.columnLacquer} attach="material" />
            </mesh>
            {/* Traditional stepped corbel bracket capital (gaj / pema) */}
            <mesh position={[0, hallH - 1.05, 0]} castShadow>
              <boxGeometry args={[1.18, 0.36, 0.92]} />
              <primitive object={materials.lapisTrim} attach="material" />
            </mesh>
            <mesh position={[0, hallH - 0.72, 0]} castShadow>
              <boxGeometry args={[1.55, 0.34, 1.05]} />
              <primitive object={materials.gildedGold} attach="material" />
            </mesh>
            {/* Silk brocade banner hanging vertically on inner sanctuary columns */}
            {cz === -2.2 && (
              <mesh position={[cx > 0 ? -0.42 : 0.42, 6.2, 0.42]}>
                <planeGeometry args={[0.78, 4.6]} />
                <primitive object={materials.silkValance} attach="material" />
              </mesh>
            )}
          </group>
        ))
      )}

      {/* --- 2ND & 3RD FLOOR OPEN INTERIOR GALLERY BALCONIES --- */}
      {[5.0, 8.8].map((by, tierIdx) => (
        <group key={by} name={`interior-balcony-tier-${tierIdx + 2}`} position={[0, by, 0]}>
          {/* East & West mezzanine balcony decks overlooking central Buddha */}
          {[-7.95, 7.95].map((bx) => (
            <group key={bx} position={[bx, 0, 1.4]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[3.2, 0.36, 15.2]} />
                <primitive object={materials.darkCedar} attach="material" />
              </mesh>
              {/* Painted balcony balustrade rail */}
              <mesh position={[bx > 0 ? -1.48 : 1.48, 0.65, 0]}>
                <boxGeometry args={[0.24, 1.05, 15.2]} />
                <primitive object={tierIdx === 0 ? materials.crimsonLacquer : materials.malachiteTrim} attach="material" />
              </mesh>
              <mesh position={[bx > 0 ? -1.48 : 1.48, 1.24, 0]}>
                <boxGeometry args={[0.32, 0.16, 15.3]} />
                <primitive object={materials.gildedGold} attach="material" />
              </mesh>
              {/* Rich draped silk brocade valance curtains hanging off balcony edges */}
              <mesh
                position={[bx > 0 ? -1.62 : 1.62, -0.35, 0]}
                rotation={[0, bx > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
              >
                <planeGeometry args={[14.8, 1.45]} />
                <primitive object={materials.silkValance} attach="material" />
              </mesh>
              {/* Carved timber balcony support brackets beneath overhang */}
              {[-5.2, -1.8, 1.8, 5.2].map((kz) => (
                <mesh key={kz} position={[bx > 0 ? -1.1 : 1.1, -0.32, kz]} castShadow>
                  <boxGeometry args={[0.92, 0.28, 0.28]} />
                  <primitive object={materials.darkCedar} attach="material" />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Twin hanging cylindrical silk victory banners (gyaltsen) flanking upper sanctuary */}
      {[-3.65, 3.65].map((gx) => (
        <group key={gx} position={[gx, 9.6, -2.2]}>
          <mesh>
            <cylinderGeometry args={[0.38, 0.42, 2.35, 14]} />
            <primitive object={materials.silkValance} attach="material" />
          </mesh>
          <mesh position={[0, 1.24, 0]}>
            <cylinderGeometry args={[0.46, 0.46, 0.16, 14]} />
            <primitive object={materials.gildedGold} attach="material" />
          </mesh>
          <mesh position={[0, -1.24, 0]}>
            <cylinderGeometry args={[0.48, 0.4, 0.16, 14]} />
            <primitive object={materials.antiqueGold} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Flanking brass tripod incense burners nestled beside inner sanctuary columns (clear of central aisle) */}
      {[-3.5, 3.5].map((ix) => (
        <group key={ix} position={[ix, 0, -2.4]}>
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.22, 0.42, 14]} />
            <primitive object={materials.brassLamp} attach="material" />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.24, 0.34, 0.44, 12]} />
            <primitive object={materials.crimsonLacquer} attach="material" />
          </mesh>
        </group>
      ))}

      {/* --- SIDE HANGING SILK THANGKAS ON EAST & WEST WALLS --- */}
      {[-3.4, 0.6, 4.6].map((tz, i) => (
        <React.Fragment key={tz}>
          <mesh position={[-hallW / 2 + 0.24, 3.1, tz]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.6, 3.0]} />
            <primitive object={i % 2 === 0 ? materials.thangkaA : materials.thangkaB} attach="material" />
          </mesh>
          <mesh position={[hallW / 2 - 0.24, 3.1, tz]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.6, 3.0]} />
            <primitive object={i % 2 === 0 ? materials.thangkaB : materials.thangkaA} attach="material" />
          </mesh>
        </React.Fragment>
      ))}

      {/* --- FULL NORTHERN ALTAR: BUDDHA, ATTENDANTS, OFFERINGS & BUTTER LAMPS --- */}
      <NorthernAltar materials={materials} />

      {/* --- GROUND-FLOOR SEATING, CARPET RUNNER & RITUAL DRUMS --- */}
      <PrayerHallSeating materials={materials} />

      {/* --- CALIBRATED REVERENT INTERIOR LIGHTING (Rich color depth, zero washed-out white!) --- */}
      {/* Single warm key light sculpting the golden Buddha face, hands & lotus folds */}
      <pointLight position={[0, 9.2, -1.6]} intensity={24} distance={24} decay={2} color="#ffe3b3" />
      {/* Restrained side rim accents defining Sariputra, Maudgalyayana & carved mandorla */}
      <pointLight position={[-5.8, 6.0, -2.6]} intensity={10} distance={16} decay={2} color="#ffd599" />
      <pointLight position={[5.8, 6.0, -2.6]} intensity={10} distance={16} decay={2} color="#ffd599" />
      {/* Gentle warm butter-lamp shrine glow */}
      <pointLight position={[0, 2.5, -2.8]} intensity={12} distance={12} decay={2} color="#ffc978" />
      {/* Soft cool sky fill entering through the open southern doorway */}
      <pointLight position={[0, 5.8, 7.2]} intensity={8} distance={18} decay={2} color="#c9dff0" />
    </group>
  );
}
