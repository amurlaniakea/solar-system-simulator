# 🪐 Sistema Solar Interactivo

Simulación 3D interactiva del sistema solar con 8 planetas, 5 planetas enanos, cinturón de asteroides, cinturón de Kuiper y zona de habitabilidad. Incluye herramientas educativas: verificador de las leyes de Kepler, comparador planetario, tabla de datos y quiz de astronomía.

## ✨ Características

- **Visualización 3D en tiempo real**: Órbitas elípticas con inclinación orbital real, rotación e inclinación axial de cada cuerpo
- **13 cuerpos celestes**: 8 planetas (Mercurio a Neptuno) + 5 planetas enanos (Ceres, Plutón, Haumea, Makemake, Eris)
- **Cinturones de asteroides y Kuiper**: Partículas animadas con miles de objetos
- **Zona de habitabilidad**: Visualización de la región donde el agua líquida puede existir
- **Controles de vista 3D**: Zoom, pan, rotación e inclinación con sliders y arrastre del ratón
- **Panel de información detallada**: Datos físicos, orbitales, atmosféricos y de descubrimiento para cada cuerpo
- **Comparador planetario**: Comparación visual y numérica lado a lado de cualquier par de cuerpos
- **Tabla de datos interactiva**: Gráficos de barras y tabla con diámetro, distancia, gravedad, masa, período orbital
- **Leyes de Kepler**: Explicación pedagógica + verificación numérica T² ≈ a³ para todos los planetas
- **Quiz de astronomía**: 15 preguntas con explicaciones educativas
- **Tres idiomas**: español, inglés y francés
- **Escala**: distancias logarítmicas y órbitas keplerianas; los tamaños no están a escala
- **Datos**: recuentos de lunas a enero de 2027

## 🚀 Demo en vivo

**[https://amurlaniakea.github.io/solar-system-simulator/](https://amurlaniakea.github.io/solar-system-simulator/)**

## 🛠️ Tecnologías

- **React 18** + **TypeScript** — UI reactiva y tipado estricto
- **Vite** — Bundler ultrarrápido con HMR
- **Tailwind CSS 4** — Estilos utilitarios modernos
- **Canvas 2D API** — Renderizado 3D personalizado sin WebGL
- **Framer Motion** — Animaciones fluidas

## 📦 Instalación

```bash
# Clonar el repositorio
git clone https://github.com/amurlaniakea/solar-system-simulator.git
cd solar-system-simulator

# Instalar dependencias
npm install

# Servidor de desarrollo
npm run dev

# Build para producción
npm run build

# Previsualizar build
npm run preview
```

## 🎮 Controles

| Acción | Control |
|--------|---------|
| Rotar vista | Arrastrar con ratón |
| Mover centro | Shift + Arrastrar |
| Zoom | Scroll / Botones + / − / Slider |
| Restablecer vista | Botón ⌂ |
| Inclinación vertical | Slider "Inclinación" |
| Rotación horizontal | Slider "Rotación" |
| Seleccionar planeta | Click en planeta o botón leyenda |
| Pausar/Reanudar | Botón Play/Pausa |
| Cambiar velocidad | Botones 0.25x – 50x |

## 📚 Uso educativo

La simulación está diseñada como herramienta de apoyo para:

- **Astronomía introductoria**: Visualizar escalas, distancias y períodos orbitales
- **Mecánica celeste**: Verificar la 3ª ley de Kepler (T² ∝ a³) con datos reales
- **Ciencias planetarias**: Comparar propiedades físicas y atmosféricas
- **Enseñanza de eclíptica**: Inclinaciones orbitales y axial tilt en 3D

Los datos provienen de fuentes científicas (NASA, JPL, IAU) y se presentan con precisión pedagógica.

## 📄 Licencia

Este proyecto está licenciado bajo **AGPL-3.0-or-later** — ver el archivo [LICENSE](LICENSE) para detalles.

La licencia AGPL-3.0-or-later garantiza que si el software se ejecuta como servicio de red, los usuarios remotos deben poder acceder al código fuente.

## 📧 Contacto

- **Autor**: Pedro Sordo Martínez
- **e-mail**: amurlaniakea@gmail.com
- **Hugging Face**: [MagoPredator](https://huggingface.co/MagoPredator)

## 🏷️ Temas

`astronomy` `solar-system` `simulation` `education` `kepler` `planets` `dwarf-planets` `asteroid-belt` `kuiper-belt` `habitable-zone` `react` `typescript` `vite` `agpl`

---

Tecnósfera al servicio de la Biósfera. La Paz Es El Camino.

© 2026 Pedro Sordo Martínez · [Código fuente](https://github.com/amurlaniakea/solar-system-simulator) · [MagoPredator SPAIN](https://dev.to/magopredator) · AGPL-3.0-or-later
