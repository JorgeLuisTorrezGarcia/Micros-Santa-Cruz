# Guía de Branding, Diseño y Estilo de SIMU

Este documento concentra la identidad visual, tokens de color, tipografía, reglas de componentes, ergonomía móvil/escritorio y lineamientos gráficos de **SIMU** (visor cartográfico interactivo, estudio 3D y portada editorial SEO/GEO).

---

## 1. Identidad de Marca y Posicionamiento

- **Nombre oficial:** `SIMU`
- **Título completo:** `Sistema Interactivo de Microbuses Urbanos`
- **Identidad del Copiloto IA:** `SIMU`
- **Marca de agua oficial (video 3D):** `SIMU · Recorrido Oficial`
- **Letrero en modelo 3D:** Formato abreviado `L-<número>` (ej. `L-72`)
- **Área geográfica:** Santa Cruz de la Sierra, Bolivia (`-17.7833, -63.1821`)

### Personalidad y Tono de Voz
- **Cercano, cruceño y práctico:** Español natural y directo orientado al pasajero diario (*"Ida (S1)"*, *"Vuelta (S2)"*, *"Mínima caminata"*, *"Avísame antes de bajar"*).
- **Cero relleno corporativo:** Evitar verbos genéricos de marketing (*"potencia"*, *"desbloquea"*, *"revoluciona"*). Priorizar lenguaje claro y verificable centrado en anillos, radiales, paradas, transbordos y puntos clave.
- **Etiquetas de interfaz humanas:** Usar verbos concretos (`Abrir Mapa`, `Guardar`, `Reportar`, `Ingresar`, `Ver`, `Como A`, `Como B`), evitando jerga técnica o de roles ficticios.

---

## 2. Sistema de Color (Regla 60-30-10)

La aplicación utiliza dos atmósferas coordinadas bajo un mismo acento **verde cruceño** (`--map-accent: #16a34a`):

### A. Visor Interactivo del Mapa (Tema Oscuro Inmersivo — Implementado)
Diseñado para máximo contraste sobre mapas vectoriales y operación nocturna dentro del micro:

| Rol | Porcentaje | Tokens / Valores | Uso |
| :--- | :--- | :--- | :--- |
| **Lienzo dominante** | **60%** | `#020617` (`slate-950`), `#0F172A` (`slate-900` / `90%–95%` opacidad) | Fondo principal, barra superior, panel lateral flotante y popups MapLibre |
| **Superficies estructurales** | **30%** | `#1E293B` (`slate-800`), bordes `1px` `rgba(51,65,85,0.7)` (`border-slate-700/70`) | Tarjetas planas, inputs, divisores y controles |
| **Texto sobre oscuro** | — | `#F1F5F9` (`slate-100`) primario, `#94A3B8` (`slate-400`) secundario | Títulos, direcciones y metadatos con contraste WCAG AA |
| **Acento Verde Cruceño** | **10%** | `#16A34A` (`emerald-600`), `#10B981` (`emerald-500`), `#34D399` (`emerald-400`) | Botones primarios, pestaña activa y acciones clave |

### B. Portada Editorial / Landing Page (Tema Claro Diurno — Lineamiento)
Diseñado para lectura editorial diurna, alta legibilidad y posicionamiento SEO/GEO:

| Rol | Porcentaje | Valores | Uso |
| :--- | :--- | :--- | :--- |
| **Lienzo dominante** | **60%** | `#FFFFFF`, `#F8FAFC` | Fondo general de página y secciones de lectura |
| **Superficies estructurales** | **30%** | `#F1F5F9`, bordes `1px solid #E2E8F0` | Tarjetas bento, bloques de FAQ y pies de página |
| **Texto sobre claro** | — | `#0F172A` primario, `#475569` secundario | Titulares de alto contraste y párrafos editoriales |
| **Acento Verde Cruceño** | **10%** | `#16A34A` (hover `#15803D`) | CTA primario (`Abrir Mapa Interactivo`), enlaces destacados y focos |

### C. Colores Semánticos y Cartográficos
Nunca comunicar estados únicamente por color; acompañar siempre con etiqueta o ícono legible:

