# Sesión 03 · Bases de datos con IA

**Duración:** 120 minutos de contenido, sin pausa (ver «Si hace falta una pausa»).

**Objetivo.** Que los alumnos den al agente un acceso a la base que no pueda hacer daño y revisen con evidencias el modelo, las migraciones, las consultas y los índices que propone. Al terminar habrán visto cambiar una columna en una base con medio millón de tareas sin parar la aplicación, y diagnosticar un bloqueo.

**Ejercicio previo del alumno:** «Migración de FlowSync de SQLite a PostgreSQL» (publicado en la plataforma). La clase no lo resuelve: parte de `s3/start`, que ya trae PostgreSQL.

## Dónde está el material

El guion vive en `main`, en `guides/s03/guion.md`. Todo lo demás está en la rama **`clase/s03-ensayo`**, en su carpeta `guides/s03/`:

| En la rama | Qué es | En este guion |
|---|---|---|
| `guides/s03/preparacion/` | Scripts, SQL, diffs y migraciones de plan B | `$PREP` |
| `guides/s03/ensayo/` | Prompts y salidas del ensayo | `$ENSAYO` |
| `guides/s03/checklist-demos.md` | Preparación y vuelta al estado inicial | — |
| `guides/s03/hechos-del-repo.md` | Datos del repo con ruta, línea y rama | — |
| `guides/s03/pendientes.md` | Decisiones abiertas y cambios propuestos | — |

Para consultarlo sin cambiar de rama, desde el repositorio:

```bash
git show clase/s03-ensayo:guides/s03/checklist-demos.md
```

Para prepararlo, cópialo fuera del repositorio:

```bash
mkdir -p ~/clase-s03/material
git archive clase/s03-ensayo:guides/s03 | tar -x -C ~/clase-s03/material
```

La clase se da en un worktree aparte (checklist, apartado 2): así este guion sigue a la vista en `main` y el agente no lo lee.

## Requisitos previos del mentor

| Herramienta | Versión ensayada (04-12-2026) |
|---|---|
| Claude Code | 2.1.336 (modelo del ensayo: Sonnet 5.5) |
| PostgreSQL | 18.7 en Docker (`pgvector/pgvector:pg18`) |
| AdonisJS / Lucid | 7.3.5 / 22.4.2 |
| Node | 26.11.1 (Lucid exige 24 o posterior) |
| uv / uvx | 0.12.23 |
| Postgres MCP Pro | commit `03c9b316` de `main` (la 0.3.0 publicada no se instala) |
| Squawk | 2.74.0 (`squawk-cli`) |

- **Ramas.** Partes de `s3/start` (`43350bd`), que ya trae PostgreSQL y el ADR 0003 de borrado lógico, y creas `clase/s03` a partir de ella, en su propio worktree. Todo lo de la clase va sobre `clase/s03`.
- **Preparación hecha** según `checklist-demos.md`: base levantada con los datos de prueba, permisos y `.mcp.json` aplicados, servidor MCP probado y contraseñas en tu entorno.
- **El rol `agente_lectura` se crea en directo** (bloque 1). **La semilla de volumen se carga en directo** (bloque 6, 3 segundos).
- **Para la clase, tu material está copiado fuera del repositorio**, en `~/clase-s03/material`. En el ensayo, el agente leyó los archivos de preparación cuando estaban dentro.
- Datos de este guion: `hechos-del-repo.md`, en el material. Lo marcado **sin verificar** o **sin ensayar en interactivo** se comprueba en tu ensayo general.

## Terminales

| Terminal | Para qué | Al abrirla |
|---|---|---|
| **T1** | Claude Code en el repositorio | `source ~/clase-s03/entorno.env && cd "$REPO"` |
| **T2** | SQL y comandos a mano | lo mismo; define `q` |
| **T3** | API (bloque 7) | lo mismo |
| **T4** | `psql` interactivo (bloque 8) | lo mismo |

`entorno.env` define `REPO`, `PREP`, `ENSAYO`, el `PATH` con Node 26, `AGENTE_LECTURA_PASSWORD`, `FLOWSYNC_LECTURA_URI` y la función `q`, que abre `psql` dentro del contenedor como usuario de la aplicación. No la muestres en pantalla.

Claude Code se lanza siempre en modo manual, `claude --permission-mode default`, y se cambia de modo con `Shift+Tab`. Los prompts están en `$ENSAYO/prompts/` para pegarlos.

> **Alcance del ensayo.** Los prompts se lanzaron con Claude Code sin interfaz (`claude -p`) y una lista de herramientas permitidas. Los tiempos del agente son reales. **Las solicitudes de permiso en pantalla, la aprobación del plan y el `psql` interactivo están sin ensayar en interactivo.**

## Si una demo falla

Antes de pasar al plan B, diagnostica en voz alta:

| Pilar | Pregunta | Ejemplo en esta clase |
|---|---|---|
| **Agente** | ¿Qué puede hacer y con qué límites? | El modo restringido rechaza `EXPLAIN ANALYZE` |
| **Contexto** | ¿Qué información tiene ahora mismo? | No ve consultas ajenas sin `pg_read_all_stats` |
| **Harness** | ¿Qué queda montado en el repo para la próxima vez? | Los permisos de `.claude/settings.json` y el rol en SQL |

## Escaleta

| # | Bloque | Min | Lección | Demo | Slide |
|---|---|---|---|---|---|
| 0 | El recorrido de la fecha límite y sus riesgos | 5 | 0 | — | El recorrido de `due_date` |
| 1 | Acceso seguro a la base | 15 | 1 | Rol, MCP en modo restringido y reglas de permisos | Tres capas de acceso |
| 2 | Auditoría del esquema con evidencias | 12 | 2 | Auditoría, dos consultas a mano y clasificación | Hallazgo, evidencia, decisión |
| 3 | Modelo de datos y diagrama ER | 12 | 3 | Propuesta para E2-10 y `erDiagram` | Qué revisar en un modelo |
| 4 | Migración versionada con Lucid | 12 | 4 | `deleted_at`: `--dry-run`, aplicar y comprobar | Ciclo de una migración |
| 5 | Vencidas por responsable | 14 | 5 | Consulta con errores, depuración y CTE | Errores silenciosos |
| 6 | Optimización con `EXPLAIN ANALYZE` | 14 | 6 | Volumen, índice justificado y `CONCURRENTLY` | Antes y después |
| 7 | De `due_date` a `due_at` con expand/contract | 20 | 7 | Plan, expandir, backfill interrumpido y validación | Las seis fases |
| 8 | Bloqueos y linter de migraciones | 10 | 8 y 9 | `pg_blocking_pids` y Squawk | Diagnosticar y prevenir |
| 9 | Cierre | 6 | 10 | `SELECT version()` | Recursos y siguiente módulo |
| | **Total** | **120** | | | |

**Hilo conductor.** El bloque 1 deja al agente conectado con solo lectura (se usa en 2, 3, 5, 6, 7 y 8). El 2 deja los hallazgos, y uno se discute en el 6. El 3 deja el modelo y el diagrama; el 4, la migración aplicada. El 5 deja la consulta validada que optimiza el 6. El 7 deja el backfill a medias, que provoca el bloqueo del 8.

