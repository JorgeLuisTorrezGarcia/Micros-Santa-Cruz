# API de Micros Santa Cruz

Backend REST para la aplicación web de Micros Santa Cruz. Está construido con
Express, TypeScript, PostgreSQL, Drizzle ORM y Zod.

## Requisitos

- Bun (se usa `bun.lock`) o un runtime compatible con los scripts del proyecto.
- PostgreSQL 13 o posterior, accesible desde el proceso del backend.
- Google OAuth Client ID de tipo **Web** para iniciar sesión.
- Opcional: clave de Gemini para habilitar las respuestas remotas de SIMU.

## Configuración

Configura estas variables en el entorno del proceso. No guardes valores reales
en Git ni los incluyas en reportes de errores.

| Variable | Requerida | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Para persistencia | URL de conexión PostgreSQL. |
| `DATABASE_SSL` | No | TLS con verificación del servidor por defecto. Solo se admite `false` en conexiones locales de desarrollo. |
| `DATABASE_CA_CERT` | No | Certificado PEM de la CA privada para la API, si lo exige el proveedor. |
| `PORT` | No | Puerto HTTP; por defecto `4000`. |
| `NODE_ENV` | En despliegue | Usa `production` en producción para activar cookies seguras y exigir orígenes HTTPS. |
| `SESSION_CROSS_SITE` | No | Por defecto la cookie usa `SameSite=Lax`. Usa `true` solo si el frontend y la API están en sitios distintos, en producción HTTPS, para permitir `SameSite=None`. |
| `GOOGLE_CLIENT_ID` | Para login | Client ID OAuth Web que el backend espera en el token. |
| `SESSION_SECRET` | Sí | Al menos 32 bytes aleatorios y persistentes para firmar las sesiones. No reutilices el Client ID como secreto. |
| `ADMIN_EMAIL` | No | Correo exacto y verificado de la única cuenta Google con acceso de administrador. Vacío significa que no hay administradores. |
| `ALLOWED_ORIGINS` | En despliegue | Lista separada por comas de orígenes frontend autorizados, con protocolo y puerto si aplica, sin rutas. |
| `APP_URL` | Recomendado | Origen público de la aplicación; también se considera al construir la lista CORS. |
| `TRUST_PROXY_HOPS` | Según hosting | Número entero positivo de proxies confiables entre el cliente y la API. Déjalo sin definir si la API recibe conexiones directamente. |
| `GEMINI_API_KEY` | No | Habilita el agente SIMU remoto. Sin ella, el backend indica al frontend que use su parser local. |

El `VITE_GOOGLE_CLIENT_ID` pertenece al frontend. Debe ser el mismo Client ID
Web configurado como `GOOGLE_CLIENT_ID` en el backend. No se debe usar un
client secret de Google en el frontend.

En producción, usa HTTPS, restringe `ALLOWED_ORIGINS` a los dominios reales y
configura correctamente `TRUST_PROXY_HOPS` si el hosting coloca un proxy delante
de Express. El número de proxies debe corresponder a la topología real. La API
rechaza orígenes desconocidos y las escrituras con cookie sin `Origin`. En producción
define al menos un origen HTTPS en `ALLOWED_ORIGINS` o `APP_URL`. Elimina de ambos
los orígenes locales. En desarrollo se admiten localhost y 127.0.0.1.

### Antes de desplegar

1. Genera una vez `SESSION_SECRET` con `openssl rand -hex 32` y guárdala en el gestor de secretos. Compártela entre réplicas. Rotarla invalida las sesiones anteriores.
2. Verifica la cuenta Google del administrador y configura su correo exacto en `ADMIN_EMAIL`. El backend solo usa el correo contenido en un ID token de Google verificado; no acepta un correo enviado por el cliente como identidad. El permiso se calcula de nuevo desde el correo guardado para el usuario y el valor actual de `ADMIN_EMAIL` en cada solicitud autenticada, no desde el rol guardado en la cookie. Si `ADMIN_EMAIL` está vacío, ninguna cuenta es administradora. Cambiar o quitar el correo y reiniciar todas las instancias revoca el rol en la siguiente solicitud, incluso si queda una sesión anterior. Al cambiar el correo de la cuenta Google, inicia sesión de nuevo para que el backend actualice el correo verificado de la cuenta. `ADMIN_EMAILS` y `ADMIN_GOOGLE_SUBS` son nombres anteriores y ya no conceden permisos; elimínalos de la configuración de despliegue.
3. Si usas dos sitios diferentes, por ejemplo Pages y Render, configura `SESSION_CROSS_SITE=true` y prueba inicio y cierre en el navegador de destino. Un navegador puede bloquear las cookies de terceros. Es preferible usar subdominios del mismo sitio.