| Concepto | Color Hex / Token | Aplicación |
| :--- | :--- | :--- |
| **Origen (Punto A) / Ida (S1)** | `#10B981` / `#16A34A` (`emerald`) | Marcador A, rutas de ida, trazos directos óptimos |
| **Destino (Punto B) / Destructivo** | `#F43F5E` (`rose-500`) | Marcador B, rechazar en moderación, eliminar favoritos |
| **Alerta GPS / Transbordo / Favorito** | `#F59E0B` (`amber-500`) | Geocerca de bajada, transbordos, estrellas favoritas, Vuelta (S2) |
| **Punto cercano (P) / GPS Usuario** | `#0EA5E9` / `#38BDF8` (`sky`) | Radio de proximidad y ubicación actual del pasajero |
| **Capa GeoJSON personalizada** | `#8B5CF6` (`violet-500`) | Capas técnicas superpuestas en pestaña Dataset |

---

## 3. Tipografía y Regla 2+1

Se limita el sistema tipográfico a **dos usos principales + un monoespaciado técnico**:

1. **Display y Cuerpo (`Plus Jakarta Sans`)**:
   - Carga desde Google Fonts (`400, 500, 600, 700, 800`) con respaldo `system-ui, -apple-system, sans-serif`.
   - **Hero / Display (Landing):** `clamp(2.25rem, 4vw, 3.75rem)` (`36px–60px`), `tracking-tight`, `text-wrap: balance` para evitar palabras huérfanas al final de línea.
   - **Encabezados de sección:** `20px–36px`, peso `600–700`.
   - **Cuerpo de lectura:** `15px–16px`, `line-height: 1.5–1.7`, ancho de columna óptimo `65ch–75ch`.
   - **UI y paneles laterales:** `12px–14px`.

2. **Datos, Coordenadas y Métricas (`JetBrains Mono`)**:
   - Uso obligatorio de **`tabular-nums`** (`font-variant-numeric: tabular-nums`) en todas las cifras numéricas: coordenadas (`-17.78330, -63.18210`), distancias (`450 m`, `14.2 km`), tiempos (`~18 min`), contadores de lugares/rutas y tablas de moderación.

> **Prohibido en tipografía:** No usar `Inter`, `Geist`, `Roboto` o `Space Grotesk` como fuentes por defecto, no usar títulos en mayúsculas sostenidas con tracking exagerado ni marcas de agua fantasma de baja opacidad detrás de encabezados.

---

## 4. Principios de Composición y Reglas Anti-Slop

### A. Barra Superior (Contrato de 3 Zonas)
- Mantener una sola fila limpia (`h-14` en el visor; altura compacta en landing) dividida en tres zonas:
  1. **Izquierda:** Marca tipográfica en una línea (`SIMU`), sin subtítulos largos ni insignias acumuladas.
  2. **Centro:** Enlaces o pestañas de navegación en una línea (`whitespace-nowrap shrink-0`).
  3. **Derecha:** Acciones esenciales de cuenta/ayuda o 1 CTA principal en la landing.

### B. Disciplina Cero-Píldoras en Metadatos
- **No encerrar metadatos estáticos en píldoras o cápsulas redondeadas:** Categorías, fechas, visibilidad y conteos deben presentarse como texto limpio separado por punto medio (`·`):
  - ✅ Correcto: `Universidades · Base offline`, `Comercial · Privado`, `Línea 72 · Ida (S1)`
  - ❌ Evitar: apilar múltiples chips/badges de colores en la parte superior o lateral de cada tarjeta.
- Las formas tipo botón/segmento quedan reservadas exclusivamente para **controles interactivos clicables** (filtros de alcance, pestañas, botones de acción).

### C. Tarjetas, Bordes y Jerarquía Espacial
- **Elevación única:** Máximo 1 nivel de tarjeta por pantalla.
- **Sin "cards dentro de cards":** Separar bloques internos mediante espaciado generoso y divisores finos horizontales (`1px solid`), no mediante múltiples cajas redondeadas anidadas.
- **Bordes uniformes:** Usar borde fino `1px` en los cuatro lados (`border border-slate-700/70` en oscuro; `border border-slate-200` en claro). **Prohibido** usar franjas gruesas de acento lateral (`border-l-4` / `border-l-2`).
- **Numeración editorial humana:** En listas de capacidades o pasos, usar numeración limpia (`01.`, `02.`, `03.`) en lugar de prefijos pseudo-código (`//`, `>_`, `FEAT_01`).