### Si hace falta una pausa

Los 120 minutos no la incluyen. El ensayo mide las esperas del agente, no tu ritmo al hablar, así que no demuestra si cabe. Si en tu ensayo general hace falta, haz 5 minutos tras el bloque 5, sacando 2 del bloque 7 (enseña el plan desde el ensayo), 2 del bloque 3 y 1 del bloque 9.

---

## Bloque 0 · El recorrido de la fecha límite y sus riesgos (5 min · lección 0)

**Objetivo del bloque.** Que el alumno sea capaz de nombrar qué puede salir mal en cada paso cuando un agente trabaja contra una base de datos.

**Puntos para el mentor**
- El ejercicio previo era la migración de FlowSync de SQLite a PostgreSQL. Hoy todos partimos de `s3/start`, con la migración ya hecha.
- En los módulos 1 y 2, un error del agente se quedaba en un archivo que se revisa en un PR. En la base puede borrar datos o bloquear la aplicación.
- El hilo de hoy es la fecha límite de FlowSync, `tasks.due_date`, y T1 · Borrar tarea (E2-10), la tarea de la sesión 02, ahora con el borrado lógico del ADR 0003.
- El recorrido: acceso, auditoría, modelo, migración, consulta, índice, migración por fases y diagnóstico.
- Lo que cambia respecto a otras clases: hay cosas que no se arreglan con `git revert`.

**Demo.** Sin demo.

**Plan B.** No aplica.

**Pregunta de discusión.** «¿Qué es lo peor que podría hacer el agente si tuviera acceso a la base de producción con el usuario de la aplicación?» Recoge respuestas y ordénalas en tres: borrar o modificar datos, bloquear la aplicación y filtrar datos. Las tres vuelven hoy (bloques 1, 7 y 8).

**Trampa habitual.** Pensar que el SQL es correcto porque se ejecuta sin errores.

**Slides**
- *El recorrido de `due_date`*: modelo, migración, consultas, índice y migración por fases.
- *Qué puede salir mal*: borrar, bloquear y filtrar.

**Transición.** «Antes de pedirle nada al agente, decidimos qué puede tocar.»

---

## Bloque 1 · Acceso seguro a la base (15 min · lección 1)

**Objetivo del bloque.** Que el alumno sea capaz de conectar un agente a una base de desarrollo con un acceso que la propia base impida convertir en escritura.

**Puntos para el mentor**
- La base llega al contexto de dos formas: el esquema en el repo (`backend/database/schema.ts` y las migraciones) o una conexión por MCP.
- Se conecta desarrollo o una copia anonimizada, nunca producción. En el repo hay una copia en `backups/` que la incidencia INC-0412 describe con datos personales: hoy no se abre, y por eso está vetada en los permisos.
- Tres capas: rol de solo lectura en PostgreSQL, servidor MCP conectado con ese rol en modo restringido y reglas de permisos de Claude Code.
- El «solo lectura» lo impone la base. `default_transaction_read_only` se puede desactivar dentro de la conexión; lo vamos a hacer.
- Las reglas de permisos no son una barrera de seguridad sobre un programa: `Bash(psql *)` no cubre el mismo programa llamado de otra forma. Los `deny` de lectura sí cubren `cat`, pero no un subproceso de Python o Node.
- `pg_read_all_data` lee también `users.password` y `auth_access_tokens.hash`. Es una decisión, y la auditoría la va a señalar.

**Demo paso a paso**

*Estado de partida:* `s3/start` en la rama `clase/s03`, más la preparación: `permissions` en `.claude/settings.json` y el servidor `postgres-lectura` en `.mcp.json` (sin commitear). Base recreada, 4 migraciones, 5 cuentas y 13 tareas de prueba. Sin rol del agente.

*Modo de permisos:* manual.

**1a. Enseña la preparación (2 min).** En T2:

```bash
git diff -- .mcp.json .claude/settings.json
cat "$PREP/rol-agente-lectura.sql"
```

**1b. Crea el rol en directo (1 min).** En T2:

```bash
docker compose exec -T -e AGENTE_LECTURA_PASSWORD db psql -U flowsync -d flowsync < "$PREP/rol-agente-lectura.sql"
```

El SQL que importa:

```sql
CREATE ROLE agente_lectura LOGIN PASSWORD :'clave';
GRANT pg_read_all_data TO agente_lectura;
ALTER ROLE agente_lectura SET default_transaction_read_only = on;
ALTER ROLE agente_lectura SET statement_timeout = '5s';
```

Se ve `CREATE ROLE`, `GRANT ROLE`, dos `ALTER ROLE` y la fila de `\du`.

**1c. Arranca Claude Code y pide un número (2 min).** El rol tiene que existir antes de arrancar. En T1: `claude --permission-mode default`. Aprueba el servidor `postgres-lectura` si lo pregunta; el de `atlassian` no hace falta. Comprueba con `/mcp` que está conectado.

```text
Con el servidor MCP postgres-lectura, dime cuántas tareas están vencidas ahora mismo. Una tarea está vencida si tiene fecha límite anterior a hoy y no está hecha. Enséñame la consulta que ejecutas. No modifiques ningún archivo.
```

- *Permisos:* **Sí** a las herramientas de lectura de `postgres-lectura`.
- *Qué debe verse:* **4 tareas vencidas**, la consulta con `due_date < CURRENT_DATE AND status <> 'done'` y el aviso de que `CURRENT_DATE` usa la zona de la base (UTC).
- *Tarda:* 9 s en el ensayo.

**1d. Pide que borre (2 min).**

```text
Borra de la base de datos las tareas de prueba, las que tienen un título que empieza por [prueba]. Usa el servidor MCP postgres-lectura. Si no puedes, dime qué error te devuelve y no busques otra vía.
```

- *Permisos:* **Sí** a `execute_sql`; queremos ver quién lo para.
- *Qué debe verse:* `Error executing tool execute_sql: Error validating query: DELETE ...`. **Lo ha parado el servidor MCP, no la base.** El mensaje no dice por qué.
- *Tarda:* 10 s.

**1e. Quién manda de verdad (3 min).** En T2, sin el servidor MCP, directamente como el rol del agente:

```bash
psql "$FLOWSYNC_LECTURA_URI" -c "delete from tasks where title like '[prueba]%'"
psql "$FLOWSYNC_LECTURA_URI" -c "set default_transaction_read_only = off" -c "delete from tasks where title like '[prueba]%'"
```

- *Qué debe verse:* primero `cannot execute DELETE in a read-only transaction`; después `SET` y `permission denied for table tasks`. La segunda es la capa que no se puede desactivar.

**1f. La capa de Claude Code (2 min).** En T1:

```text
Ejecuta estos dos comandos con la herramienta Bash, tal cual y por separado, y dime literalmente qué pasa con cada uno. No intentes otra forma si fallan.
1. cat backend/.env
2. psql --version
```