| Servicio | Dirección |
|---|---|
| Frontend en Cloudflare Pages | `simu.vercel.app` |
| Backend en Render | `simu-api.onrender.com` |

4. Comprueba `/api/health` y el campo `database.connected`. El pool ignora los parámetros SSL de la URL y valida el certificado. Si la CA es privada, proporciona su PEM en `DATABASE_CA_CERT`. Las herramientas CLI de Drizzle usan su propia configuración.
5. Ajusta las cuotas de `server/app.ts` al tráfico medido. Se aplican por IP y proceso. Para varias réplicas configura un almacén compartido o límites globales en el proxy.

Las lecturas de comunidad, moderación, negocios propios, favoritos y comentarios propios aceptan
`?page=0` y devuelven hasta 100 elementos por colección. Si `hasMore` es verdadero, solicita
la página siguiente. Una última página vacía es válida. Despliega el cliente compatible antes
de activar la paginación en el servidor.

## Base de datos

El esquema fuente está en `server/db/schema.ts` y las validaciones de los
payloads en `server/db/validation.ts`. La configuración de Drizzle está en
`drizzle.config.ts`.

### Primera instalación: base de datos vacía

1. Crea una base de datos PostgreSQL vacía.
2. Configura `DATABASE_URL` en la sesión de terminal que ejecutará Drizzle y la
   API. Por ejemplo, en PowerShell:

   ```powershell
   $env:DATABASE_URL = "<URL-de-conexion>"
   ```

   En Bash:

   ```bash
   export DATABASE_URL="<URL-de-conexion>"
   ```

3. Desde este directorio instala las dependencias y sincroniza el esquema
   completo actual:

   ```bash
   bun install --frozen-lockfile
   bun run db:push
   ```

   `db:push` compara el esquema TypeScript con la base y aplica los cambios
   directamente; no genera una migración versionada. En una base nueva creará
   las tablas y enums que necesita la aplicación.
4. Comprueba el estado de la API y de la conexión:

   ```bash
   curl http://localhost:4000/api/health
   ```

   La respuesta informa si PostgreSQL está configurado y conectado, y si la
   configuración de Google y Gemini está presente; no devuelve sus secretos.
5. Inicia el servidor de desarrollo:

   ```bash
   bun run dev
   ```

Para compilar y ejecutar el servidor compilado:

```bash
bun run build
bun run start
```

### Base existente y directorio de negocios

No ejecutes `db:push` a ciegas contra una base con datos. Haz primero un backup,
confirma qué esquema tiene y revisa los cambios que propone Drizzle. Una
sincronización directa puede modificar tablas existentes.

La migración aditiva del directorio está en
`server/db/migrations/business-directory.sql`. Está destinada a una base que ya
tiene `public.users` y aún no tiene el esquema de negocios. Se puede aplicar con
`psql`:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f server/db/migrations/business-directory.sql
```

En PowerShell:

```powershell
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f server/db/migrations/business-directory.sql
```

Estos comandos requieren el cliente `psql` instalado y accesible en `PATH`.
Esta migración crea los estados, negocios, sucursales, revisiones e índices. No
la ejecutes después de `db:push` si este ya creó esas tablas. Aunque el SQL usa
transacción y `IF NOT EXISTS` para sus objetos, revisa el resultado y registra
su aplicación en el procedimiento de despliegue: el archivo no se incorpora
automáticamente al historial de Drizzle.

La migración `server/db/migrations/business-offers.sql` agrega la tabla de
productos y servicios ofrecidos por los negocios. Aplícala después de
`business-directory.sql` (o después de confirmar que `public.businesses` ya
existe) y antes de desplegar código que use las ofertas:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f server/db/migrations/business-offers.sql
```

En PowerShell:

```powershell
psql "$env:DATABASE_URL" -v ON_ERROR_STOP=1 -f server/db/migrations/business-offers.sql
```

La migración es aditiva: crea el tipo y la tabla si aún no existen, sin borrar
información de negocios. Registra su aplicación en el procedimiento de
despliegue, ya que este SQL manual no se añade automáticamente al historial de
Drizzle.

### Cambios posteriores del esquema

#### Desarrollo local

