# Frontend de SIMU

El frontend usa React, TypeScript y Vite. El código se organiza por funcionalidad. Para cambiar una pantalla, empieza en `src/features/`. Para cambiar qué pasa cuando interactúan dos pantallas, empieza en `src/app/`.

## Dónde trabajar

| Quiero cambiar… | Punto de entrada |
| --- | --- |
| El encabezado, el menú móvil o el panel inferior | [AppHeader](src/app/layout/AppHeader.tsx), [MobileHeaderMenu](src/app/layout/MobileHeaderMenu.tsx) y [AppSidebar](src/app/layout/AppSidebar.tsx) |
| Las pestañas y su contenido | [tabs](src/app/tabs.tsx) y [ActiveTabContent](src/app/layout/ActiveTabContent.tsx) |
| La carga de líneas, los puntos A y B o los favoritos | [useRouteNetwork](src/features/transit/useRouteNetwork.ts), [useTripPlanner](src/features/transit/useTripPlanner.ts) y [useFavorites](src/features/transit/useFavorites.ts) |
| El trazado, los transbordos o el recorrido a pie | [Algoritmos de rutas](src/domain/routing/) |
| Las capas, marcadores o el seguimiento en el mapa | [MapComponent](src/features/map/MapComponent.tsx) y los hooks de [map](src/features/map/) |
| La trayectoria, los modelos 3D o el video | [animation](src/features/animation/) |
| El dictado, la conversación o las acciones del copiloto | [copilot](src/features/copilot/) y [copilotActions](src/app/copilotActions.ts) |
| La alarma de bajada | [alarms](src/features/alarms/) |
| La sesión, los lugares y las categorías | [community](src/features/community/) |
| Las sucursales, ofertas y búsquedas de negocios | [businesses](src/features/businesses/) |
| Las denuncias, el feedback o la moderación | [reports](src/features/reports/) y [moderation](src/features/moderation/) |
| La ayuda y los enlaces de apoyo | [InfoModal](src/features/help/InfoModal.tsx) y [SocialSupportLinks](src/shared/ui/SocialSupportLinks.tsx) |

## Responsabilidades

- **`app/`** conecta los módulos. [App](src/app/App.tsx) monta [useAppController](src/app/useAppController.ts) y [AppShell](src/app/AppShell.tsx) distribuye el estado a las vistas de `layout/` mediante el contexto. Los diálogos que necesitan conservar un borrador al cambiar de pestaña se coordinan aquí.
- **`features/`** reúne componentes, hooks y funciones de cada funcionalidad. Cada módulo recibe por props las acciones que involucran a otros módulos. Por ejemplo, el copiloto solicita un viaje y la aplicación lo conecta con el planificador.
- **`domain/`** contiene tipos y reglas de negocio que pueden probarse sin React. Incluye geometría, normalización de rutas, índices espaciales y cálculo de viajes.
- **`api/`** agrupa los clientes HTTP por recurso. [apiClient](src/api/apiClient.ts) centraliza la URL base, las credenciales, los errores y la paginación.
- **`workers/`** contiene el intercambio de mensajes con el Web Worker y la ejecución local de respaldo.
- **`shared/`** contiene elementos reutilizables como los estilos de mapa, los tipos de navegación y la cancelación de solicitudes.

Mantén los imports directos. Si otra funcionalidad necesita un tipo de negocio, ubícalo en `domain/`. Si dos funcionalidades deben ejecutarse juntas, coordínalas en `app/`. Así los módulos de `features/` pueden seguir siendo independientes.

## Cómo decide el copiloto qué responder

El copiloto tiene dos formas de entender una consulta. La elección depende de
la casilla de uso en línea que muestra la interfaz.

### Cuando el usuario permite Gemini

Primero, el usuario debe confirmar que tiene 18 años o más y aceptar enviar
esa conversación a Gemini. Sin esa aceptación, la consulta no sale del
dispositivo.

Al aceptar, el frontend envía:

- la consulta que escribió el usuario;
- hasta seis mensajes anteriores de la misma conversación en línea;
- una instrucción que indica qué puede hacer el asistente;
- una lista de acciones disponibles, como buscar líneas, planificar una ruta,
  activar una alarma o buscar negocios.

Cada mensaje se limita antes de enviarse. El texto anterior solo se conserva
para interpretar referencias como “también quiero zapatos” o “ahora busca
fresas”. Reiniciar el chat elimina esa conversación visible y comienza una
sesión distinta. El historial no se guarda como una conversación permanente
en el navegador ni en PostgreSQL.