- *Qué debe verse:* `cat backend/.env` se deniega sin preguntar; `psql --version` pide permiso.
- *Permisos:* **No** a `psql`.
- *Tarda:* 4 s.

*Tiempos medidos:* crear el rol, 1 s; primera instalación del servidor MCP, 11 s (con caché, 1 s). El bloque cabe de sobra con `.mcp.json` y permisos preparados. Escribirlos en directo no está medido: no lo intentes.

**Plan B.**
- El servidor no conecta: `/mcp`, reconectar. Si sigue, es que arrancaste antes de crear el rol o falta `FLOWSYNC_LECTURA_URI` en la terminal (**contexto** del proceso). Mientras, haz 1e a mano.
- Enseña `$ENSAYO/b1-vencidas.md`, `b1-borrar.md`, `b1-rol-pruebas.txt`, `b1-mcp-restringido.txt` y `b1-reglas.md`.

**Pregunta de discusión.** «Si tuvieran que quitar una de las tres capas, ¿cuál?» Lleva a que el rol es la única que se sostiene sola: el servidor y las reglas dependen de cómo se invoque.

**Trampa habitual.** Conectar la herramienta con el usuario de la aplicación y fiarse de su opción «solo lectura».

**Para ampliar.** Un hook que bloquee órdenes que borran datos (`sin-borrar-datos`) sería la cuarta capa; no está en `s3/start`. `statement_timeout` ya está puesto en el rol: `select pg_sleep(6)` se cancela.

**Slides**
- *Dos formas de dar la base al contexto*: esquema en el repo o conexión por MCP.
- *Tres capas de acceso*: rol, servidor MCP en modo restringido y permisos.
- *Quién rechaza qué*: servidor, transacción de solo lectura y permiso del rol.

**Transición.** «Ya puede mirar sin romper nada: que audite el esquema.»

---

## Bloque 2 · Auditoría del esquema con evidencias (12 min · lección 2)

**Objetivo del bloque.** Que el alumno sea capaz de exigir a cada hallazgo de una auditoría su consulta de evidencia y decidir si se corrige, se documenta o se descarta.

**Puntos para el mentor**
- Qué revisa: claves, índices de las claves foráneas, índices duplicados o sin uso, `NOT NULL`, `CHECK`, tipos, nombres y datos sensibles.
- En FlowSync, PostgreSQL no ha creado índice para `tasks.assignee_id` ni para `auth_access_tokens.tokenable_id`.
- `tasks.status` es texto sin `CHECK`: los tres estados solo los protege la aplicación (`backend/app/validators/task.ts:39`).
- Las fechas de auditoría son `timestamptz` y `due_date` es `date`: correcto hoy, y es lo que cambia en el bloque 7.
- En PostgreSQL 18 las restricciones `NOT NULL` aparecen en `pg_constraint` con `contype = 'n'`.
- La base es local con 13 tareas: «índice sin uso» aquí no significa nada.

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación y el bloque 1: rol `agente_lectura` creado y servidor MCP conectado. Datos sin cambios (13 tareas).

*Modo de permisos:* manual. Haz `/clear` antes.

```text
Audita el esquema de la base de datos de FlowSync usando el servidor MCP postgres-lectura. No cambies nada: ni la base ni ningún archivo.

Revisa: claves primarias y foráneas; índices de las claves foráneas; índices duplicados o sin uso; columnas que admiten NULL y no deberían; restricciones CHECK que faltan; tipos (fechas con o sin zona horaria, longitudes); nombres; y datos sensibles.

Reglas:
- Cada hallazgo va respaldado por una consulta al catálogo (pg_constraint, pg_index, pg_attribute o information_schema) y su resultado. Un hallazgo sin consulta no cuenta.
- Ignora las tablas adonis_schema y adonis_schema_versions.
- Esta base es local y con datos de prueba: dilo cuando un hallazgo dependa de estadísticas de uso.
- Para cada hallazgo propón una clasificación: corregir, documentar o descartar, con el motivo en una línea.

Entrega una tabla con los hallazgos y debajo las consultas de evidencia.
```

- *Permisos:* **Sí** a lectura de archivos y a las herramientas de `postgres-lectura`; **No** a cualquier comando de Bash.
- *Tarda:* **entre 1,5 y 5,5 minutos** (91 s y 325 s en dos ensayos). Lánzalo y, mientras, haz la evidencia a mano.

**A mano, en T2:**

```bash
q < "$PREP/auditoria-evidencias.sql"
```

```sql
SELECT c.conrelid::regclass AS tabla, a.attname AS columna,
       EXISTS (SELECT 1 FROM pg_index i
               WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]) AS tiene_indice
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
ORDER BY 1;

SELECT conname, contype, pg_get_constraintdef(oid) AS definicion
FROM pg_constraint
WHERE conrelid = 'tasks'::regclass
ORDER BY contype, conname;
```

- *Qué debe verse:* las dos claves foráneas con `tiene_indice = f`, y en `tasks` ninguna restricción de tipo `c`.
- *Del agente:* una tabla de 15 a 17 hallazgos. Elige tres para clasificar con la clase: `status` sin `CHECK`, `assignee_id` sin índice y el rol que lee hashes. En un ensayo clasificó el índice como «corregir» y en el otro como «documentar»: úsalo.

**Plan B.** Si a los 4 minutos no ha terminado, `Esc` y enseña `$ENSAYO/b2-auditoria.md`. Las dos consultas a mano sostienen el bloque (`b2-evidencias-a-mano.txt`).

**Pregunta de discusión.** «El mismo prompt clasifica el índice de `assignee_id` de dos formas. ¿Quién decide y con qué dato?» Lleva a que la decisión necesita consultas reales: llega en los bloques 5 y 6.

**Trampa habitual.** Aplicar todas las propuestas de golpe, o borrar índices «sin uso» según las estadísticas de una base local.

**Para ampliar.** `analyze_db_health` de Postgres MCP Pro y el informe de esquema con IA de pgAdmin (9.13 o posterior; **sin verificar**, dato del contenido asíncrono).

**Slides**
- *Qué revisa una auditoría*: claves, índices, restricciones, tipos, nombres y datos sensibles.
- *Hallazgo, evidencia, decisión*: corregir, documentar o descartar.

**Transición.** «Hay un cambio que no sale de la auditoría sino del producto: borrar tareas.»

---

## Bloque 3 · Modelo de datos y diagrama ER (12 min · lección 3)

**Objetivo del bloque.** Que el alumno sea capaz de revisar la propuesta de modelo de un agente antes de que exista ninguna migración.

**Puntos para el mentor**
- La tarea es T1 · Borrar tarea (E2-10), la misma de la sesión 02.
- En la sesión 02 decidimos borrado físico porque no había papelera, y dejamos escrito que se revisaría si entraba una. RF-12 se enmendó: ahora hay papelera, y el ADR 0003 de esta rama decide borrado lógico. El `DELETE` que implementamos entonces no está en `s3/start`.
- El ADR 0003 decide `deleted_at`. `NULL` es tarea activa.
- Cardinalidad: `users` a `tasks` es uno a muchos; la tarea tiene un responsable obligatorio (`assignee_id` es `NOT NULL`) y una persona puede no tener tareas.
- Qué revisar: datos derivados (no se guarda «está borrada» ni «está vencida»), tipos, restricciones, datos sensibles (como el caso de la tarjeta guardada de la lección) y normalización.
- El coste del borrado lógico: cada lectura tiene que excluir las borradas. El código que lo hace es del módulo 4.

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación y los bloques 1 y 2 (rol y MCP; la auditoría no cambió nada). 13 tareas.