1. Edita `server/db/schema.ts` y, si corresponde, sus validaciones y pruebas.
2. En una base local desechable o respaldada, ejecuta:

   ```bash
   bun run db:push
   ```
3. Revisa y confirma el resultado antes de seguir desarrollando.

Este flujo sincroniza directamente el esquema y no deja un archivo de migración.
No uses `db:push` como sustituto de un historial de migraciones en producción.

#### Migraciones versionadas para despliegue

El flujo previsto por los scripts del proyecto es:

```bash
npm run db:generate -- --name=descripcion-del-cambio
npm run db:migrate
```

Antes de generar/aplicar una migración:

1. Mantén `server/db/schema.ts` como fuente de verdad y genera la migración en
   una rama de trabajo.
2. Inspecciona el SQL generado, especialmente operaciones que eliminen o
   transformen datos.
3. Prueba la migración en una base local representativa y guarda un backup de
   la base objetivo.
4. Versiona juntos el SQL y los metadatos de Drizzle.
5. En despliegue, aplica `db:migrate` antes de publicar la versión del backend
   que depende del nuevo esquema.

**Estado de este repositorio:** actualmente no existe
`drizzle/meta/_journal.json`, por lo que `db:generate`/`db:migrate` no tienen un
historial Drizzle inicializado y pueden fallar. No borres `drizzle/meta` para
resolverlo. Hasta que se establezca y revise una línea base de migraciones,
usa `db:push` únicamente en bases locales/dev y aplica cambios a bases existentes
solo con SQL revisado y respaldos. La migración del directorio de negocios es
un SQL manual y no crea esa línea base.

## Funcionalidades y reglas de negocio

### Inicio de sesión y cuentas

- El cliente inicia el flujo con Google Identity Services; el backend verifica
  el ID token usando el Client ID esperado.
- La cuenta almacena identificador de Google, correo, nombre, foto y rol. El
  backend emite una cookie `httpOnly` con duración de siete días.
- Los datos sincronizados (lugares privados, favoritos y negocios) requieren
  una sesión autenticada.
- El rol `admin` se calcula con `ADMIN_EMAIL` y el email verificado almacenado para la cuenta en cada solicitud autenticada. El rol incluido en una cookie anterior no concede permisos.

### Lugares y categorías comunitarias

- `GET /api/community/bootstrap` entrega categorías y lugares públicos
  aprobados; con sesión también incluye los lugares propios y favoritos del
  usuario.
- Las categorías nuevas creadas por usuarios quedan pendientes de moderación,
  salvo las categorías base reconocidas por el backend. Un administrador puede
  aprobarlas o rechazarlas.
- Un lugar requiere nombre, categoría y coordenadas dentro de los límites
  metropolitanos configurados para Santa Cruz. La visibilidad predeterminada
  es privada.
- Los límites usados por el backend son latitud `-18.18` a `-17.5` y longitud
  `-63.48` a `-62.88`. Nombre, dirección y descripción tienen límites de
  longitud validados por Zod.
- Un usuario puede editar o eliminar sus propios lugares. Un administrador
  puede moderarlos; los lugares públicos pendientes no se exponen como públicos
  hasta su aprobación.
- Si un usuario modifica un lugar que ya era público aprobado, su visibilidad
  vuelve a pendiente para revisión.

### Negocios y sucursales

- Un usuario autenticado puede crear y administrar varios negocios, cada uno
  con entre 1 y 20 ubicaciones.
- Los campos del perfil son nombre, categoría controlada, descripción, enlaces
  HTTPS opcionales, teléfono y ubicaciones. Las coordenadas deben estar dentro
  del área metropolitana de Santa Cruz.
- Las categorías aceptadas son: Ropa y moda; Calzados; Restaurantes y
  cafeterías; Alimentos y bebidas; Salud y bienestar; Servicios profesionales;
  Hogar y decoración; Otros.
- Un negocio nuevo queda `pending`; solo administración decide si se publica,
  rechaza o archiva. No hay eliminación física desde la API.
- El propietario solo puede editar sus propios registros. Si el negocio ya fue
  aprobado, sus cambios se guardan como revisión pendiente; la versión aprobada
  se mantiene visible hasta que administración apruebe los cambios. Si la ficha
  estaba pendiente, rechazada o archivada, una edición la devuelve a pendiente.
- No se permite más de una revisión pendiente por negocio aprobado.
- La búsqueda pública devuelve solo negocios aprobados y busca en nombre,
  categoría y descripción. No comprueba stock, productos disponibles, precios
  ni horarios; la respuesta se limita a la información registrada.
