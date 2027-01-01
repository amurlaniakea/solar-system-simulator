// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later

const DEG = Math.PI / 180;
const A_MIN = 0.387; // Mercury, AU
const A_MAX = 67.668; // Eris, AU
const R_MIN = 65;
const R_MAX = 650;

/** Logarithmic distance scale: AU to canvas units. */
export function auToRadius(au: number): number {
  return R_MIN + ((R_MAX - R_MIN) * Math.log(au / A_MIN)) / Math.log(A_MAX / A_MIN);
}

/** Solves Kepler's equation M = E - e sin E (Newton's method). */
export function eccentricAnomaly(M: number, e: number): number {
  const m = Math.atan2(Math.sin(M), Math.cos(M));
  let E = e < 0.8 ? m : Math.PI * Math.sign(m);
  for (let i = 0; i < 20; i++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-9) break;
  }
  return E;
}

// Approximate J2000 [longitude of ascending node, longitude of perihelion], degrees
const ORIENTATION: Record<string, [number, number]> = {
  mercury: [48.3, 77.5], venus: [76.7, 131.5], earth: [0, 102.9], mars: [49.6, 336.0],
  jupiter: [100.5, 14.7], saturn: [113.7, 92.6], uranus: [74.0, 171.0], neptune: [131.8, 45.0],
  ceres: [80.3, 153.9], pluto: [110.3, 224.1], haumea: [122.2, 1.2], makemake: [79.6, 14.6],
  eris: [35.9, 187.5],
};

/** Position from distance (AU), argument of latitude u, node and inclination (radians). */
export function toScene(au: number, u: number, node: number, inc: number) {
  const r = auToRadius(au);
  return {
    x: r * (Math.cos(node) * Math.cos(u) - Math.sin(node) * Math.sin(u) * Math.cos(inc)),
    y: r * Math.sin(u) * Math.sin(inc),
    z: r * (Math.sin(node) * Math.cos(u) + Math.cos(node) * Math.sin(u) * Math.cos(inc)),
  };
}

interface Orbit {
  id: string;
  semiMajorAxis: number;
  eccentricity: number;
  orbitalAngleRad: number;
}

/** Keplerian position for mean anomaly M (radians). */
export function orbitPosition(p: Orbit, M: number) {
  const e = p.eccentricity;
  const E = eccentricAnomaly(M, e);
  const nu = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e);
  const au = p.semiMajorAxis * (1 - e * Math.cos(E));
  const [node, peri] = ORIENTATION[p.id] ?? [0, 0];
  return toScene(au, nu + (peri - node) * DEG, node * DEG, p.orbitalAngleRad);
}