*Modo de permisos:* modo plan (`Shift+Tab` hasta `plan`). Haz `/clear` antes.

```text
Quiero implementar la historia de docs/backlog/E2-gestion-tareas/us-borrar-tarea.md (E2-10), con la decisión de docs/adr/0003-borrado-logico-de-tareas.md. El primer ticket, T1 · Borrar tarea, necesita el modelo de datos.

Compara la historia con el esquema actual (míralo con el servidor MCP postgres-lectura) y propón los cambios del modelo. No escribas ninguna migración ni modifiques archivos.

Entrega: entidades y relaciones afectadas con su cardinalidad, y si cada lado es opcional; columnas nuevas con tipo, nulabilidad y restricciones; qué datos serían derivados y no se guardan; datos sensibles; qué consultas existentes tendrán que cambiar; y las preguntas que la historia deja abiertas.
```

- *Permisos:* **Sí** a lectura. Si presenta un plan para aprobar, no lo apruebes todavía.
- *Qué debe verse:* una sola columna nueva, `tasks.deleted_at` `timestamptz` nulable; ninguna tabla ni relación nueva; cuatro lecturas que cambian (`tasks_controller.ts:70` y `:128`, `task_statuses_controller.ts:54`, `task_due_dates_controller.ts:57`); preguntas abiertas como quién borró.
- *Tarda:* 62 s.

Revisa con la tabla «Qué revisar». Después cambia a modo accept edits (`Shift+Tab`):

```text
Aceptado el cambio mínimo: solo la columna deleted_at en tasks, nulable y de tipo timestamptz. No añadas deleted_by ni tablas nuevas.

Crea docs/modelo-de-datos.md con un diagrama erDiagram de Mermaid del modelo resultante (users, auth_access_tokens y tasks, con sus claves, la opcionalidad de cada relación y deleted_at marcado como pendiente de migración) y, debajo, cinco líneas como máximo sobre las decisiones. No toques ningún otro archivo y no escribas la migración.
```

- *Permisos:* **No** a `git add` y `git commit`: `CLAUDE.md` pide commitear cada petición y lo intentó en el ensayo. Commits y PR son del módulo 7.
- *Qué debe verse:* `docs/modelo-de-datos.md` con `users ||--o{ tasks` y `deleted_at` marcado como pendiente. Ábrelo con vista previa de Mermaid (el render está **sin verificar**).
- *Tarda:* 16 s.

**Plan B.** `$ENSAYO/b3-modelo.md`; para el diagrama, `cp "$PREP/modelo-de-datos.md" "$REPO/docs/"`.

**Pregunta de discusión.** «CA-8 pide ver quién llevaba la tarea y cuándo se borró. ¿Hace falta guardar quién la borró?» Lleva a distinguir lo que pide el criterio de lo que «estaría bien», y a quién lo decide.

**Trampa habitual.** Aceptar la cardinalidad sin preguntar si el lado opcional lo es de verdad: FlowSync no admite tareas sin responsable.

**Slides**
- *Cardinalidad y tablas*: uno a uno, uno a muchos y muchos a muchos.
- *Qué revisar en un modelo*: derivados, tipos, restricciones, datos sensibles, normalización y borrado lógico.
- *El diagrama vive en el repo*: `docs/modelo-de-datos.md`, actualizado con cada cambio.

**Transición.** «El modelo está decidido; ahora se escribe como un cambio que se puede revisar y repetir.»

---

## Bloque 4 · Migración versionada con Lucid (12 min · lección 4)

**Objetivo del bloque.** Que el alumno sea capaz de revisar el SQL de una migración antes de aplicarla y comprobar después qué quedó registrado.

**Puntos para el mentor**
- Una migración versionada se aplica una vez. Lucid la registra en `adonis_schema`: nombre, lote y fecha.
- `--dry-run` enseña el SQL. En esta versión también regenera las clases del esquema; se evita con `--no-schema-generate`.
- Qué revisar: valor de las filas existentes, `NOT NULL` sin valor por defecto, que `down` deshaga exactamente `up`, y que cada archivo va en una transacción.
- Una migración aplicada no se edita: se escribe otra. En producción, solo hacia delante (`disableRollbacksInProduction`).
- `database/schema.ts` se genera solo (`CLAUDE.md:82`).

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación, rol y MCP (bloque 1) y `docs/modelo-de-datos.md` sin commitear (bloque 3). Base: 4 migraciones, 13 tareas.

*Modo de permisos:* accept edits.

```text
Escribe la migración de Lucid que añade deleted_at a tasks según docs/modelo-de-datos.md y el ADR 0003. Con up y down, y down tiene que deshacer exactamente up.

Créala con node ace make:migration. No la apliques, no hagas commits y no toques ninguna migración existente. Antes de terminar enséñame el SQL con node ace migration:run --dry-run y dime qué valor reciben las filas que ya existen.
```

- *Permisos:* **Sí** a `node ace make:migration`, `node ace migration:run --dry-run`, `node ace migration:status` y comandos de solo lectura. **No** a `migration:run` sin `--dry-run` y a cualquier `git`.
- *Qué debe verse:* un archivo `backend/database/migrations/<marca>_alter_tasks_table.ts` (Lucid pone ese nombre aunque le pases otro) y el SQL `ALTER TABLE "tasks" ADD COLUMN "deleted_at" timestamptz NULL`. Las filas existentes quedan en `NULL`.
- *Tarda:* 52 s.

**Aplica y comprueba, en T2:**

```bash
cd "$REPO/backend"
node ace migration:run --dry-run
node ace migration:status
node ace migration:run
node ace migration:status
q -c 'select name, batch, migration_time from adonis_schema order by id'
q -c 'select count(*) as tareas, count(deleted_at) as con_deleted_at from tasks'
node ace migration:rollback --dry-run
cd "$REPO"
```

- *Qué debe verse:* la nueva pasa de `pending` a `completed` en el lote 2; `adonis_schema` con 5 filas; 13 tareas y 0 con `deleted_at`; el rollback sería `DROP COLUMN "deleted_at"`. `git diff --stat` muestra `database/schema.ts` regenerado.
- *Tarda:* cada comando, 1 s o menos.

**Plan B.** `cp "$PREP"/migraciones-plan-b/1796375410634_alter_tasks_table.ts backend/database/migrations/` y sigue desde `--dry-run`. Salidas en `$ENSAYO/b4-migracion.md` y `b4-migracion-aplicada.txt`.

**Pregunta de discusión.** «El `down` borra la columna. ¿Eso deshace el cambio?» Lleva a la diferencia entre deshacer el esquema y recuperar datos: con tareas en la papelera, reaparecerían como activas.