### D. Iconografía y Puntos de Estado
- **Iconos funcionales únicamente:** Usar `lucide-react` solo donde aporten claridad interactiva (buscar, centrar mapa, GPS, alarma, favoritos, editar/eliminar). No anteponer emojis ni iconos decorativos a cada línea de texto estático o fila de tabla.
- **Sin puntos decorativos pulsantes:** Prohibido colocar puntos verdes animándose junto a títulos o enlaces estáticos. El indicador pulsante queda reservado exclusivamente para estados activos en vivo (alarma GPS armada o notificación toast transitoria).

### E. Ergonomía, Movimiento y Móvil
- **Objetivos táctiles:** Mínimo `40×40px` en escritorio y `44×44px` (`w-11 h-11`) en móvil.
- **Límite de barras fijas en móvil:** Las barras fijas/sticky no deben superar el `15%` de la altura del viewport móvil; el panel inferior móvil usa 3 estados (`collapsed`, `half 48vh`, `full 85vh`) para liberar el mapa.
- **Presupuesto de animación:** Respuestas de UI en `≤ 200ms` animando únicamente propiedades aceleradas por GPU (`transform`, `opacity`), respetando `prefers-reduced-motion`.

---

## 5. Cartografía, Identidad 3D y Video Exportable

### A. Estilos de Mapa (`MapLibre GL JS`)
El usuario puede alternar entre cuatro estilos vectoriales preconfigurados con controles translúcidos (`rgba(15, 23, 42, 0.85)` + `backdrop-blur`):
1. `Calles Clásico` (OpenFreeMap Liberty — predeterminado)
2. `Claro Brillante` (OpenFreeMap Bright)
3. `Modo Oscuro` (OpenFreeMap Dark)
4. `Carto Positron` (Carto Positron GL)

### B. Microbús Cruceño 3D (`ThreeBusLayer`)
- **Referencia estética:** Microbús estilo Toyota Coaster de Santa Cruz de la Sierra (`3.2m` ancho × `8.6m` largo × `3.2m` alto en unidades Mercator).
- **Acabado:** Carrocería blanca brillante, lunas panorámicas oscuras (`#0F172A`), iluminación PBR con sombras suaves (`PCFSoftShadowMap`) y faros frontales cálidos.
- **Branding dinámico por línea:** Franja lateral reactiva al color oficial de la línea (`#10B981` por defecto) y letrero superior luminoso generado en canvas 2D (`L-72`, `L-11`, etc.).
- **Peatón 3D:** Avatar estilizado para tramos a pie con chaqueta sincronizada al color de la ruta y mochila.

### C. HUD del Video Exportado (MP4 H.264 / WebM)
- **Formatos:** Vertical **9:16** (Reels, TikTok, Shorts, Estados) y Horizontal **16:9**, en resoluciones **1080p** (14 Mbps) y **720p**.
- **HUD Superior:** Cápsula oscura (`rgba(15, 23, 42, 0.94)`) con instrucción de tramo e identificador de línea (`L-72`).
- **Marca de agua inferior:** Insignia verde esmeralda `#10B981` con siglas `SCZ` + texto `SIMU · Recorrido Oficial`.

---

## 6. Lineamientos de Branding para SEO y GEO

Para que buscadores tradicionales y motores generativos de IA (ChatGPT Search, Perplexity, Gemini) identifiquen y citen correctamente la marca:
- **Consistencia nominal:** Usar siempre `SIMU` como entidad principal y `Santa Cruz de la Sierra, Bolivia` como ubicación servida.
- **Entidades locales explícitas:** Referenciar el sistema concéntrico de **Anillos (1er al 8vo)**, **Radiales**, avenidas troncales (*Cristo Redentor / Banzer, Monseñor Rivero, San Martín, Doble Vía a La Guardia*) e hitos verificables (*UAGRM, Plaza 24 de Septiembre, Ventura Mall, La Ramada, Los Pozos, Mutualista, Terminal Bimodal, Parque Urbano*).
- **Contenido citable y sin bloqueo:** Toda respuesta clave (funcionamiento offline, cálculo A → B, cobertura de líneas y alertas GPS) debe existir como texto HTML seleccionable en el DOM inicial y reflejarse en `llms.txt` y Schema.org (`WebApplication`, `FAQPage`, `Place`).
