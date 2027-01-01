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
  "Explora el Sistema Solar": ["Explore the Solar System", "Explorez le Système solaire"],
  "Haz clic en cualquier planeta o planeta enano para ver sus datos científicos.": ["Click any planet or dwarf planet to see its scientific data.", "Cliquez sur une planète ou une planète naine pour voir ses données."],
  "☀️ El Sol": ["☀️ The Sun", "☀️ Le Soleil"],
  "✦ Planetas Enanos": ["✦ Dwarf Planets", "✦ Planètes naines"],
  "💡 Controles de vista 3D:": ["💡 3D view controls:", "💡 Commandes de la vue 3D :"],
  "• Arrastra para rotar la vista": ["• Drag to rotate the view", "• Glissez pour pivoter la vue"],
  "• Shift + arrastra para mover el centro": ["• Shift + drag to move the centre", "• Maj + glisser pour déplacer le centre"],
  "• Scroll para zoom": ["• Scroll to zoom", "• Molette pour zoomer"],
  "• Usa los sliders para control preciso": ["• Use the sliders for fine control", "• Curseurs pour un réglage précis"],
  "Tipo": ["Type", "Type"],
  "Diámetro": ["Diameter", "Diamètre"],
  "Masa": ["Mass", "Masse"],
  "Temperatura": ["Temperature", "Température"],
  "Edad": ["Age", "Âge"],
  "Composición": ["Composition", "Composition"],
  "Propiedades Físicas": ["Physical properties", "Propriétés physiques"],
  "Masa (vs Tierra)": ["Mass (vs Earth)", "Masse (vs Terre)"],
  "Gravedad superficial": ["Surface gravity", "Gravité de surface"],
  "Densidad": ["Density", "Densité"],
  "Temperatura media": ["Mean temperature", "Température moyenne"],
  "Datos Orbitales": ["Orbital data", "Données orbitales"],
  "Semieje mayor": ["Semi-major axis", "Demi-grand axe"],
  "Excentricidad": ["Eccentricity", "Excentricité"],
  "Período orbital": ["Orbital period", "Période orbitale"],
  "Período de rotación": ["Rotation period", "Période de rotation"],
  "Inclinación axial": ["Axial tilt", "Inclinaison de l’axe"],
  "Inclinación orbital": ["Orbital inclination", "Inclinaison orbitale"],
  "Características": ["Features", "Caractéristiques"],
  "Atmósfera": ["Atmosphere", "Atmosphère"],
  "Lunas": ["Moons", "Lunes"],
  "Anillos": ["Rings", "Anneaux"],
  "Campo magnético": ["Magnetic field", "Champ magnétique"],
  "Descubierto": ["Discovered", "Découverte"],
  "Gravedad relativa": ["Relative gravity", "Gravité relative"],
  "Gravedad": ["Gravity", "Gravité"],
  "Temp. media": ["Mean temp.", "Temp. moyenne"],
  "Comparador de Cuerpos Celestes": ["Celestial body comparison", "Comparateur de corps célestes"],
  "Planetas": ["Planets", "Planètes"],
  "Planetas Enanos": ["Dwarf planets", "Planètes naines"],
  "Diámetro (km)": ["Diameter (km)", "Diamètre (km)"],
  "Distancia al Sol (UA)": ["Distance from the Sun (AU)", "Distance au Soleil (UA)"],
  "Gravedad (m/s²)": ["Gravity (m/s²)", "Gravité (m/s²)"],
  "Datos Comparativos": ["Comparative data", "Données comparatives"],
  "Incluir planetas enanos": ["Include dwarf planets", "Inclure les planètes naines"],
  "Tabla de Datos": ["Data table", "Tableau de données"],
  "Cuerpo": ["Body", "Corps"],
  "Diám.": ["Diam.", "Diam."],
  "Dist.": ["Dist.", "Dist."],
  "P. Orbital": ["Orbit. period", "P. orbitale"],
  "Leyes de Kepler": ["Kepler’s laws", "Lois de Kepler"],
  "1ª Ley: Ley de las Órbitas": ["1st law: orbits", "1re loi : les orbites"],
  "2ª Ley: Ley de las Áreas": ["2nd law: areas", "2e loi : les aires"],
  "3ª Ley: Ley de los Períodos": ["3rd law: periods", "3e loi : les périodes"],
  "Verificación: T² ≈ a³": ["Check: T² ≈ a³", "Vérification : T² ≈ a³"],
  "Planeta": ["Planet", "Planète"],
  "T (años)": ["T (years)", "T (années)"],
  "Velocidad Orbital Media": ["Mean orbital speed", "Vitesse orbitale moyenne"],
  "Quiz Completado": ["Quiz completed", "Quiz terminé"],
  "Intentar de nuevo": ["Try again", "Réessayer"],
  "Quiz de Astronomía": ["Astronomy quiz", "Quiz d’astronomie"],
  "Comparar": ["Compare", "Comparer"],
  "Datos": ["Data", "Données"],
  "Sí": ["Yes", "Oui"],
  "No": ["No", "Non"],
  "Todos los planetas se mueven alrededor del Sol en órbitas elípticas, con el Sol en uno de los focos.": ["All planets move around the Sun in elliptical orbits, with the Sun at one focus.", "Toutes les planètes tournent autour du Soleil sur des orbites elliptiques, le Soleil occupant un foyer."],
  "El radio vector barre áreas iguales en tiempos iguales: el planeta va más rápido en el perihelio y más lento en el afelio.": ["The radius vector sweeps equal areas in equal times: the planet moves faster at perihelion and slower at aphelion.", "Le rayon vecteur balaie des aires égales en des temps égaux : la planète va plus vite au périhélie et plus lentement à l’aphélie."],
  "El cuadrado del período orbital es proporcional al cubo del semieje mayor de la órbita.": ["The square of the orbital period is proportional to the cube of the orbit’s semi-major axis.", "Le carré de la période orbitale est proportionnel au cube du demi-grand axe de l’orbite."],
  "(T en años, a en unidades astronómicas)": ["(T in years, a in astronomical units)", "(T en années, a en unités astronomiques)"],
  "Planetas enanos:": ["Dwarf planets:", "Planètes naines :"],
  "Tu peso en": ["Your weight on", "Votre poids sur"],
  "si pesas 70 kg en la Tierra": ["if you weigh 70 kg on Earth", "si vous pesez 70 kg sur Terre"],
  "Puntuación": ["Score", "Score"],
  "Preguntas": ["Questions", "Questions"],
  'constante': ['constant', 'constante'],
};

export function tr(es: string): string {
  return current === 'es' ? es : DICT[es]?.[current === 'en' ? 0 : 1] ?? es;
}