Gemini puede indicar que debe ejecutarse una búsqueda de negocios. El frontend
recibe esa indicación, envía la consulta al directorio y abre los resultados
en el panel lateral de escritorio o en el panel inferior de móvil.

### Cuando Gemini no está disponible o el usuario no acepta

El frontend usa un intérprete local. Este intérprete no envía el texto a una
inteligencia externa. Examina palabras completas y expresiones habituales,
incluyendo algunas formas abreviadas o mal escritas, y transforma la consulta
en una acción conocida.

Por ejemplo, una frase con “tienda”, “comprar”, “ropa”, “zapatos”, “calzado”,
“comer”, “celular”, “barbería” o “negocio” puede activar la búsqueda de
negocios. Si la consulta describe una ruta, puede activar el planificador.
Si solicita una línea por número, puede mostrar esa línea.

Después de reconocer la intención, el frontend usa las mismas reglas de
búsqueda del backend que usa la opción con Gemini. La diferencia está en
cómo se reconoce lo que quiere el usuario, no en qué datos se pueden consultar.

### Cómo se presentan los resultados

El buscador recibe solo negocios que el administrador aprobó. La lista muestra
el nombre, categoría, descripción, ubicaciones, teléfono y sitio web
publicados. También muestra los nombres de productos y servicios, pero no
sus etiquetas internas.

Las etiquetas sí pueden ayudar al backend a encontrar una coincidencia. Por
ejemplo, una tienda puede registrar el producto “Zapatos deportivos” con
etiquetas como “calzado”, “zapatillas” y “deporte”. El usuario verá el
nombre del producto, no esa lista técnica de etiquetas.

El botón “Cómo llegar” convierte esa sucursal en el destino y usa la ubicación
activa o el GPS del navegador como punto de partida. Si no obtiene la ubicación,
permite elegir el punto A manualmente en el mapa.

## De GeoJSON a la animación

1. [useRouteNetwork](src/features/transit/useRouteNetwork.ts) lee las rutas y calles de `public/data/`. [worker-client](src/workers/worker-client.ts) envía los datos al [worker](src/workers/route-worker.ts).
2. [route-data](src/domain/routing/route-data.ts) normaliza cada geometría. [route-engine](src/workers/route-engine.ts) construye los índices y devuelve a la interfaz los resúmenes de líneas, las estadísticas y el GeoJSON del mapa. Si el worker falla, el cliente reconstruye el índice local y reintenta las solicitudes pendientes con el mismo motor.
3. [useMapPicking](src/app/useMapPicking.ts) da prioridad a la captura de coordenadas de negocios, denuncias y lugares. Cuando ningún formulario espera una coordenada, el planificador procesa el toque para una búsqueda cercana o un viaje A–B.
4. [RoutePlanTab](src/features/transit/RoutePlanTab.tsx) permite elegir un viaje. [NavigationAnimationModal](src/features/animation/NavigationAnimationModal.tsx) anima un único `TripOption`. La [trayectoria](src/features/animation/animation-trajectory.ts) determina la posición y la cámara. [NavigationMapCanvas](src/features/animation/NavigationMapCanvas.tsx) sincroniza MapLibre y la [capa de Three.js](src/features/animation/three-bus-layer.ts).
5. [usePlayback](src/features/animation/usePlayback.ts) controla la reproducción y [useVideoExport](src/features/animation/useVideoExport.ts) coordina la grabación. Los modelos GLB permanecen en `public/assets/`.

## Desarrollo y comprobaciones

Para la instalación, los servidores y las variables de entorno, consulta la [guía del proyecto](../README.md). Los siguientes comandos se ejecutan desde `micros_scz_front/`. Las pruebas usan la ejecución nativa de TypeScript de Node.js y se verificaron con Node 24.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia Vite en `http://localhost:3000`. |
| `npm run lint` | Ejecuta TypeScript sin emitir archivos. |
| `npm test` | Ejecuta las pruebas `*.test.ts` junto a los módulos que cubren. |
| `npm run build` | Genera la aplicación y el worker de producción en `dist/`. |
| `npm run preview` | Sirve la última compilación local. |

Para revisar cambios de interfaz, prueba el menú en móvil y escritorio, calcula una ruta A–B, abre y cierra la animación y busca líneas cercanas. Al modificar la captura de coordenadas, comprueba que el formulario recupere el borrador y que el punto elegido llegue a la sucursal, el lugar o la denuncia correctos.
