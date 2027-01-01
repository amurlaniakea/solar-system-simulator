// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
export type Lang = 'es' | 'en' | 'fr';

let current: Lang = 'es';
try {
  const saved = localStorage.getItem('lang');
  if (saved === 'en' || saved === 'fr') current = saved;
} catch { /* storage unavailable */ }

export const getLang = () => current;
export function setLang(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
  try { localStorage.setItem('lang', lang); } catch { /* ignore */ }
}

// Spanish text is the key: [English, French]
const DICT: Record<string, [string, string]> = {
  'Sistema Solar Interactivo': ['Interactive Solar System', 'Système solaire interactif'],
  'Herramienta educativa de astronomía • 8 planetas + 5 planetas enanos': ['Educational astronomy tool • 8 planets + 5 dwarf planets', 'Outil éducatif d’astronomie • 8 planètes + 5 planètes naines'],
  'Tecnósfera al servicio de la Biósfera.': ['Technosphere at the service of the Biosphere.', 'La technosphère au service de la biosphère.'],
  'La Paz Es El Camino.': ['Peace Is The Way.', 'La paix est le chemin.'],
  'Simulando': ['Running', 'En cours'], 'Pausado': ['Paused', 'En pause'], 'Pausa': ['Pause', 'Pause'], 'Play': ['Play', 'Lecture'],
  'Tiempo': ['Time', 'Temps'], 'años': ['years', 'ans'], 'Velocidad': ['Speed', 'Vitesse'], 'Reiniciar': ['Reset', 'Réinitialiser'],
  'Inclinación': ['Tilt', 'Inclinaison'], 'Rotación': ['Rotation', 'Rotation'],
  'Arrastra para rotar • Shift+arrastra para mover': ['Drag to rotate • Shift+drag to move', 'Glisser : pivoter • Maj+glisser : déplacer'],
  'Órbitas': ['Orbits', 'Orbites'], 'Nombres': ['Names', 'Noms'], 'P. Enanos': ['Dwarfs', 'P. naines'], 'Asteroides': ['Asteroids', 'Astéroïdes'], 'Z. Habitable': ['Habitable z.', 'Z. habitable'],
  'Zona de Habitabilidad': ['Habitable Zone', 'Zone habitable'],
  'Cinturón de Asteroides': ['Asteroid Belt', 'Ceinture d’astéroïdes'], 'Cinturón de Kuiper': ['Kuiper Belt', 'Ceinture de Kuiper'],
  'Distancias en escala logarítmica · Tamaños no a escala': ['Distances on a logarithmic scale · Sizes not to scale', 'Distances en échelle logarithmique · Tailles non à l’échelle'],
  'Código fuente': ['Source code', 'Code source'],
  'Sol': ['Sun', 'Soleil'], 'Mercurio': ['Mercury', 'Mercure'], 'Venus': ['Venus', 'Vénus'], 'Tierra': ['Earth', 'Terre'], 'Marte': ['Mars', 'Mars'],
  'Júpiter': ['Jupiter', 'Jupiter'], 'Saturno': ['Saturn', 'Saturne'], 'Urano': ['Uranus', 'Uranus'], 'Neptuno': ['Neptune', 'Neptune'],
  'Ceres': ['Ceres', 'Cérès'], 'Plutón': ['Pluto', 'Pluton'], 'Haumea': ['Haumea', 'Hauméa'], 'Makemake': ['Makemake', 'Makémaké'], 'Eris': ['Eris', 'Éris'],
};

export function tr(es: string): string {
  return current === 'es' ? es : DICT[es]?.[current === 'en' ? 0 : 1] ?? es;
}