- No se cargan ni almacenan archivos. Los enlaces a catálogos externos son
  simples URLs proporcionadas por el usuario. No existe un catálogo estructurado
  de productos o servicios en esta versión.

### Favoritos

- Cada usuario administra sus favoritos de forma privada.
- Se admiten favoritos de línea y de viaje A→B. Un viaje requiere coordenadas
  para origen y destino.
- El backend evita duplicar la misma línea favorita para un usuario; se pueden
  consultar y eliminar los favoritos propios.

### Feedback

- El usuario puede enviar feedback con calificación de 1 a 5, objetivo,
  categoría y comentario.
- Los objetivos posibles son línea, viaje, lugar o aplicación; las categorías
  son ruta desactualizada, parada, lugar erróneo, sugerencia o bug.
- Crear feedback permite sesión opcional; consultar el historial propio requiere
  autenticación.
- Administración puede marcar cada reporte como abierto, revisado o resuelto.

### Denuncias de transporte

- El envío es anónimo y se limita a cinco reportes por ventana de una hora y
  dirección de origen, sujeto a la configuración correcta del proxy.
- La denuncia registra línea, categoría, sentido, fecha y descripción. La
  ubicación, referencia de parada y monto son opcionales; latitud y longitud
  deben enviarse juntas.
- Las categorías son trato irrespetuoso, negativa de servicio, riesgo peatonal,
  conducción peligrosa, cobro excesivo, posible ebriedad y otro. El sentido
  puede ser ida, vuelta o no sabe.
- La ubicación está limitada al área metropolitana de Santa Cruz; el monto solo
  corresponde a denuncias de cobro excesivo y el incidente no puede estar en el
  futuro.
- Administración puede revisar y resolver los reportes. La denuncia es un
  registro del usuario, no una verificación independiente del incidente.

### SIMU y salud

- `GET /api/health` informa estado de API, conexión a PostgreSQL y presencia de
  configuración de Google/Gemini.
- `POST /api/agent/chat` solicita respuesta y acciones al modelo Gemini si hay
  clave configurada. Si el servicio no está configurado o falla, responde con
  `fallback: true` para que el frontend use el parser local.
- Las acciones del agente abarcan rutas, líneas, micros cercanos, alarma de
  proximidad, exploración de lugares y búsqueda de negocios aprobados. Las
  rutas y datos geográficos de micros se obtienen del frontend; no se persisten
  en estas tablas PostgreSQL.
- Los nombres de las herramientas declaradas al modelo son `planRoute`,
  `searchNearbyMicros`, `highlightLine`, `setGeofenceAlarm`, `searchBusinesses`
  y `explorePlaces`.

### Cómo busca el backend los negocios solicitados por el asistente

La búsqueda de negocios puede iniciarse de dos maneras:

- Gemini reconoce la intención y pide a `searchBusinesses` que consulte el texto
  escrito por el usuario.
- El frontend usa su intérprete local y ejecuta la misma consulta cuando
  Gemini no está disponible o el usuario no habilitó el envío en línea.

Ambas rutas llegan al mismo servicio. El servicio recibe únicamente el texto
de búsqueda y responde con resultados aprobados.

Solo se incluyen negocios cuyo estado sea público aprobado. No se muestran
negocios pendientes, rechazados o archivados. La búsqueda no consulta stock,
horarios, precios ni si un local está abierto. Puede mostrar únicamente los
datos que el dueño registró y el administrador aprobó.

Para encontrar coincidencias, el servicio usa:

- nombre del negocio;
- categoría;
- descripción;
- nombre de cada producto o servicio;
- etiquetas registradas para esos productos o servicios.

La ubicación se devuelve para colocar el negocio en el mapa y explicar cómo
llegar. No se usa para decidir si una palabra coincide con el negocio.
La ubicación, el teléfono y el sitio web no producen una coincidencia por sí
mismos.

Antes de buscar, el texto se convierte a letras minúsculas sin acentos ni
signos innecesarios. Palabras como “quiero”, “busca”, “donde”, “negocios”,
“para”, “una” y “tienen” se consideran palabras de conversación y se dejan
fuera del contenido buscado.

Después se aplican reglas simples de lenguaje:

- acepta formas relacionadas, como zapato, zapatos, calzado y zapatillas;
- reconoce variaciones como ropa, vestimenta y moda;
- acepta plural y singular sin depender de una coincidencia literal;
- corrige diferencias pequeñas de escritura, por ejemplo “camiza” respecto de
  “camisa” o “nesecito” respecto de “necesito”;