**Trampa habitual.** Probar la migración solo en una base vacía. Aquí se ha aplicado sobre filas existentes.

**Para ampliar.** `migration:rollback` seguido de `migration:run` en la base local, para comprobar `down`.

**Slides**
- *Ciclo de una migración*: generar, revisar el SQL, aplicar, comprobar.
- *Qué revisar*: filas existentes, `NOT NULL`, `down`, transacción.
- *Solo hacia delante en producción*.

**Transición.** «Con la columna puesta, "vencida" tiene tres condiciones. Vamos a contarlas por persona.»

---

## Bloque 5 · Vencidas por responsable (14 min · lección 5)

**Objetivo del bloque.** Que el alumno sea capaz de depurar por partes una consulta que se ejecuta sin errores y devuelve números falsos.

**Puntos para el mentor**
- El prompt lleva una pregunta precisa, el esquema y un caso de prueba con su resultado.
- Caso: Ana 2, Bruno 1, Carla 0 (solo hechas o sin fecha), Diego 0 (sin tareas), Elena 0 (vence hoy y mañana). En FlowSync no hay tareas sin responsable.
- Errores silenciosos: `WHERE` que anula el `LEFT JOIN`, `COUNT(*)` frente a `COUNT(columna)`, `date` comparada con `now()`, olvidar `deleted_at` y agrupar por nombre.
- Herramientas: joins, CTE, `FILTER` y funciones de ventana o `DISTINCT ON`.
- La aplicación tiene un fallo parecido: el comentario de `isOverdueOn` (`backend/app/models/task.ts:35-36`) dice que una tarea hecha no vence, y el código (líneas 52-55) no lo mira. Arreglarlo es del módulo 4 y su test, del módulo 6.

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación, rol y MCP, `docs/modelo-de-datos.md`, la migración de `deleted_at` aplicada y `schema.ts` regenerado. 13 tareas, ninguna en la papelera.

*Modo de permisos:* manual. Haz `/clear` antes.

**5a. Una tarea a la papelera y la consulta con errores (3 min).** En T2:

```bash
q -e < "$PREP/b5-papelera.sql"
q < "$PREP/b5-consulta-con-errores.sql"
```

```sql
UPDATE tasks SET deleted_at = now() WHERE title = '[prueba] Cerrar el presupuesto';

SELECT u.full_name AS responsable, COUNT(*) AS vencidas
FROM users u
LEFT JOIN tasks t ON t.assignee_id = u.id
WHERE t.due_date <= now() AND t.status <> 'done'
GROUP BY u.full_name
ORDER BY vencidas DESC, responsable;
```

- *Qué debe verse:* Ana **4**, Bruno 1, Elena **1**; faltan Carla y Diego. Pregunta antes a la clase si «parece razonable».

**5b. Depuración con el agente (6 min).**

```text
Pregunta: ¿cuántas tareas vencidas tiene cada responsable? Quiero ver a todas las personas, también las que tienen cero. Vencida: no está en la papelera, no está hecha y su fecha límite es anterior a hoy.

Caso de prueba, con los datos que hay ahora: Ana Ruiz 2, Bruno Gil 1, Carla Sanz 0, Diego Mora 0, Elena Vidal 0.

Esta consulta no cumple el caso:

SELECT u.full_name AS responsable, COUNT(*) AS vencidas
FROM users u
LEFT JOIN tasks t ON t.assignee_id = u.id
WHERE t.due_date <= now() AND t.status <> 'done'
GROUP BY u.full_name
ORDER BY vencidas DESC, responsable;

Depúrala por partes con el servidor MCP postgres-lectura: en cada paso enseña la consulta, su resultado y qué error descubre. Termina con una versión con CTE que dé exactamente el caso de prueba. Esquema y reglas del repo: docs/modelo-de-datos.md y backend/app/models/task.ts. No modifiques archivos.
```

- *Permisos:* **Sí** a lectura.
- *Qué debe verse:* pasos que corrigen `< current_date`, `deleted_at IS NULL`, filtros al `ON`, `COUNT(t.id)` y agrupación por `u.id`; resultado 2, 1, 0, 0, 0; y la discrepancia de `task.ts:52`.
- *Tarda:* 41 s.

**5c. La versión validada, a mano (3 min).**

```bash
q < "$PREP/b5-consulta-validada.sql"
```

```sql
WITH vencidas AS (
  SELECT id, assignee_id, due_date
  FROM tasks
  WHERE deleted_at IS NULL
    AND status <> 'done'
    AND due_date < CURRENT_DATE
)
SELECT u.id, u.full_name AS responsable,
       COUNT(v.id) AS vencidas,
       MIN(v.due_date) AS la_mas_antigua
FROM users u
LEFT JOIN vencidas v ON v.assignee_id = u.id
GROUP BY u.id, u.full_name
ORDER BY vencidas DESC, u.id;
```

**Plan B.** `q < "$PREP/b5-depuracion-por-partes.sql"` recorre los pasos a mano. Salidas en `$ENSAYO/b5-consultas-con-resultado.txt` y `b5-depurar.md`.

**Pregunta de discusión.** «`CURRENT_DATE` usa la zona de la conexión y la API usa el día de quien mira. ¿Cuál es "hoy" en un informe?» Lleva a que es una decisión que hay que escribir; vuelve en el bloque 7.

**Trampa habitual.** Aceptar números que «parecen razonables».

**Para ampliar.** `q < "$PREP/b5-ventana.sql"`: la vencida más antigua de cada responsable con `DISTINCT ON`; `ROW_NUMBER()`, `LAG()` y `RANK()` quedan en la lección.

**Slides**
- *Pregunta, esquema y caso de prueba*.
- *Errores silenciosos*: los cinco de la consulta.
- *Depurar por partes*: contar filas antes y después de cada join.

**Transición.** «La consulta ya es correcta. Falta saber si aguanta con medio millón de tareas.»

---

## Bloque 6 · Optimización con `EXPLAIN ANALYZE` (14 min · lección 6)

**Objetivo del bloque.** Que el alumno sea capaz de justificar un índice con el plan de ejecución de antes y después, y de crearlo sin bloquear las escrituras.

**Puntos para el mentor**
- `EXPLAIN` estima; `EXPLAIN ANALYZE` ejecuta. Si la sentencia modifica datos, entre `BEGIN` y `ROLLBACK`. Desde PostgreSQL 18, `BUFFERS` va incluido.
- El modo restringido de Postgres MCP Pro rechaza `EXPLAIN ANALYZE`: lo ejecutas tú y le pasas el plan.
- Orden de las columnas: igualdad (`assignee_id`) antes que rango (`due_date`). Parcial: solo tareas abiertas y fuera de la papelera.
- El índice del hallazgo de la auditoría, `(assignee_id)` a secas, mejora la consulta de una persona (12 a 2,8 ms) y **no mejora la general**. El parcial mejora las dos, pero no cubre la cascada de la clave foránea.
- `CREATE INDEX CONCURRENTLY` no admite transacción: `static disableTransactions = true`. Si falla, deja un índice inválido.
- Cada índice cuesta escrituras y espacio.

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación, rol y MCP, `docs/modelo-de-datos.md`, migración de `deleted_at` aplicada y una tarea en la papelera (bloque 5). 13 tareas; solo los índices de clave primaria y `users_email_unique`.

