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
