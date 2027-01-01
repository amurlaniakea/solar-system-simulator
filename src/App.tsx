// SPDX-FileCopyrightText: 2026 Pedro Sordo Martínez <amurlaniakea@gmail.com>
// SPDX-License-Identifier: AGPL-3.0-or-later
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { planetsData, PlanetData, SUN_DATA, QUIZ_QUESTIONS, ASTEROID_BELT, KUIPER_BELT } from './data/planetData';
import { tr, trUnits, getLang, setLang, FUNFACT_FR } from './i18n';
import { auToRadius, orbitPosition, toScene } from './orbit';

type TabType = 'info' | 'compare' | 'data' | 'kepler' | 'quiz';

// 3D projection helper
function project3D(
  x: number, y: number, z: number,
  centerX: number, centerY: number,
  tilt: number, rotation: number
): { x: number; y: number; depth: number } {
  // Rotate around Y axis (horizontal rotation)
  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);
  const x1 = x * cosR - z * sinR;
  const z1 = x * sinR + z * cosR;
  const y1 = y;

  // Tilt around X axis (vertical tilt)
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const y2 = y1 * cosT - z1 * sinT;
  const z2 = y1 * sinT + z1 * cosT;

  return {
    x: centerX + x1,
    y: centerY + y2,
    depth: z2,
  };
}