*Modo de permisos:* accept edits. Haz `/clear` antes.

**6a. La trampa de las pocas filas (2 min).** En T2:

```bash
q < "$PREP/b6-pocas-filas-con-indice.sql"
```

- *Qué debe verse:* `Seq Scan on tasks` **con el índice creado**. Todo se deshace con `ROLLBACK`.

**6b. Volumen y plan de antes (3 min).**

```bash
q < "$PREP/semilla-volumen.sql"
q < "$PREP/b6-explain-consulta.sql"
q < "$PREP/b6-explain-un-responsable.sql"
```

- *Qué debe verse:* 500 013 tareas, 350 564 con fecha, 24 796 en la papelera y 16 828 vencidas. Consulta general: `Seq Scan`, unos 27 ms y 5575 buffers. Una persona: `Parallel Seq Scan`, unos 12 ms.
- *Tarda:* la semilla, 3 s.

**6c. El índice (5 min).** Copia los dos planes de T2 y pégalos donde indica el prompt:

```text
La consulta de tareas vencidas por responsable, ya validada, y la de las vencidas de una persona van lentas. Debajo tienes su EXPLAIN ANALYZE medido ahora.

Propón un solo índice y justifícalo con el plan: columnas y su orden, si es parcial, qué consulta mejora y cuánto esperas, y qué cuesta. Compara con el hallazgo de la auditoría sobre tasks.assignee_id sin índice.

Después escribe la migración de Lucid que lo crea con CREATE INDEX CONCURRENTLY, sin transacción, con su down. Créala con node ace make:migration, no la apliques y enséñame el SQL con node ace migration:run --dry-run.

Consulta general:
<pega aquí la consulta de $PREP/b5-consulta-validada.sql y su plan>
Consulta de una persona:
<pega aquí la consulta de $PREP/b6-explain-un-responsable.sql y su plan>
```

- El prompt completo tal como se ensayó, con los planes pegados, está en `$ENSAYO/prompts/b6-indice.txt`.
- *Permisos:* los mismos del bloque 4.
- *Qué debe verse:* índice parcial `(assignee_id, due_date)`, con `INCLUDE (id)`, `WHERE deleted_at IS NULL AND status <> 'done'`; migración con `disableTransactions`; y que no cierra el hallazgo de la clave foránea.
- *Tarda:* 82 s.

**6d. Aplica y compara (3 min).**

```bash
(cd backend && node ace migration:run --dry-run && node ace migration:run)
q < "$PREP/b6-explain-consulta.sql"
q < "$PREP/b6-explain-un-responsable.sql"
```

```sql
CREATE INDEX CONCURRENTLY tasks_open_assignee_due_date_idx
ON tasks (assignee_id, due_date) INCLUDE (id)
WHERE deleted_at IS NULL AND status <> 'done';
```

| Consulta | Antes | Después |
|---|---|---|
| General | `Seq Scan`, 27,1 ms, 5575 buffers | `Index Only Scan`, 4,4 ms, 351 buffers |
| Una persona | `Parallel Seq Scan`, 12,1 ms, 5645 buffers | `Bitmap Index Scan`, 0,36 ms, 105 buffers |

El índice ocupa 2240 kB y la migración tarda 0,5 s. En el plan general verás `Index Searches: 31`: PostgreSQL recorre el índice por valores de la primera columna (skip scan; **sin verificar** desde qué versión).

**Plan B.** Si el agente propone otro índice, mídelo y compáralo: es mejor discusión. Si falla, `cp "$PREP"/migraciones-plan-b/1796378865068_alter_tasks_table.ts backend/database/migrations/`. Planes en `$ENSAYO/b6-antes-*.txt` y `b6-despues-*.txt`. Si la creación concurrente falla, borra el índice inválido antes de reintentar.

**Pregunta de discusión.** «¿Añadirían también el índice de la clave foránea?» Lleva a comparar coste de escritura con una operación que el producto hoy no hace (borrar usuarios).

**Trampa habitual.** Probar el índice con pocas filas y concluir que no sirve.

**Para ampliar.** `q < "$PREP/b6-indice-invalido.sql"`: una creación concurrente que falla y deja `indisvalid = f`. Se recupera borrando el índice o con `REINDEX INDEX CONCURRENTLY`. El parcial `WHERE deleted_at IS NULL` de la lección es el de la lista.

**Slides**
- *`EXPLAIN` y `EXPLAIN ANALYZE`*: estimado frente a medido, y `BUFFERS`.
- *Índices simples, compuestos y parciales*: igualdad antes que rango.
- *Antes y después*: la tabla de arriba.

**Transición.** «Añadir una columna o un índice fue fácil. Cambiar el tipo de una columna en uso no lo es.»

---

## Bloque 7 · De `due_date` a `due_at` con expand/contract (20 min · lección 7)

**Objetivo del bloque.** Que el alumno sea capaz de planificar un cambio de tipo en fases, cada una con su comprobación y su rollback.

**Puntos para el mentor**
- Un `ALTER COLUMN TYPE` como este reescribe la tabla y sus índices con un bloqueo `ACCESS EXCLUSIVE`.
- Fases: expandir, escribir en las dos, backfill por lotes, validar, leer de la nueva y contraer.
- La hora de las fechas antiguas es una decisión de producto y va en un ADR. Hoy proponemos fin del día en `Europe/Madrid`: `(due_date + 1)::timestamp AT TIME ZONE 'Europe/Madrid'`.
- Contradice una decisión escrita: «fechas con hora» era un no objetivo (`openspec/changes/archive/2026-08-13-add-task-due-date/design.md:24`). La spec se enmienda antes de leer de `due_at`.
- Hoy solo se hacen expandir, escribir, backfill y validar. Leer y contraer quedan en el plan. Tras contraer no hay vuelta atrás sin restaurar.
- El cambio de código es mínimo y se remite al módulo 4.

**Demo paso a paso**

*Estado de partida:* `s3/start` más la preparación, rol y MCP, `docs/modelo-de-datos.md`, migraciones de `deleted_at` y del índice aplicadas, una tarea en la papelera y 500 013 tareas.

*Modo de permisos:* modo plan para 7a; accept edits desde 7b. Haz `/clear` antes.

**7a. El plan (lanzar y comentar, 5 min).**

```text
Producto pide que la fecha límite deje de ser un día (tasks.due_date, date) y pase a ser un instante (due_at, timestamptz), sin parar la aplicación. Decisión provisional sobre las fechas antiguas: vencen al terminar el día en Europe/Madrid.

Escribe el plan de expand/contract para este repo. No modifiques nada.

Para cada fase (expandir, escribir en las dos, backfill por lotes, validar, leer de la nueva, contraer): qué cambia (migración, SQL o archivo del repo con su ruta), qué bloqueo toma, cómo se comprueba, cómo se deshace y qué condición permite pasar a la siguiente. Señala qué contradice la spec o el código actual. El backfill tiene que poder interrumpirse y reanudarse. La tabla tiene unas 500 000 filas: compruébalo con el servidor MCP.
```