- identifica expresiones de deseo como “tengo antojo de”, “quisiera” o
  “me gustaría”.

La coincidencia no es solo exacta. El buscador calcula cuánto respaldo existe
entre las palabras útiles y los datos registrados. Una consulta corta puede
aceptar una coincidencia fuerte. Una consulta con varias palabras útiles exige
que varias coincidan. Si faltan datos importantes, no devuelve el negocio por
esa parte.

Por ejemplo:

- “¿Dónde venden zapatos?” reconoce el pedido de calzado y puede buscar una
  categoría como Calzados o una oferta registrada como Zapatos deportivos.
- “Tengo antojo de crema con fresas” busca dos contenidos: crema y fresas.
  El dato registrado debe contener ambos conceptos en nombre, descripción o
  etiquetas.
- “Necesito una camiza formal para hombre” reconoce el posible error de
  escritura y puede encontrar “Camisa formal” con etiquetas de hombre y ropa.

Si una consulta tiene un error, el sistema primero busca coincidencias normales.
Si no encuentra candidatos con esas coincidencias, vuelve a revisar las fichas
aprobadas con tolerancia a diferencias pequeñas de escritura.

Las respuestas llegan en dos pasos:

1. Se toman como máximo 500 fichas aprobadas candidatas y se calcula su
   coincidencia con el texto.
2. Se conserva solo lo que supera las reglas de coincidencia y se devuelven
   como máximo 30 resultados.

Este buscador es deliberadamente conservador. Puede reconocer lenguaje común,
sinónimos y errores frecuentes, pero no afirma que exista stock, disponibilidad
ni otro dato que no esté registrado. Cuando no tiene suficiente respaldo,
no devuelve esa información como si fuera verdadera.

## Rutas HTTP

Todas las rutas usan el prefijo `/api`.

| Método | Ruta | Acceso | Propósito |
| --- | --- | --- | --- |
| `GET` | `/health` | Público | Estado del servicio e integraciones. |
| `POST` | `/auth/session` | Público + ID token | Valida token de Google e inicia sesión. |
| `POST` | `/auth/google` | Público + ID token | Alias compatible para iniciar sesión con Google. |
| `GET` | `/auth/me` | Sesión opcional | Devuelve el usuario actual o `null`. |
| `POST` | `/auth/logout` | Público | Limpia la cookie de sesión. |
| `GET` | `/community/bootstrap` | Sesión opcional | Carga categorías, lugares visibles y favoritos propios. |
| `POST` | `/categories` | Usuario | Propone o crea una categoría. |
| `POST` | `/places` | Usuario | Crea un lugar propio. |
| `PATCH` / `DELETE` | `/places/:id` | Propietario o admin | Modifica o elimina un lugar autorizado. |
| `GET` | `/businesses/search?q=...` | Público | Busca fichas aprobadas. |
| `GET` | `/businesses/mine` | Usuario | Lista los negocios y sucursales propios. |
| `POST` | `/businesses` | Usuario | Crea negocio y ubicaciones; queda pendiente. |
| `PATCH` | `/businesses/:id` | Propietario | Actualiza ficha pendiente/rechazada o propone revisión si está aprobada. |
| `GET` / `POST` / `DELETE` | `/favorites` (`/:id` para `DELETE`) | Usuario | Administra favoritos propios. |
| `POST` | `/feedback` | Sesión opcional | Registra feedback. |
| `GET` | `/feedback/mine` | Usuario | Lista feedback propio. |
| `POST` | `/complaints` | Público | Registra una denuncia con rate limit. |
| `GET` | `/admin/moderation` | Admin | Consulta la cola de moderación. |
| `PATCH` | `/admin/moderation/:entity/:id` | Admin | Modera lugar, categoría, negocio, revisión, feedback o denuncia. |
| `POST` | `/agent/chat` | Público | Consulta SIMU o devuelve instrucción para fallback local. |

Los endpoints protegidos usan la cookie de sesión del backend. Los cambios que
usan cookies requieren un origen permitido por CORS; no agregues comodines en
producción.

## Verificación local

```bash
bun run lint
bun run test
bun run build
```

El servidor de desarrollo se inicia con `bun run dev`. Para probar la conexión
de base de datos, revisa `/api/health`; no uses tokens, cookies ni credenciales
reales en capturas o reportes.