// Belt particles: distance in AU, random plane (gives the belt its thickness)
function makeBelt(
  belt: { innerAU: number; outerAU: number; maxIncDeg: number; particleCount: number },
  size: [number, number], opacity: [number, number]
) {
  return Array.from({ length: belt.particleCount }, () => ({
    angle: Math.random() * Math.PI * 2,
    au: belt.innerAU + Math.random() * (belt.outerAU - belt.innerAU),
    node: Math.random() * Math.PI * 2,
    inc: (Math.random() * belt.maxIncDeg * Math.PI) / 180,
    size: size[0] + Math.random() * size[1],
    opacity: opacity[0] + Math.random() * opacity[1],
  }));
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const [planets, setPlanets] = useState<PlanetData[]>(
    planetsData.map((p) => ({ ...p, angle: p.angle }))
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData | null>(null);
  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showDwarfPlanets, setShowDwarfPlanets] = useState(true);
  const [showAsteroidBelt, setShowAsteroidBelt] = useState(true);
  const [showKuiperBelt, setShowKuiperBelt] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [uiLang, setUiLang] = useState(getLang);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState(0.3); // vertical tilt (0 = top-down, PI/2 = side view)
  const [viewRotation, setViewRotation] = useState(0); // horizontal rotation
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragMode, setDragMode] = useState<'pan' | 'rotate'>('pan');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [showHabitableZone, setShowHabitableZone] = useState(false);
  const [comparePlanets, setComparePlanets] = useState<[string, string]>(['earth', 'mars']);

  const planetsRef = useRef(planets);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const zoomRef = useRef(zoom);
  const panRef = useRef(panOffset);
  const showOrbitsRef = useRef(showOrbits);
  const showLabelsRef = useRef(showLabels);
  const showDwarfRef = useRef(showDwarfPlanets);
  const showAsteroidRef = useRef(showAsteroidBelt);
  const showKuiperRef = useRef(showKuiperBelt);
  const hoveredRef = useRef(hoveredPlanet);
  const selectedRef = useRef(selectedPlanet);
  const showHabitableRef = useRef(showHabitableZone);
  const tiltRef = useRef(tilt);
  const rotRef = useRef(viewRotation);

  useEffect(() => { planetsRef.current = planets; }, [planets]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { panRef.current = panOffset; }, [panOffset]);
  useEffect(() => { showOrbitsRef.current = showOrbits; }, [showOrbits]);
  useEffect(() => { showLabelsRef.current = showLabels; }, [showLabels]);
  useEffect(() => { showDwarfRef.current = showDwarfPlanets; }, [showDwarfPlanets]);
  useEffect(() => { showAsteroidRef.current = showAsteroidBelt; }, [showAsteroidBelt]);
  useEffect(() => { showKuiperRef.current = showKuiperBelt; }, [showKuiperBelt]);
  useEffect(() => { hoveredRef.current = hoveredPlanet; }, [hoveredPlanet]);
  useEffect(() => { selectedRef.current = selectedPlanet; }, [selectedPlanet]);
  useEffect(() => { showHabitableRef.current = showHabitableZone; }, [showHabitableZone]);
  useEffect(() => { tiltRef.current = tilt; }, [tilt]);
  useEffect(() => { rotRef.current = viewRotation; }, [viewRotation]);

  const asteroidParticles = useMemo(() => makeBelt(ASTEROID_BELT, [0.8, 1.6], [0.55, 0.4]), []);
  const kuiperParticles = useMemo(() => makeBelt(KUIPER_BELT, [0.9, 1.2], [0.4, 0.35]), []);

  const drawSolarSystem = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2 + panRef.current.x;
    const centerY = height / 2 + panRef.current.y;
    const z = zoomRef.current;
    const t = tiltRef.current;
    const rot = rotRef.current;

    // Background
    const bgGrad = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.7);
    bgGrad.addColorStop(0, '#0d1137');
    bgGrad.addColorStop(0.5, '#0a0a2e');
    bgGrad.addColorStop(1, '#050520');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Stars
    for (let i = 0; i < 300; i++) {
      const sx = ((42 * (i + 1) * 7919) % width);
      const sy = ((42 * (i + 1) * 6271) % height);
      const size = ((i * 3) % 4) * 0.4 + 0.3;
      const twinkle = Math.sin(Date.now() * 0.001 + i) * 0.2 + 0.6;
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * (0.3 + ((i * 7) % 7) / 10)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Habitable zone
    if (showHabitableRef.current) {
      const innerR = auToRadius(0.95) * z;
      const outerR = auToRadius(1.67) * z;
      // Draw as projected ellipse
      const steps = 60;
      ctx.fillStyle = 'rgba(0, 255, 100, 0.04)';
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = Math.cos(a) * outerR;
        const pz = Math.sin(a) * outerR;
        const proj = project3D(px, 0, pz, centerX, centerY, t, rot);
        if (i === 0) ctx.moveTo(proj.x, proj.y);
        else ctx.lineTo(proj.x, proj.y);
      }
      for (let i = steps; i >= 0; i--) {
        const a = (i / steps) * Math.PI * 2;
        const px = Math.cos(a) * innerR;
        const pz = Math.sin(a) * innerR;
        const proj = project3D(px, 0, pz, centerX, centerY, t, rot);
        ctx.lineTo(proj.x, proj.y);
      }
      ctx.closePath();
      ctx.fill();

      // Border lines
      ctx.strokeStyle = 'rgba(0, 255, 100, 0.2)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const proj = project3D(Math.cos(a) * outerR, 0, Math.sin(a) * outerR, centerX, centerY, t, rot);
        if (i === 0) ctx.moveTo(proj.x, proj.y);
        else ctx.lineTo(proj.x, proj.y);
      }
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const proj = project3D(Math.cos(a) * innerR, 0, Math.sin(a) * innerR, centerX, centerY, t, rot);
        if (i === 0) ctx.moveTo(proj.x, proj.y);
        else ctx.lineTo(proj.x, proj.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      const labelProj = project3D(0, 0, -(innerR + 5), centerX, centerY, t, rot);
      ctx.fillStyle = 'rgba(0, 255, 100, 0.5)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tr('Zona de Habitabilidad'), labelProj.x, labelProj.y);
    }

    // Collect all drawable items for depth sorting
    interface Drawable {
      depth: number;
      draw: () => void;
    }
    const drawables: Drawable[] = [];

    // Orbit paths
    if (showOrbitsRef.current) {
      planetsRef.current.forEach((planet) => {
        const isDwarf = planet.type === 'dwarf';
        if (isDwarf && !showDwarfRef.current) return;

        const steps = 180;

        drawables.push({
          depth: -10000, // orbits always behind
          draw: () => {
            const isSelected = selectedRef.current?.id === planet.id;
            ctx.strokeStyle = isSelected
              ? `${planet.color}60`
              : isDwarf
                ? 'rgba(255, 255, 255, 0.12)'
                : 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = isSelected ? 1.5 : isDwarf ? 0.3 : 0.5;
            if (isDwarf) ctx.setLineDash([3, 4]);
            else ctx.setLineDash([]);

            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
              const pos = orbitPosition(planet, (i / steps) * Math.PI * 2);
              const proj = project3D(pos.x * z, pos.y * z, pos.z * z, centerX, centerY, t, rot);
              if (i === 0) ctx.moveTo(proj.x, proj.y);
              else ctx.lineTo(proj.x, proj.y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
          },
        });
      });
    }

    // Belts: the far half is drawn behind the Sun, the near half in front
    const drawBelt = (
      particles: ReturnType<typeof makeBelt>, rgb: string, scale: number, front: boolean
    ) => {
      particles.forEach((p) => {
        const pos = toScene(p.au, p.angle, p.node, p.inc);
        const proj = project3D(pos.x * z, pos.y * z, pos.z * z, centerX, centerY, t, rot);
        if (proj.depth >= 0 !== front) return;
        ctx.fillStyle = `rgba(${rgb}, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, Math.max(0.6, p.size * z * scale), 0, Math.PI * 2);
        ctx.fill();
      });
    };
    const drawBeltLabel = (text: string, au: number, angle: number, color: string) => {
      const pos = toScene(au, angle, 0, 0);
      const proj = project3D(pos.x * z, 0, pos.z * z, centerX, centerY, t, rot);
      ctx.fillStyle = color;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text, proj.x, proj.y - 8);
    };
    [false, true].forEach((front) => {
      drawables.push({
        depth: front ? 0.5 : -5000,
        draw: () => {
          if (showAsteroidRef.current) {
            drawBelt(asteroidParticles, '205, 185, 150', 1, front);
            if (front) drawBeltLabel(tr('Cinturón de Asteroides'), 2.7, Math.PI * 0.25, 'rgba(225, 205, 170, 0.9)');
          }
          if (showKuiperRef.current) {
            drawBelt(kuiperParticles, '120, 155, 215', 0.9, front);
            if (front) drawBeltLabel(tr('Cinturón de Kuiper'), 40, Math.PI * 1.75, 'rgba(140, 170, 220, 0.7)');
          }
        },
      });
    });

    // Sun (always at center)
    const sunProj = project3D(0, 0, 0, centerX, centerY, t, rot);
    drawables.push({
      depth: sunProj.depth,
      draw: () => {
        const sunRadius = 30 * z;
        // Glow
        const sunGlow = ctx.createRadialGradient(sunProj.x, sunProj.y, 0, sunProj.x, sunProj.y, sunRadius * 2.5);
        sunGlow.addColorStop(0, 'rgba(255, 255, 200, 0.3)');
        sunGlow.addColorStop(0.5, 'rgba(255, 150, 0, 0.08)');
        sunGlow.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunRadius * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Body
        const sunGrad = ctx.createRadialGradient(
          sunProj.x - sunRadius * 0.2, sunProj.y - sunRadius * 0.2, 0,
          sunProj.x, sunProj.y, sunRadius
        );
        sunGrad.addColorStop(0, '#fffbe6');
        sunGrad.addColorStop(0.2, '#ffdd44');
        sunGrad.addColorStop(0.6, '#ffaa00');
        sunGrad.addColorStop(1, '#ff6600');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunRadius, 0, Math.PI * 2);
        ctx.fill();

        // Corona
        const coronaGrad = ctx.createRadialGradient(sunProj.x, sunProj.y, sunRadius * 0.9, sunProj.x, sunProj.y, sunRadius * 1.5);
        coronaGrad.addColorStop(0, 'rgba(255, 200, 50, 0.15)');
        coronaGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
        ctx.fillStyle = coronaGrad;
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        if (showLabelsRef.current) {
          ctx.fillStyle = 'rgba(255, 220, 100, 0.7)';
          ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(tr('Sol'), sunProj.x, sunProj.y - sunRadius - 8);
        }
      },
    });

    // Planets
    planetsRef.current.forEach((planet) => {
      const isDwarf = planet.type === 'dwarf';
      if (isDwarf && !showDwarfRef.current) return;

      const pos = orbitPosition(planet, planet.angle);
      const proj = project3D(pos.x * z, pos.y * z, pos.z * z, centerX, centerY, t, rot);
      const r = planet.radius * z * (isDwarf ? 0.8 : 1);

      const isHovered = hoveredRef.current === planet.id;
      const isSelected = selectedRef.current?.id === planet.id;

      drawables.push({
        depth: proj.depth,
        draw: () => {
          // Trail
          ctx.strokeStyle = isDwarf ? `${planet.color}15` : `${planet.color}25`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (let i = 0; i < 15; i++) {
            const trailAngle = planet.angle - i * 0.025;
            const tp = orbitPosition(planet, trailAngle);
            const tproj = project3D(tp.x * z, tp.y * z, tp.z * z, centerX, centerY, t, rot);
            if (i === 0) ctx.moveTo(tproj.x, tproj.y);
            else ctx.lineTo(tproj.x, tproj.y);
          }
          ctx.stroke();

          // Glow for selected/hovered
          if (isHovered || isSelected) {
            const glowGrad = ctx.createRadialGradient(proj.x, proj.y, r, proj.x, proj.y, r * 3);
            glowGrad.addColorStop(0, `${planet.color}40`);
            glowGrad.addColorStop(1, `${planet.color}00`);
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, r * 3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Dwarf planet indicator ring
          if (isDwarf) {
            ctx.strokeStyle = `${planet.color}60`;
            ctx.lineWidth = 0.8;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, r + 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Planet body
          const pGrad = ctx.createRadialGradient(
            proj.x - r * 0.3, proj.y - r * 0.3, 0,
            proj.x, proj.y, r
          );
          pGrad.addColorStop(0, lightenColor(planet.color, 50));
          pGrad.addColorStop(0.7, planet.color);
          pGrad.addColorStop(1, planet.colorDark);
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
          ctx.fill();

          // Special planet details
          if (planet.id === 'saturn') {
            ctx.strokeStyle = '#c4a96a80';
            ctx.lineWidth = 2.5 * z;
            ctx.beginPath();
            ctx.ellipse(proj.x, proj.y, r * 2.2, r * 0.4, 0.4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#a0885060';
            ctx.lineWidth = 1.5 * z;
            ctx.beginPath();
            ctx.ellipse(proj.x, proj.y, r * 1.7, r * 0.3, 0.4, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (planet.id === 'jupiter') {
            ctx.save();
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
            ctx.clip();
            for (let i = -3; i <= 3; i++) {
              ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 120, 60, 0.3)' : 'rgba(220, 180, 120, 0.2)';
              ctx.fillRect(proj.x - r, proj.y + i * r * 0.25 - r * 0.08, r * 2, r * 0.16);
            }
            ctx.fillStyle = 'rgba(200, 80, 40, 0.5)';
            ctx.beginPath();
            ctx.ellipse(proj.x + r * 0.3, proj.y + r * 0.2, r * 0.25, r * 0.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          if (planet.id === 'earth') {
            ctx.save();
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = 'rgba(60, 160, 60, 0.4)';
            ctx.beginPath();
            ctx.ellipse(proj.x - r * 0.2, proj.y - r * 0.1, r * 0.4, r * 0.3, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.beginPath();
            ctx.ellipse(proj.x, proj.y - r * 0.3, r * 0.5, r * 0.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          if (planet.id === 'mars') {
            ctx.save();
            ctx.beginPath();
            ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.beginPath();
            ctx.ellipse(proj.x, proj.y - r * 0.7, r * 0.4, r * 0.15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Label
          if (showLabelsRef.current || isHovered || isSelected) {
            const labelColor = isDwarf ? 'rgba(255, 255, 255, 0.5)' : (isHovered || isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.7)');
            ctx.fillStyle = labelColor;
            ctx.font = `${isHovered || isSelected ? 'bold ' : ''}${isDwarf ? '9' : '11'}px "Segoe UI", Arial, sans-serif`;
            ctx.textAlign = 'center';
            const labelText = isDwarf ? `✦ ${tr(planet.nameEs)}` : tr(planet.nameEs);
            ctx.fillText(labelText, proj.x, proj.y - r - 6 * z);
          }
        },
      });
    });

    // Sort by depth (back to front) and draw
    drawables.sort((a, b) => a.depth - b.depth);
    drawables.forEach((d) => d.draw());

    // HUD
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tr('Distancias en escala logarítmica · Tamaños no a escala'), width / 2, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Zoom: ${(z * 100).toFixed(0)}%  |  ${tr('Inclinación')}: ${(t * 180 / Math.PI).toFixed(0)}°  |  ${tr('Rotación')}: ${(rot * 180 / Math.PI).toFixed(0)}°`, 10, height - 10);

  }, [asteroidParticles, kuiperParticles]);

  const animate = useCallback(() => {
    if (isPlayingRef.current) {
      setPlanets((prev) =>
        prev.map((planet) => ({
          ...planet,
          angle: planet.angle + planet.speed * 0.008 * speedRef.current,
        }))
      );
      setElapsedTime((prev) => prev + (0.008 * speedRef.current) / (2 * Math.PI));
      // Belts follow Kepler's third law: n = a^-1.5 in Earth units
      asteroidParticles.forEach((p) => {
        p.angle += Math.pow(p.au, -1.5) * 0.008 * speedRef.current;
      });
      kuiperParticles.forEach((p) => {
        p.angle += Math.pow(p.au, -1.5) * 0.008 * speedRef.current;
      });
    }
    drawSolarSystem();
    animationRef.current = requestAnimationFrame(animate);
  }, [drawSolarSystem, asteroidParticles, kuiperParticles]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationRef.current);
    };
  }, [animate]);

  // Get projected position of a planet for hit testing
  const getPlanetScreenPos = useCallback((planet: PlanetData) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const centerX = canvas.width / 2 + panOffset.x;
    const centerY = canvas.height / 2 + panOffset.y;
    const pos = orbitPosition(planet, planet.angle);
    return project3D(pos.x * zoom, pos.y * zoom, pos.z * zoom, centerX, centerY, tilt, viewRotation);
  }, [panOffset, zoom, tilt, viewRotation]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let clicked: PlanetData | null = null;
    let minDist = Infinity;

    planets.forEach((planet) => {
      if (planet.type === 'dwarf' && !showDwarfPlanets) return;
      const pos = getPlanetScreenPos(planet);
      if (!pos) return;
      const dist = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
      const hitRadius = planet.radius * zoom * (planet.type === 'dwarf' ? 0.8 : 1) + 8;
      if (dist <= hitRadius && dist < minDist) {
        minDist = dist;
        clicked = planet;
      }
    });
    setSelectedPlanet(clicked);
    if (clicked) setActiveTab('info');
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (dragMode === 'pan') {
        setPanOffset({ x: panOffset.x + dx, y: panOffset.y + dy });
      } else {
        setViewRotation(rotRef.current + dx * 0.005);
        setTilt(Math.max(-Math.PI / 2, Math.min(Math.PI / 2, tiltRef.current + dy * 0.005)));
      }
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let found = false;
    planets.forEach((planet) => {
      if (planet.type === 'dwarf' && !showDwarfPlanets) return;
      const pos = getPlanetScreenPos(planet);
      if (!pos) return;
      const dist = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
      const hitRadius = planet.radius * zoom * (planet.type === 'dwarf' ? 0.8 : 1) + 8;
      if (dist <= hitRadius) {
        setHoveredPlanet(planet.id);
        canvas.style.cursor = 'pointer';
        found = true;
      }
    });
    if (!found) {
      setHoveredPlanet(null);
      canvas.style.cursor = isDragging ? 'grabbing' : 'grab';
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0 && !hoveredPlanet) {
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setDragMode(e.shiftKey ? 'pan' : 'rotate');
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.max(0.2, Math.min(3, prev + delta)));
  };

  const speedOptions = [0.25, 0.5, 1, 2, 5, 10, 50];
  const yearsElapsed = elapsedTime.toFixed(2);

  return (
    <div className="w-full h-screen bg-[#050520] flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 bg-gradient-to-r from-[#0a0a2e] via-[#12124a] to-[#0a0a2e] border-b border-indigo-800/30 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🪐</span>
          <div>
            <h1 className="text-lg md:text-xl font-bold text-white tracking-wide">
              {tr('Sistema Solar Interactivo')}
            </h1>
            <p className="text-indigo-400 text-[10px] md:text-xs">
              {tr('Herramienta educativa de astronomía • 8 planetas + 5 planetas enanos')} • {tr('Tecnósfera al servicio de la Biósfera.')}
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-4 text-xs text-indigo-300">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            {tr(isPlaying ? 'Simulando' : 'Pausado')}
          </span>
          <span>{tr('Tiempo')}: {yearsElapsed} {tr('años')}</span>
        </div>
        <div className="flex gap-1">
          {(['es', 'en', 'fr'] as const).map((l) => (
            <button
              key={l}
              onClick={() => { setLang(l); setUiLang(l); }}
              aria-pressed={uiLang === l}
              className={`px-2 py-0.5 rounded text-[11px] uppercase ${uiLang === l ? 'bg-indigo-600 text-white' : 'text-indigo-300 hover:text-white'}`}
            >{l}</button>
          ))}
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Canvas area */}
        <div className="flex-1 relative min-h-[300px]">
          <canvas
            ref={canvasRef}
            className="w-full h-full cursor-grab"
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          />

          {/* 3D View Controls */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
              className="w-7 h-7 rounded-lg bg-indigo-900/80 hover:bg-indigo-700 text-white flex items-center justify-center text-sm backdrop-blur-sm border border-indigo-700/30"
            >+</button>
            <button
              onClick={() => setZoom((z) => Math.max(0.2, z - 0.2))}
              className="w-7 h-7 rounded-lg bg-indigo-900/80 hover:bg-indigo-700 text-white flex items-center justify-center text-sm backdrop-blur-sm border border-indigo-700/30"
            >−</button>
            <div className="w-7 h-px bg-indigo-700/30 my-0.5" />
            <button
              onClick={() => { setZoom(1); setPanOffset({ x: 0, y: 0 }); setTilt(0.3); setViewRotation(0); }}
              className="w-7 h-7 rounded-lg bg-indigo-900/80 hover:bg-indigo-700 text-white flex items-center justify-center text-[10px] backdrop-blur-sm border border-indigo-700/30"
              title="Restablecer vista"
            >⌂</button>
          </div>

          {/* Tilt/Rotate slider */}
          <div className="absolute bottom-14 left-3 bg-indigo-950/80 backdrop-blur-sm border border-indigo-700/30 rounded-lg p-2 space-y-2 w-36">
            <div>
              <label className="text-[9px] text-indigo-400 block mb-0.5">{tr('Inclinación')}: {(tilt * 180 / Math.PI).toFixed(0)}°</label>
              <input
                type="range"
                min={-Math.PI / 2}
                max={Math.PI / 2}
                step={0.01}
                value={tilt}
                onChange={(e) => setTilt(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-indigo-900 rounded-full appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
            <div>
              <label className="text-[9px] text-indigo-400 block mb-0.5">{tr('Rotación')}: {(viewRotation * 180 / Math.PI).toFixed(0)}°</label>
              <input
                type="range"
                min={-Math.PI}
                max={Math.PI}
                step={0.01}
                value={viewRotation}
                onChange={(e) => setViewRotation(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-indigo-900 rounded-full appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
            <p className="text-[8px] text-indigo-500">{tr('Arrastra para rotar • Shift+arrastra para mover')}</p>
          </div>

          {/* Toggle buttons */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            <button
              onClick={() => setShowOrbits(!showOrbits)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showOrbits ? 'bg-indigo-600/80 border-indigo-500 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >{tr('Órbitas')}</button>
            <button
              onClick={() => setShowLabels(!showLabels)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showLabels ? 'bg-indigo-600/80 border-indigo-500 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >{tr('Nombres')}</button>
            <button
              onClick={() => setShowDwarfPlanets(!showDwarfPlanets)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showDwarfPlanets ? 'bg-purple-600/80 border-purple-500 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >{tr('P. Enanos')}</button>
            <button
              onClick={() => setShowAsteroidBelt(!showAsteroidBelt)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showAsteroidBelt ? 'bg-amber-700/80 border-amber-600 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >{tr('Asteroides')}</button>
            <button
              onClick={() => setShowKuiperBelt(!showKuiperBelt)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showKuiperBelt ? 'bg-cyan-800/80 border-cyan-600 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >Kuiper</button>
            <button
              onClick={() => setShowHabitableZone(!showHabitableZone)}
              className={`px-2 py-1 rounded text-[10px] font-medium backdrop-blur-sm border ${showHabitableZone ? 'bg-green-600/80 border-green-500 text-white' : 'bg-indigo-900/60 border-indigo-700/30 text-indigo-400'}`}
            >{tr('Z. Habitable')}</button>
          </div>

          {/* Planet legend */}
          <div className="absolute bottom-3 left-3 right-44 flex flex-wrap gap-1">
            {planets.map((p) => (
              <button
                key={p.id}
                onClick={() => { setSelectedPlanet(p); setActiveTab('info'); }}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] transition-all border ${
                  selectedPlanet?.id === p.id
                    ? 'border-white/40 bg-white/10 text-white'
                    : p.type === 'dwarf'
                      ? 'border-purple-800/30 bg-purple-950/30 text-purple-300 hover:text-white hover:bg-purple-900/20'
                      : 'border-transparent bg-black/30 text-indigo-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
                {p.type === 'dwarf' ? `✦${tr(p.nameEs)}` : tr(p.nameEs)}
              </button>
            ))}
          </div>
        </div>

        {/* Side panel */}
        <div className="lg:w-[380px] bg-[#0a0f2e]/95 backdrop-blur-md border-l border-indigo-900/30 flex flex-col overflow-hidden shrink-0 max-h-[50vh] lg:max-h-full">
          {/* Tabs */}
          <div className="flex border-b border-indigo-900/30 shrink-0">
            {([
              ['info', '📋 Info'],
              ['compare', `⚖️ ${tr('Comparar')}`],
              ['data', `📊 ${tr('Datos')}`],
              ['kepler', '🔬 Kepler'],
              ['quiz', '🎓 Quiz'],
            ] as [TabType, string][]).map(([tab, label]) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-2 py-2 text-[10px] md:text-xs font-medium transition-all ${
                  activeTab === tab
                    ? 'text-white bg-indigo-600/30 border-b-2 border-indigo-400'
                    : 'text-indigo-400 hover:text-white hover:bg-indigo-900/20'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'info' && <InfoPanel planet={selectedPlanet} onClose={() => setSelectedPlanet(null)} />}
            {activeTab === 'compare' && (
              <ComparePanel
                planets={planets}
                selected={comparePlanets}
                onChange={setComparePlanets}
              />
            )}
            {activeTab === 'data' && <DataPanel planets={planets} />}
            {activeTab === 'kepler' && <KeplerPanel planets={planets} />}
            {activeTab === 'quiz' && <QuizPanel />}
          </div>
        </div>
      </div>

      {/* Bottom controls */}
      <div className="bg-[#0a0f2e]/95 backdrop-blur-md border-t border-indigo-900/30 px-3 py-2 shrink-0">
        <div className="flex flex-wrap items-center justify-center gap-3 md:gap-6">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all shadow-lg shadow-indigo-500/20"
          >
            {isPlaying ? <><PauseIcon /> {tr('Pausa')}</> : <><PlayIcon /> {tr('Play')}</>}
          </button>

          <div className="flex items-center gap-2">
            <span className="text-indigo-400 text-xs hidden md:inline">{tr('Velocidad')}:</span>
            <div className="flex gap-0.5">
              {speedOptions.map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2 py-1 rounded text-[10px] md:text-xs font-medium transition-all ${
                    speed === s
                      ? 'bg-indigo-500 text-white shadow-md'
                      : 'bg-indigo-900/50 text-indigo-400 hover:bg-indigo-800/50 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              setPlanets(planetsData.map((p) => ({ ...p, angle: p.angle })));
              setSelectedPlanet(null);
              setElapsedTime(0);
              setZoom(1);
              setPanOffset({ x: 0, y: 0 });
              setTilt(0.3);
              setViewRotation(0);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-900/50 hover:bg-indigo-800/50 text-indigo-300 hover:text-white text-sm transition-all border border-indigo-700/30"
          >
            <ResetIcon /> <span className="hidden md:inline">{tr('Reiniciar')}</span>
          </button>
        </div>
      </div>
      <footer className="shrink-0 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 py-1.5 text-[11px] text-indigo-300 bg-indigo-950/80 border-t border-indigo-800/40">
        <span>© 2026 Pedro Sordo Martínez</span>
        <a href="https://github.com/amurlaniakea/solar-system-simulator" target="_blank" rel="noopener" className="underline hover:text-white">{tr('Código fuente')}</a>
        <a href="https://github.com/amurlaniakea/solar-system-simulator/blob/main/LICENSE" target="_blank" rel="noopener" className="underline hover:text-white">AGPL-3.0-or-later</a>
        <a href="https://dev.to/magopredator" target="_blank" rel="me noopener" className="font-bold hover:underline">
          <span className="text-green-400">MagoPredator</span> <span className="text-red-500">SPAIN</span>
        </a>
        <span className="italic">{tr('La Paz Es El Camino.')}</span>
      </footer>
    </div>
  );
}

// ===== SUB-COMPONENTS =====

function InfoPanel({ planet, onClose }: { planet: PlanetData | null; onClose: () => void }) {
  if (!planet) {
    return (
      <div className="text-center py-6">
        <div className="text-4xl mb-3">🔭</div>
        <h3 className="text-white font-medium mb-2">{tr('Explora el Sistema Solar')}</h3>
        <p className="text-indigo-400 text-sm mb-4">
          {tr('Haz clic en cualquier planeta o planeta enano para ver sus datos científicos.')}
        </p>

        <div className="text-left space-y-3">
          <div>
            <h4 className="text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-1.5">{tr('☀️ El Sol')}</h4>
            <div className="bg-indigo-900/30 rounded-lg p-3 space-y-1">
              <InfoLine label={tr('Tipo')} value={tr(SUN_DATA.type)} />
              <InfoLine label={tr('Diámetro')} value={SUN_DATA.diameter} />
              <InfoLine label={tr('Masa')} value={SUN_DATA.mass} />
              <InfoLine label={tr('Temperatura')} value={tr(SUN_DATA.temperature)} />
              <InfoLine label={tr('Edad')} value={tr(SUN_DATA.age)} />
              <InfoLine label={tr('Composición')} value={tr(SUN_DATA.composition)} />
            </div>
          </div>

          <div>
            <h4 className="text-purple-300 text-xs font-semibold uppercase tracking-wider mb-1.5">{tr('✦ Planetas Enanos')}</h4>
            <div className="bg-purple-900/20 rounded-lg p-2.5 text-[10px] text-purple-200 space-y-1">
              <p>• <strong>{tr('Ceres')}</strong> — {tr('Cinturón de asteroides')} (2.77 {getLang() === 'en' ? 'AU' : 'UA'})</p>
              <p>• <strong>{tr('Plutón')}</strong> — {tr('Cinturón de Kuiper')} (39.5 {getLang() === 'en' ? 'AU' : 'UA'})</p>
              <p>• <strong>{tr('Haumea')}</strong> — {tr('Cinturón de Kuiper')} (43.3 {getLang() === 'en' ? 'AU' : 'UA'})</p>
              <p>• <strong>{tr('Makemake')}</strong> — {tr('Cinturón de Kuiper')} (45.4 {getLang() === 'en' ? 'AU' : 'UA'})</p>
              <p>• <strong>{tr('Eris')}</strong> — {tr('Disco disperso')} (67.7 {getLang() === 'en' ? 'AU' : 'UA'})</p>
            </div>
          </div>

          <div className="bg-indigo-900/20 rounded-lg p-2.5 text-[10px] text-indigo-300">
            <p className="font-medium text-indigo-200 mb-1">{tr('💡 Controles de vista 3D:')}</p>
            <p>{tr('• Arrastra para rotar la vista')}</p>
            <p>{tr('• Shift + arrastra para mover el centro')}</p>
            <p>{tr('• Scroll para zoom')}</p>
            <p>{tr('• Usa los sliders para control preciso')}</p>
          </div>
        </div>
      </div>
    );
  }

  const typeColors: Record<string, string> = {
    rocky: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    gas_giant: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    ice_giant: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    dwarf: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  };

  const isDwarf = planet.type === 'dwarf';

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-full shadow-lg relative"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${lightenColor(planet.color, 50)}, ${planet.color}, ${planet.colorDark})`,
              boxShadow: `0 0 20px ${planet.color}40`,
            }}
          />
          <div>
            <h2 className="text-xl font-bold text-white">
              {isDwarf && <span className="text-purple-400 text-sm mr-1">✦</span>}
              {tr(planet.nameEs)}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-indigo-400 text-xs">{planet.name}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${typeColors[planet.type]}`}>
                {tr(planet.typeEs)}
              </span>
            </div>
          </div>
        </div>
        <button onClick={onClose} className="text-indigo-400 hover:text-white transition-colors text-lg">✕</button>
      </div>

      {/* Fun fact */}
      <div className="bg-gradient-to-r from-indigo-900/40 to-purple-900/40 rounded-lg p-3 mb-4 border border-indigo-700/20">
        <p className="text-indigo-200 text-xs italic">💡 {getLang() === 'es' ? planet.funFactEs : getLang() === 'en' ? planet.funFact : FUNFACT_FR[planet.id]}</p>
      </div>

      {/* Physical properties */}
      <Section title={tr('Propiedades Físicas')}>
        <InfoLine label={tr('Diámetro')} value={`${planet.diameter.toLocaleString()} km`} />
        <InfoLine label={tr('Masa')} value={planet.mass} />
        <InfoLine label={tr('Masa (vs Tierra)')} value={`${planet.massValue}x`} />
        <InfoLine label={tr('Gravedad superficial')} value={`${planet.gravity} m/s²`} />
        <InfoLine label={tr('Densidad')} value={`${planet.density} g/cm³`} />
        <InfoLine label={tr('Temperatura media')} value={`${planet.meanTempC}°C`} />
      </Section>

      {/* Orbital data */}
      <Section title={tr('Datos Orbitales')}>
        <InfoLine label={tr('Semieje mayor')} value={`${planet.semiMajorAxis} UA`} />
        <InfoLine label={tr('Excentricidad')} value={planet.eccentricity.toString()} />
        <InfoLine label={tr('Período orbital')} value={trUnits(planet.orbitalPeriodDisplay)} />
        <InfoLine label={tr('Período de rotación')} value={`${Math.abs(planet.rotationPeriodHours).toFixed(1)} h${planet.rotationPeriodHours < 0 ? ` (${tr('retrógrado')})` : ''}`} />
        <InfoLine label={tr('Inclinación axial')} value={`${planet.axialTilt}°`} />
        <InfoLine label={tr('Inclinación orbital')} value={`${planet.orbitalInclination}°`} />
      </Section>

      {/* Environment */}
      <Section title={tr('Características')}>
        <InfoLine label={tr('Atmósfera')} value={tr(planet.atmosphere)} />
        <InfoLine label={tr('Lunas')} value={planet.moons.toString()} />
        <InfoLine label={tr('Anillos')} value={tr(planet.hasRings ? 'Sí' : 'No')} />
        <InfoLine label={tr('Campo magnético')} value={tr(planet.magneticField ? 'Sí' : 'No')} />
        <InfoLine label={tr('Descubierto')} value={tr(planet.knownSince)} />
      </Section>

      {/* Gravity comparison */}
      <Section title={tr('Gravedad relativa')}>
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-indigo-400">
            <span>{planet.gravity} m/s²</span>
            <span>{tr("Tierra")}: 9.81 m/s²</span>
          </div>
          <div className="h-2 bg-indigo-900/50 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, (planet.gravity / 24.79) * 100)}%`,
                backgroundColor: planet.color,
              }}
            />
          </div>
          <p className="text-[10px] text-indigo-500">
            {tr("Tu peso en")} {tr(planet.nameEs)}: {((70 * planet.gravity) / 9.81).toFixed(1)} kg ({tr("si pesas 70 kg en la Tierra")})
          </p>
        </div>
      </Section>
    </div>
  );
}

function ComparePanel({ planets, selected, onChange }: { planets: PlanetData[]; selected: [string, string]; onChange: (v: [string, string]) => void }) {
  const p1 = planets.find((p) => p.id === selected[0])!;
  const p2 = planets.find((p) => p.id === selected[1])!;

  if (!p1 || !p2) return null;

  const comparisons = [
    { label: tr('Diámetro'), v1: p1.diameter, v2: p2.diameter, unit: 'km', format: (v: number) => v.toLocaleString() },
    { label: tr('Gravedad'), v1: p1.gravity, v2: p2.gravity, unit: 'm/s²', format: (v: number) => v.toFixed(2) },
    { label: tr('Densidad'), v1: p1.density, v2: p2.density, unit: 'g/cm³', format: (v: number) => v.toFixed(2) },
    { label: tr('Masa (vs Tierra)'), v1: p1.massValue, v2: p2.massValue, unit: 'x', format: (v: number) => v.toFixed(3) },
    { label: tr('Lunas'), v1: p1.moons, v2: p2.moons, unit: '', format: (v: number) => v.toString() },
    { label: tr('Temp. media'), v1: p1.meanTempC, v2: p2.meanTempC, unit: '°C', format: (v: number) => v.toString() },
    { label: tr('Período orbital'), v1: p1.orbitalPeriodDays, v2: p2.orbitalPeriodDays, unit: tr('días'), format: (v: number) => v.toLocaleString() },
  ];

  return (
    <div className="animate-fadeIn">
      <h3 className="text-white font-semibold mb-3 text-sm">{tr('Comparador de Cuerpos Celestes')}</h3>
      <div className="flex gap-2 mb-4">
        <select
          value={selected[0]}
          onChange={(e) => onChange([e.target.value, selected[1]])}
          className="flex-1 bg-indigo-900/50 border border-indigo-700/30 rounded-lg px-2 py-1.5 text-white text-xs"
        >
          <optgroup label={tr('Planetas')}>
            {planets.filter(p => p.type !== 'dwarf').map((p) => (
              <option key={p.id} value={p.id}>{tr(p.nameEs)}</option>
            ))}
          </optgroup>
          <optgroup label={tr('Planetas Enanos')}>
            {planets.filter(p => p.type === 'dwarf').map((p) => (
              <option key={p.id} value={p.id}>✦ {tr(p.nameEs)}</option>
            ))}
          </optgroup>
        </select>
        <span className="text-indigo-400 self-center text-xs">vs</span>
        <select
          value={selected[1]}
          onChange={(e) => onChange([selected[0], e.target.value])}
          className="flex-1 bg-indigo-900/50 border border-indigo-700/30 rounded-lg px-2 py-1.5 text-white text-xs"
        >
          <optgroup label={tr('Planetas')}>
            {planets.filter(p => p.type !== 'dwarf').map((p) => (
              <option key={p.id} value={p.id}>{tr(p.nameEs)}</option>
            ))}
          </optgroup>
          <optgroup label={tr('Planetas Enanos')}>
            {planets.filter(p => p.type === 'dwarf').map((p) => (
              <option key={p.id} value={p.id}>✦ {tr(p.nameEs)}</option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* Visual comparison */}
      <div className="flex items-center justify-center gap-6 mb-4 py-3 bg-indigo-900/20 rounded-lg">
        <div className="text-center">
          <div
            className="rounded-full mx-auto mb-1"
            style={{
              width: `${Math.max(8, Math.min(60, p1.radius * 3))}px`,
              height: `${Math.max(8, Math.min(60, p1.radius * 3))}px`,
              background: `radial-gradient(circle at 30% 30%, ${lightenColor(p1.color, 40)}, ${p1.color})`,
            }}
          />
          <span className="text-[10px] text-indigo-300">{p1.type === 'dwarf' ? '✦ ' : ''}{tr(p1.nameEs)}</span>
        </div>
        <span className="text-indigo-500 text-lg">⚡</span>
        <div className="text-center">
          <div
            className="rounded-full mx-auto mb-1"
            style={{
              width: `${Math.max(8, Math.min(60, p2.radius * 3))}px`,
              height: `${Math.max(8, Math.min(60, p2.radius * 3))}px`,
              background: `radial-gradient(circle at 30% 30%, ${lightenColor(p2.color, 40)}, ${p2.color})`,
            }}
          />
          <span className="text-[10px] text-indigo-300">{p2.type === 'dwarf' ? '✦ ' : ''}{tr(p2.nameEs)}</span>
        </div>
      </div>

      {/* Comparison bars */}
      <div className="space-y-2">
        {comparisons.map((comp) => {
          const max = Math.max(Math.abs(comp.v1), Math.abs(comp.v2));
          const w1 = max > 0 ? (Math.abs(comp.v1) / max) * 100 : 0;
          const w2 = max > 0 ? (Math.abs(comp.v2) / max) * 100 : 0;
          return (
            <div key={comp.label} className="space-y-0.5">
              <div className="flex justify-between text-[10px] text-indigo-400">
                <span>{comp.format(comp.v1)} {comp.unit}</span>
                <span className="font-medium">{comp.label}</span>
                <span>{comp.format(comp.v2)} {comp.unit}</span>
              </div>
              <div className="flex gap-0.5 h-2">
                <div className="flex-1 flex justify-end">
                  <div className="h-full rounded-l" style={{ width: `${w1}%`, backgroundColor: p1.color, minWidth: '2px' }} />
                </div>
                <div className="flex-1">
                  <div className="h-full rounded-r" style={{ width: `${w2}%`, backgroundColor: p2.color, minWidth: '2px' }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DataPanel({ planets }: { planets: PlanetData[] }) {
  const [chartType, setChartType] = useState<'size' | 'distance' | 'gravity' | 'mass'>('size');
  const [showDwarf, setShowDwarf] = useState(true);

  const filteredPlanets = showDwarf ? planets : planets.filter(p => p.type !== 'dwarf');

  const chartData = {
    size: { label: tr('Diámetro (km)'), getValue: (p: PlanetData) => p.diameter, color: '#4da6ff' },
    distance: { label: tr('Distancia al Sol (UA)'), getValue: (p: PlanetData) => p.semiMajorAxis, color: '#ffaa00' },
    gravity: { label: tr('Gravedad (m/s²)'), getValue: (p: PlanetData) => p.gravity, color: '#e07040' },
    mass: { label: tr('Masa (vs Tierra)'), getValue: (p: PlanetData) => p.massValue, color: '#7ec8e3' },
  };

  const current = chartData[chartType];
  const maxVal = Math.max(...filteredPlanets.map(current.getValue));

  return (
    <div className="animate-fadeIn">
      <h3 className="text-white font-semibold mb-3 text-sm">{tr('Datos Comparativos')}</h3>

      <div className="flex gap-1 mb-3 flex-wrap">
        {(Object.keys(chartData) as Array<keyof typeof chartData>).map((key) => (
          <button
            key={key}
            onClick={() => setChartType(key)}
            className={`px-2 py-1 rounded text-[10px] font-medium transition-all ${
              chartType === key
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-900/50 text-indigo-400 hover:text-white'
            }`}
          >
            {chartData[key].label.split(' ')[0]}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-[10px] text-indigo-400 mb-3 cursor-pointer">
        <input
          type="checkbox"
          checked={showDwarf}
          onChange={(e) => setShowDwarf(e.target.checked)}
          className="rounded accent-purple-500"
        />
        {tr('Incluir planetas enanos')}
      </label>

      <div className="space-y-1.5">
        {filteredPlanets.map((planet) => {
          const val = current.getValue(planet);
          const width = maxVal > 0 ? (val / maxVal) * 100 : 0;
          const isDwarf = planet.type === 'dwarf';
          return (
            <div key={planet.id} className="flex items-center gap-2">
              <span className={`text-[10px] w-16 text-right shrink-0 ${isDwarf ? 'text-purple-300' : 'text-indigo-300'}`}>
                {isDwarf ? '✦ ' : ''}{tr(planet.nameEs)}
              </span>
              <div className="flex-1 h-3.5 bg-indigo-900/30 rounded overflow-hidden relative">
                <div
                  className="h-full rounded transition-all duration-700 flex items-center justify-end pr-1"
                  style={{
                    width: `${Math.max(2, width)}%`,
                    backgroundColor: current.color,
                    opacity: isDwarf ? 0.6 : 0.8,
                  }}
                >
                  <span className="text-[8px] text-white font-medium">
                    {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val < 1 ? val.toFixed(3) : val.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Data table */}
      <div className="mt-5">
        <h4 className="text-indigo-300 text-xs font-semibold mb-2">{tr('Tabla de Datos')}</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-[10px]">
            <thead>
              <tr className="text-indigo-400 border-b border-indigo-900/50">
                <th className="text-left py-1 pr-2">{tr('Cuerpo')}</th>
                <th className="text-right py-1 px-1">{tr('Diám.')}</th>
                <th className="text-right py-1 px-1">{tr('Dist.')}</th>
                <th className="text-right py-1 px-1">{tr('P. Orbital')}</th>
                <th className="text-right py-1 px-1">e</th>
                <th className="text-right py-1 pl-1">{tr('Lunas')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlanets.map((p) => (
                <tr key={p.id} className={`border-b border-indigo-900/20 hover:bg-indigo-900/20 ${p.type === 'dwarf' ? 'text-purple-300' : ''}`}>
                  <td className="py-1 pr-2">{p.type === 'dwarf' ? '✦ ' : ''}{tr(p.nameEs)}</td>
                  <td className="text-right py-1 px-1 text-indigo-300">{(p.diameter / 1000).toFixed(p.diameter < 1000 ? 2 : 1)}k</td>
                  <td className="text-right py-1 px-1 text-indigo-300">{p.semiMajorAxis} UA</td>
                  <td className="text-right py-1 px-1 text-indigo-300">{p.orbitalPeriodDisplay.split(' ')[0]}</td>
                  <td className="text-right py-1 px-1 text-indigo-300">{p.eccentricity.toFixed(3)}</td>
                  <td className="text-right py-1 pl-1 text-indigo-300">{p.moons}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KeplerPanel({ planets }: { planets: PlanetData[] }) {
  const mainPlanets = planets.filter(p => p.type !== 'dwarf');

  return (
    <div className="animate-fadeIn space-y-4">
      <h3 className="text-white font-semibold text-sm">{tr('Leyes de Kepler')}</h3>

      <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-800/20">
        <h4 className="text-indigo-300 font-medium text-xs mb-2">{tr('1ª Ley: Ley de las Órbitas')}</h4>
        <p className="text-indigo-200 text-[11px] leading-relaxed">
          {tr("Todos los planetas se mueven alrededor del Sol en órbitas elípticas, con el Sol en uno de los focos.")}
        </p>
        <div className="mt-2 flex items-center gap-2 text-[10px] text-indigo-400">
          <span>e = c/a ({tr('Excentricidad').toLowerCase()})</span>
        </div>
      </div>

      <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-800/20">
        <h4 className="text-indigo-300 font-medium text-xs mb-2">{tr('2ª Ley: Ley de las Áreas')}</h4>
        <p className="text-indigo-200 text-[11px] leading-relaxed">
          {tr("El radio vector barre áreas iguales en tiempos iguales: el planeta va más rápido en el perihelio y más lento en el afelio.")}
        </p>
        <div className="mt-2 text-[10px] text-indigo-400">
          dA/dt = {tr('constante')}
        </div>
      </div>

      <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-800/20">
        <h4 className="text-indigo-300 font-medium text-xs mb-2">{tr('3ª Ley: Ley de los Períodos')}</h4>
        <p className="text-indigo-200 text-[11px] leading-relaxed">
          {tr("El cuadrado del período orbital es proporcional al cubo del semieje mayor de la órbita.")}
        </p>
        <div className="mt-2 text-center text-indigo-300 font-mono text-sm bg-indigo-950/50 rounded p-2">
          T² = a³
        </div>
        <p className="text-[10px] text-indigo-400 mt-1">
          {tr("(T en años, a en unidades astronómicas)")}
        </p>
      </div>

      {/* Verification table */}
      <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-800/20">
        <h4 className="text-indigo-300 font-medium text-xs mb-2">{tr('Verificación: T² ≈ a³')}</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-[10px]">
            <thead>
              <tr className="text-indigo-400 border-b border-indigo-800/50">
                <th className="text-left py-1">{tr('Planeta')}</th>
                <th className="text-right py-1">a (UA)</th>
                <th className="text-right py-1">{tr('T (años)')}</th>
                <th className="text-right py-1">a³</th>
                <th className="text-right py-1">T²</th>
                <th className="text-right py-1">Error</th>
              </tr>
            </thead>
            <tbody>
              {mainPlanets.map((p) => {
                const T = p.orbitalPeriodDays / 365.25;
                const a3 = Math.pow(p.semiMajorAxis, 3);
                const T2 = T * T;
                const error = a3 > 0 ? Math.abs((T2 - a3) / a3 * 100) : 0;
                return (
                  <tr key={p.id} className="border-b border-indigo-900/20">
                    <td className="py-1 text-indigo-200">{tr(p.nameEs)}</td>
                    <td className="text-right py-1 text-indigo-300">{p.semiMajorAxis.toFixed(3)}</td>
                    <td className="text-right py-1 text-indigo-300">{T.toFixed(3)}</td>
                    <td className="text-right py-1 text-indigo-300">{a3.toFixed(3)}</td>
                    <td className="text-right py-1 text-indigo-300">{T2.toFixed(3)}</td>
                    <td className={`text-right py-1 ${error < 1 ? 'text-green-400' : 'text-yellow-400'}`}>
                      {error.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
              {/* Dwarf planets */}
              <tr><td colSpan={6} className="pt-2 text-purple-400 text-[9px]">{tr("Planetas enanos:")}</td></tr>
              {planets.filter(p => p.type === 'dwarf').map((p) => {
                const T = p.orbitalPeriodDays / 365.25;
                const a3 = Math.pow(p.semiMajorAxis, 3);
                const T2 = T * T;
                const error = a3 > 0 ? Math.abs((T2 - a3) / a3 * 100) : 0;
                return (
                  <tr key={p.id} className="border-b border-indigo-900/20 text-purple-300">
                    <td className="py-1">✦ {tr(p.nameEs)}</td>
                    <td className="text-right py-1">{p.semiMajorAxis.toFixed(3)}</td>
                    <td className="text-right py-1">{T.toFixed(2)}</td>
                    <td className="text-right py-1">{a3.toFixed(1)}</td>
                    <td className="text-right py-1">{T2.toFixed(1)}</td>
                    <td className={`text-right py-1 ${error < 2 ? 'text-green-400' : 'text-yellow-400'}`}>
                      {error.toFixed(2)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Orbital velocity */}
      <div className="bg-indigo-900/30 rounded-lg p-3 border border-indigo-800/20">
        <h4 className="text-indigo-300 font-medium text-xs mb-2">{tr('Velocidad Orbital Media')}</h4>
        <div className="text-center font-mono text-sm text-indigo-300 bg-indigo-950/50 rounded p-2 mb-2">
          v = √(GM☉/r) = 2πa/T
        </div>
        <div className="space-y-1">
          {planets.map((p) => {
            const v = (2 * Math.PI * p.semiMajorAxis * 1.496e11) / (p.orbitalPeriodDays * 86400) / 1000;
            return (
              <div key={p.id} className="flex items-center gap-2">
                <span className={`text-[10px] w-14 ${p.type === 'dwarf' ? 'text-purple-300' : 'text-indigo-300'}`}>
                  {p.type === 'dwarf' ? '✦' : ''}{tr(p.nameEs)}
                </span>
                <div className="flex-1 h-2 bg-indigo-900/30 rounded overflow-hidden">
                  <div
                    className="h-full rounded transition-all"
                    style={{ width: `${(v / 47.87) * 100}%`, backgroundColor: p.color, opacity: p.type === 'dwarf' ? 0.6 : 1 }}
                  />
                </div>
                <span className="text-[9px] text-indigo-400 w-16 text-right">{v.toFixed(1)} km/s</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function QuizPanel() {
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const question = QUIZ_QUESTIONS[currentQ];

  const handleAnswer = (idx: number) => {
    if (showResult) return;
    setSelectedAnswer(idx);
    setShowResult(true);
    setAnswered((a) => a + 1);
    if (idx === question.correct) setScore((s) => s + 1);
  };

  const nextQuestion = () => {
    if (currentQ < QUIZ_QUESTIONS.length - 1) {
      setCurrentQ((q) => q + 1);
      setSelectedAnswer(null);
      setShowResult(false);
    } else {
      setQuizFinished(true);
    }
  };

  const resetQuiz = () => {
    setCurrentQ(0);
    setSelectedAnswer(null);
    setShowResult(false);
    setScore(0);
    setAnswered(0);
    setQuizFinished(false);
  };

  if (quizFinished) {
    const percentage = (score / QUIZ_QUESTIONS.length) * 100;
    return (
      <div className="animate-fadeIn text-center py-6">
        <div className="text-5xl mb-3">
          {percentage >= 80 ? '🏆' : percentage >= 60 ? '👏' : percentage >= 40 ? '📚' : '💪'}
        </div>
        <h3 className="text-white text-xl font-bold mb-2">{tr('Quiz Completado')}</h3>
        <p className="text-indigo-300 text-sm mb-4">
          {tr("Puntuación")}: <span className="text-white font-bold">{score}/{QUIZ_QUESTIONS.length}</span> ({percentage.toFixed(0)}%)
        </p>
        <div className="h-3 bg-indigo-900/50 rounded-full overflow-hidden mb-4 max-w-48 mx-auto">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${percentage}%`,
              backgroundColor: percentage >= 80 ? '#22c55e' : percentage >= 60 ? '#eab308' : '#ef4444',
            }}
          />
        </div>
        <p className="text-indigo-400 text-xs mb-4">
          {percentage >= 80 ? tr('¡Excelente! Dominas la astronomía del sistema solar.') :
           percentage >= 60 ? tr('¡Bien hecho! Tienes buenos conocimientos.') :
           percentage >= 40 ? 'No está mal, pero puedes mejorar.' :
           tr('Sigue estudiando, ¡la práctica hace al maestro!')}
        </p>
        <button
          onClick={resetQuiz}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all"
        >
          {tr('Intentar de nuevo')}
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-semibold text-sm">{tr('Quiz de Astronomía')}</h3>
        <span className="text-indigo-400 text-xs">{currentQ + 1}/{QUIZ_QUESTIONS.length}</span>
      </div>

      <div className="h-1.5 bg-indigo-900/50 rounded-full overflow-hidden mb-4">
        <div
          className="h-full bg-indigo-500 rounded-full transition-all duration-300"
          style={{ width: `${((currentQ + (showResult ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%` }}
        />
      </div>

      <div className="flex justify-between text-[10px] text-indigo-400 mb-3">
        <span>{tr('Aciertos')}: {score}</span>
        <span>{tr("Preguntas")}: {answered}</span>
      </div>

      <div className="bg-indigo-900/30 rounded-lg p-3 mb-3 border border-indigo-800/20">
        <p className="text-white text-sm font-medium">{tr(question.question)}</p>
      </div>

      <div className="space-y-2 mb-3">
        {question.options.map((option, idx) => {
          let style = 'bg-indigo-900/30 border-indigo-800/20 text-indigo-200 hover:bg-indigo-800/30';
          if (showResult) {
            if (idx === question.correct) style = 'bg-green-900/30 border-green-500/40 text-green-300';
            else if (idx === selectedAnswer && idx !== question.correct) style = 'bg-red-900/30 border-red-500/40 text-red-300';
            else style = 'bg-indigo-900/20 border-indigo-800/10 text-indigo-500';
          }
          return (
            <button
              key={idx}
              onClick={() => handleAnswer(idx)}
              disabled={showResult}
              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all ${style}`}
            >
              <span className="font-medium mr-2">{String.fromCharCode(65 + idx)}.</span>
              {tr(option)}
            </button>
          );
        })}
      </div>

      {showResult && (
        <div className="animate-fadeIn">
          <div className={`rounded-lg p-3 mb-3 border text-xs ${
            selectedAnswer === question.correct
              ? 'bg-green-900/20 border-green-700/30 text-green-300'
              : 'bg-red-900/20 border-red-700/30 text-red-300'
          }`}>
            {selectedAnswer === question.correct ? tr('✅ ¡Correcto!') : tr('❌ Incorrecto.')} {tr(question.explanation)}
          </div>
          <button
            onClick={nextQuestion}
            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-all"
          >
            {currentQ < QUIZ_QUESTIONS.length - 1 ? tr('Siguiente pregunta →') : tr('Ver resultados')}
          </button>
        </div>
      )}
    </div>
  );
}

// ===== UTILITY COMPONENTS =====

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h4 className="text-indigo-400 text-[10px] font-semibold uppercase tracking-wider mb-1.5">{title}</h4>
      <div className="bg-indigo-900/20 rounded-lg p-2.5 space-y-1.5 border border-indigo-900/20">
        {children}
      </div>
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start gap-2">
      <span className="text-indigo-400 text-[10px] shrink-0">{label}</span>
      <span className="text-indigo-100 text-[10px] text-right">{value}</span>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <polygon points="5,3 19,12 5,21" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function lightenColor(color: string, percent: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min(255, (num >> 16) + amt);
  const G = Math.min(255, ((num >> 8) & 0x00ff) + amt);
  const B = Math.min(255, (num & 0x0000ff) + amt);
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}