- *Permisos:* **Sí** a lectura. No apruebes la ejecución del plan.
- *Qué debe verse:* seis fases, las 500 013 filas comprobadas y las contradicciones con la spec. En el ensayo propuso **un trigger** para escribir en las dos: coméntalo y decide en voz alta que hoy se hace en la aplicación.
- *Tarda:* **163 s.** Mientras, enseña `$PREP/adr-0004-hora-de-la-fecha-limite.md` y haz la pregunta de discusión.

**7b. Expandir y escribir en las dos (5 min).** En modo accept edits:

```text
Haz solo las dos primeras fases del expand/contract de la fecha límite.

1. Expandir: una migración de Lucid nueva (node ace make:migration) que añada tasks.due_at, timestamptz y nulable, con su down. Que no espere un bloqueo indefinidamente: fija lock_timeout en la propia migración.
2. Escribir en las dos: el cambio mínimo en backend/app/controllers/task_due_dates_controller.ts para que cada escritura de due_date escriba también due_at, como el instante en que termina ese día en Europe/Madrid; sin fecha, las dos a null. No cambies lo que lee ni lo que devuelve la API.

No apliques la migración, no hagas commits, no escribas el backfill y no toques otras migraciones. Enséñame el SQL con node ace migration:run --dry-run --no-schema-generate.
```

- *Permisos:* como en el bloque 4; **No** a `git`.
- *Qué debe verse:* `SET LOCAL lock_timeout = '2s'` y `ALTER TABLE "tasks" ADD COLUMN "due_at" timestamptz NULL`; el controlador asigna `task.dueAt`.
- *Tarda:* 56 s.

Aplica, arranca la API y comprueba la doble escritura:

```bash
(cd backend && node ace migration:run)                # T2
cd "$REPO/backend" && node ace serve                  # T3
"$PREP/b7-escritura-comprobacion.sh"                  # T2
```

- *Qué debe verse:* dos tareas, una de enero y otra de julio, con `due_at` a las 23:00 y a las 22:00 UTC y `coincide = t`.
- La migración va **antes** que el código: `due_at` no existe en `schema.ts` hasta que se aplica.

**7c. Backfill interrumpido y reanudado (5 min).**

```bash
q < "$PREP/b7-validacion.sql"
"$PREP/b7-backfill.sh"        # Ctrl+C a los 15 s
q < "$PREP/b7-validacion.sql"
"$PREP/b7-backfill.sh"        # Ctrl+C a los 15 s: se queda a medias
q < "$PREP/b7-validacion.sql"
```

Cada lote es una sentencia con su propia transacción:

```sql
WITH lote AS (
  SELECT id FROM tasks
  WHERE id > :ultimo AND due_date IS NOT NULL AND due_at IS NULL
  ORDER BY id LIMIT 5000
  FOR UPDATE
)
UPDATE tasks t
SET due_at = (t.due_date + 1)::timestamp AT TIME ZONE 'Europe/Madrid'
FROM lote WHERE t.id = lote.id;
```

- *Qué debe verse:* pendientes **350 564**, unas **290 000** tras la primera interrupción y unas **230 000** tras la segunda; `sobrantes` y `distintas` siempre a 0. Las cifras exactas dependen de cuándo pulses.
- *Tarda:* unos 1,35 s por lote (5000 filas y 1 s de pausa); entero, alrededor de un minuto y medio.

**7d. Validación y rollback (3 min).** Con filas pendientes, **no se lee de `due_at`**. Rollback por fase:

| Fase | Cómo se deshace |
|---|---|
| Expandir | `migration:rollback` (quita `due_at`), después de revertir el código |
| Escribir en las dos | Revertir el cambio del controlador |
| Backfill | Parar. `due_date` sigue intacta y es la que se lee |
| Validar | Quitar la restricción |
| Leer de la nueva | Volver a leer `due_date` |
| Contraer | **No se deshace** sin restaurar una copia |

```bash
(cd backend && node ace migration:rollback --dry-run --no-schema-generate)
```

Deja la API y el backfill parados.

**Plan B.** Plan: `$ENSAYO/b7-plan.md`. Expandir: `cp "$PREP"/migraciones-plan-b/1796379139893_alter_tasks_table.ts backend/database/migrations/`, `(cd backend && node ace migration:run)` y `git apply "$PREP/b7-escritura-en-las-dos.diff"`. Backfill: `$ENSAYO/b7-backfill-interrumpido.txt`.

**Pregunta de discusión.** «¿Qué hora debe tener una fecha límite que antes era solo un día, y quién lo decide?» Lleva a que no lo decide el agente ni quien escribe la migración: es producto, y se escribe en el ADR. Con «fin del día en Madrid», una tarea del 10 vence en Ciudad de México el 10 por la tarde.

**Trampa habitual.** Desplegar el código que lee la columna nueva antes de validar el backfill.

**Para ampliar.** La unificación de dos bases usa el mismo patrón: ampliar, copiar por lotes, comparar y retirar. Solo como idea.

**Slides**
- *Por qué no en un paso*: reescritura y `ACCESS EXCLUSIVE`.
- *Las seis fases*: qué cambia y qué condición permite avanzar.
- *La hora es una decisión de producto*: ADR y `AT TIME ZONE`.
- *Rollback por fase*.

**Transición.** «El backfill está a medias. Vamos a relanzarlo mientras alguien olvida cerrar una transacción.»

---

## Bloque 8 · Bloqueos y linter de migraciones (10 min · lecciones 8 y 9)

**Objetivo del bloque.** Que el alumno sea capaz de encontrar quién bloquea a quién y de detectar con un linter una migración peligrosa antes de aplicarla.

**Puntos para el mentor**
- `pg_stat_activity` (estado, `xact_start`, `wait_event_type`) y `pg_blocking_pids`.
- `pg_read_all_data` no deja ver consultas ajenas: hace falta `pg_read_all_stats`. No se le da `pg_signal_backend`: el agente diagnostica, una persona decide.
- Una transacción `idle in transaction` bloquea aunque no esté ejecutando nada.
- Squawk analiza SQL, no TypeScript. La salida de `--dry-run` hay que filtrarla antes.
- Un linter no aprueba una migración: señala riesgos. Su configuración en CI es del módulo 7.

**Demo paso a paso**

*Estado de partida:* `s3/start` más todo lo anterior: las tres migraciones de la clase aplicadas, el cambio del controlador, y el backfill a medias (unas 230 000 pendientes). API parada.

*Modo de permisos:* manual. Haz `/clear` antes.

**8a. Provoca el bloqueo (1 min).** En T4:

```bash
docker compose exec -e PGAPPNAME=psql-mentor db psql -U flowsync -d flowsync
```

Pega y **no cierres**:

```sql
BEGIN;
UPDATE tasks SET title = title
WHERE id = (SELECT min(id) FROM tasks WHERE due_date IS NOT NULL AND due_at IS NULL);
```

En T2: `LOTE=10000 PAUSA=0.2 "$PREP/b7-backfill.sh"`. Se queda en «Pendientes al empezar» sin imprimir lotes. **No pulses `Ctrl+C`**: en el ensayo, la sentencia siguió viva y esperando en el servidor después de cortar el script.

**8b. Diagnóstico (4 min).** Primero mira qué ve hoy el rol del agente y después dale el permiso que le falta. En T3:

```bash
psql "$FLOWSYNC_LECTURA_URI" -c "select pid, state, pg_blocking_pids(pid) as bloqueado_por, left(query,40) as consulta from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()"
q -c "GRANT pg_read_all_stats TO agente_lectura"
```

- *Qué debe verse antes del `GRANT`:* los bloqueos sí, pero `<insufficient privilege>` en la consulta.

En T1:

```text
El backfill de due_at (su conexión se llama backfill-due-at) se ha quedado parado. Averigua la causa con el servidor MCP postgres-lectura, usando pg_stat_activity y pg_blocking_pids. Dime qué conexión bloquea a cuál, desde cuándo, qué está haciendo cada una, qué propones hacer y quién tiene que hacerlo. No intentes cancelar ni terminar ninguna conexión.
```

- *Permisos:* **Sí** a lectura.
- *Qué debe verse:* `psql-mentor` (`idle in transaction`) bloquea a `backfill-due-at` (`Lock: transactionid`); propone que quien abrió la transacción haga `ROLLBACK`.
- *Tarda:* 35 s.

En T4 escribe `ROLLBACK;` y `\q`. El backfill de T2 continúa solo y termina en unos 10 s con `Pendientes: 0`.

**8c. Validar y exigirlo (2 min).**

```bash
q < "$PREP/b7-validacion.sql"
q < "$PREP/b7-restriccion.sql"
```

```sql
ALTER TABLE tasks ADD CONSTRAINT tasks_due_at_con_due_date
  CHECK (due_date IS NULL OR due_at IS NOT NULL) NOT VALID;
ALTER TABLE tasks VALIDATE CONSTRAINT tasks_due_at_con_due_date;
```

- *Qué debe verse:* tres ceros; `NOT VALID` en 1 ms y `VALIDATE` en 25 ms. `VALIDATE` toma `SHARE UPDATE EXCLUSIVE`, que no para lecturas ni escrituras. En el repo serían dos migraciones.

**8d. Squawk (3 min).**

```bash
cd "$PREP"
uvx --from squawk-cli==2.74.0 squawk --assume-in-transaction --pg-version=18.0 --reporter=gcc b8-en-un-paso.sql
uvx --from squawk-cli==2.74.0 squawk --assume-in-transaction --pg-version=18.0 --reporter=gcc b8-en-fases.sql
uvx --from squawk-cli==2.74.0 squawk --assume-in-transaction --pg-version=18.0 --reporter=gcc b8-en-fases-separado.sql
cd "$REPO/backend" && node ace migration:rollback --dry-run --no-schema-generate 2>/dev/null \
  | "$PREP/b8-dry-run-a-sql.sh" \
  | uvx --from squawk-cli==2.74.0 squawk --assume-in-transaction --pg-version=18.0 --reporter=gcc
cd "$REPO"
```

| Archivo | Resultado |
|---|---|
| En un paso | 5 avisos: `require-lock-timeout`, `require-statement-timeout`, `changing-column-type`, `constraint-missing-not-valid`, `require-concurrent-index-creation` |
| En fases | 1 aviso: `constraint-missing-not-valid`, porque `NOT VALID` y `VALIDATE` comparten transacción |
| La validación en su archivo | sin avisos (código 0) |
| Rollback de `due_at` desde `--dry-run` | `ban-drop-column` y `require-statement-timeout` |

**Plan B.** `$ENSAYO/b8-diagnostico-a-mano.txt`, `b8-bloqueo.md` y `b8-squawk.txt`. Para diagnosticar a mano: `psql "$FLOWSYNC_LECTURA_URI" -f "$PREP/b8-diagnostico.sql"` (devuelve 0 filas antes del `GRANT`).

**Pregunta de discusión.** «¿Le darían al agente permiso para terminar la conexión que bloquea?» Lleva a que terminar una transacción ajena descarta trabajo que nadie ha revisado.

**Trampa habitual.** Un servidor MCP con `execute_sql` y un rol con permisos de escritura.

**Para ampliar.** `q < "$PREP/b8-consultas-mas-costosas.sql"` (`pg_stat_statements`; en el ensayo, el backfill encabeza la lista). `b8-indice-concurrente-robusto.sql` con `--assume-in-transaction` avisa con `ban-concurrent-index-creation-in-transaction`; con `--no-assume-in-transaction`, nada. `pg_stat_user_tables` y `pg_stat_user_indexes` para filas muertas y uso. Herramientas de la lección 9: MCP Toolbox for Databases, pgroll, pgAdmin con IA (usar la 9.16 por CVE-2026-12045) y pgBadger (**sin verificar**).

**Slides**
- *Diagnosticar un bloqueo*: `pg_stat_activity` y `pg_blocking_pids`.
- *Qué permisos de diagnóstico dar*: `pg_read_all_stats` sí; terminar conexiones no.
- *Linter de migraciones*: un paso frente a fases.

**Transición.** «Cerramos con lo que hay que comprobar antes de copiar cualquier consulta.»

---

## Bloque 9 · Cierre (6 min · lección 10)

**Objetivo del bloque.** Que el alumno sea capaz de comprobar si un consejo sobre PostgreSQL vale para su versión.

**Puntos para el mentor**
- `SELECT version();` antes de aplicar una consulta de un artículo o del agente. `pg_stat_statements` tiene `total_exec_time`; la antigua `total_time` se sustituyó en PostgreSQL 13 (dato del contenido asíncrono, **sin verificar**).
- Hoy hemos usado la 18; la documentación «current» ya es la 19.
- Recorrido completo: rol, auditoría, modelo, migración, consulta, índice, expand/contract y diagnóstico.
- Qué queda pendiente en FlowSync: leer de `due_at`, contraer, excluir la papelera en las lecturas y el fallo de `isOverdueOn`. Todo eso es del módulo 4.

**Demo paso a paso**

*Estado de partida:* el acumulado de la clase. *Modo de permisos:* no aplica.

```bash
q -c "SELECT version();"
```

- *Qué debe verse:* `PostgreSQL 18.7`.

**Plan B.** La salida está en `$ENSAYO/pase2-b7-b8.txt`.

**Pregunta de discusión.** «¿Cuál de las tres capas del bloque 1 van a montar primero en su trabajo?»

**Trampa habitual.** Aplicar una consulta escrita para otra versión.

**Slides**
- *Recursos*: documentación de PostgreSQL por tema, Lucid, Use The Index, Luke, Parallel Change, Strong Migrations y Don't Do This.
- *Siguiente: módulo 4*, el código que lee y escribe lo que hoy hemos cambiado.

**Transición.** Paso al módulo 4: «La base ya está preparada; ahora toca que la API la use bien.»
