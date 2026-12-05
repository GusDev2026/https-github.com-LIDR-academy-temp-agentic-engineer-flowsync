/**
 * Semilla del ejercicio del módulo 3: migración de FlowSync de SQLite a PostgreSQL.
 *
 * Carga en la base de SQLite de desarrollo (tmp/db.sqlite3) unos datos de prueba
 * realistas y, a propósito, algunos que SQLite acepta y PostgreSQL no. El
 * ejercicio consiste en encontrarlos, decidir qué hacer con ellos y migrar el
 * resto sin perder ni deformar nada.
 *
 * Uso, desde backend/ y con las migraciones ya aplicadas (make setup):
 *
 *   node database/ejercicio-m3/semilla.mjs            # carga si la base está vacía
 *   node database/ejercicio-m3/semilla.mjs --reset    # vacía y vuelve a cargar
 *
 * Los usuarios de la semilla no pueden iniciar sesión: su contraseña no es un
 * hash válido. Para probar la aplicación, regístrate con un usuario tuyo.
 */
import Database from 'better-sqlite3'
import { existsSync } from 'node:fs'

const RUTA = 'tmp/db.sqlite3'
if (!existsSync(RUTA)) {
  console.error(`No existe ${RUTA}. Ejecuta antes "make setup" desde la raíz del proyecto.`)
  process.exit(1)
}

const db = new Database(RUTA)
const reset = process.argv.includes('--reset')

const tareasExistentes = db.prepare('SELECT COUNT(*) AS n FROM tasks').get().n
if (tareasExistentes > 0 && !reset) {
  console.error(
    `La base ya tiene ${tareasExistentes} tareas. Para vaciarla y volver a cargar la semilla, usa --reset.`
  )
  process.exit(1)
}

// better-sqlite3 activa las claves foráneas por defecto. Se desactivan para
// poder cargar las filas huérfanas, como pasaría con datos importados a mano.
db.pragma('foreign_keys = OFF')

// Fechas relativas a hoy, para que siempre haya tareas vencidas y una que vence hoy.
const dia = (desplazamiento) => {
  const d = new Date()
  d.setDate(d.getDate() + desplazamiento)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const momento = (desplazamiento, hora = '09:30:00') => `${dia(desplazamiento)} ${hora}`

const usuarios = [
  [1, 'Lucía Martín', 'lucia.martin@flowsync.test'],
  [2, 'Diego Ramírez', 'diego.ramirez@flowsync.test'],
  [3, 'Ana Castro', 'ana.castro@flowsync.test'],
  [4, 'Tomás Vidal', 'tomas.vidal@flowsync.test'],
  [5, null, 'sin.nombre@flowsync.test'],
  // Caso: email de más de 254 caracteres. SQLite no aplica el límite de varchar(254).
  [6, 'Marta Ruiz', `marta.ruiz.${'cuenta-importada-del-sistema-anterior.'.repeat(7)}@flowsync.test`],
]

// [título, estado, responsable, due_date, días desde la creación]
const tareas = [
  // Pendientes y en curso, sin vencer o sin fecha
  ['Preparar la demo del lunes', 'pending', 1, dia(5), -20],
  ['Revisar el contrato con el proveedor de correo', 'pending', 2, dia(12), -18],
  ['Actualizar el texto de la pantalla de bienvenida', 'pending', 3, null, -17],
  ['Traducir los mensajes de error al portugués', 'pending', 4, dia(30), -16],
  ['Documentar el endpoint de borrado', 'pending', 1, null, -15],
  ['Revisar permisos del bucket de adjuntos', 'pending', 2, dia(3), -15],
  ['Planificar la retro del sprint', 'pending', 3, dia(7), -14],
  ['Ordenar el backlog de la épica E3', 'pending', 5, null, -13],
  ['Pedir presupuesto de licencias', 'pending', 4, dia(21), -12],
  ['Configurar alertas de errores en producción', 'pending', 1, dia(9), -11],
  ['Revisar la accesibilidad del formulario de alta', 'pending', 2, null, -10],
  ['Actualizar dependencias del frontend', 'pending', 3, dia(14), -9],
  ['Escribir el anuncio de la nueva versión', 'pending', 4, dia(2), -8],
  ['Preparar datos de ejemplo para la formación', 'pending', 5, null, -7],
  ['Cerrar incidencias duplicadas', 'pending', 1, dia(1), -6],
  ['Revisar el texto legal del registro', 'in_progress', 2, dia(4), -19],
  ['Migrar los avisos a la nueva plantilla', 'in_progress', 3, dia(10), -17],
  ['Mejorar el mensaje de sesión caducada', 'in_progress', 4, null, -14],
  ['Añadir filtro por estado en la lista', 'in_progress', 1, dia(6), -12],
  ['Revisar el rendimiento de la lista de tareas', 'in_progress', 2, dia(15), -10],
  ['Probar el alta en móvil', 'in_progress', 3, null, -9],
  ['Preparar la guía de estilo de los commits', 'in_progress', 5, dia(8), -7],
  ['Revisar el contraste de los botones', 'in_progress', 4, dia(11), -5],
  // Hechas
  ['Crear el repositorio del proyecto', 'done', 1, null, -60],
  ['Definir los estados de una tarea', 'done', 2, null, -58],
  ['Configurar el entorno de pruebas', 'done', 3, dia(-40), -55],
  ['Diseñar la pantalla de lista', 'done', 4, dia(-35), -50],
  ['Implementar el registro de usuarios', 'done', 1, dia(-30), -48],
  ['Implementar el inicio de sesión', 'done', 2, dia(-28), -45],
  ['Escribir el PRD del MVP', 'done', 3, null, -44],
  ['Revisar los criterios de la fecha límite', 'done', 5, dia(-20), -40],
  ['Publicar la primera versión interna', 'done', 1, dia(-15), -35],
  ['Configurar el linter', 'done', 4, null, -33],
  // Caso: vencidas (fecha anterior a hoy y sin terminar). Tienen que seguir
  // apareciendo como vencidas después de migrar.
  ['Enviar el informe mensual a dirección', 'pending', 1, dia(-1), -25],
  ['Renovar el certificado del dominio', 'pending', 2, dia(-3), -24],
  ['Responder a la auditoría de seguridad', 'in_progress', 3, dia(-7), -30],
  ['Cerrar el trimestre en la herramienta de horas', 'pending', 4, dia(-12), -40],
  ['Validar la factura del hosting', 'in_progress', 5, dia(-2), -22],
  // Caso: vence hoy. Todavía no está vencida.
  ['Subir las slides de la presentación', 'pending', 1, dia(0), -4],
  // Caso: hechas con fecha pasada. No cuentan como vencidas.
  ['Entregar la propuesta al cliente', 'done', 2, dia(-5), -26],
  ['Cerrar la encuesta de satisfacción', 'done', 3, dia(-9), -27],
]

const insertarUsuario = db.prepare(
  'INSERT INTO users (id, full_name, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
)
const insertarTarea = db.prepare(
  'INSERT INTO tasks (title, status, assignee_id, due_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
)
const insertarToken = db.prepare(
  'INSERT INTO auth_access_tokens (tokenable_id, type, name, hash, abilities, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
)

const cargar = db.transaction(() => {
  if (reset) {
    db.exec("DELETE FROM auth_access_tokens; DELETE FROM tasks; DELETE FROM users;")
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('users', 'tasks', 'auth_access_tokens');")
  }

  for (const [id, nombre, email] of usuarios) {
    insertarUsuario.run(id, nombre, email, 'semilla-sin-acceso', momento(-90), momento(-90))
  }

  for (const [titulo, estado, responsable, vence, creada] of tareas) {
    insertarTarea.run(titulo, estado, responsable, vence, momento(creada), momento(creada, '17:00:00'))
  }

  // Caso: título de más de 200 caracteres. SQLite no aplica el límite de varchar(200).
  insertarTarea.run(
    'Revisar con el equipo de producto todas las peticiones recibidas por correo durante el último trimestre, ' +
      'agruparlas por tema, descartar las duplicadas y preparar una propuesta priorizada para la reunión de planificación',
    'pending', 2, dia(20), momento(-3), momento(-3)
  )

  // Caso: clave foránea rota. La tarea apunta a un usuario que ya no existe.
  insertarTarea.run('Revisar el acceso del antiguo becario', 'pending', 99, dia(10), momento(-50), momento(-50))

  // Caso: due_date con hora. SQLite guarda el texto tal cual en una columna date.
  insertarTarea.run('Revisar el plan de vacaciones', 'pending', 3, `${dia(-4)} 00:00:00`, momento(-15), momento(-15))

  // Caso: due_date guardada como número (milisegundos desde 1970), no como texto.
  const enMilisegundos = new Date(`${dia(25)}T00:00:00Z`).getTime()
  insertarTarea.run('Preparar el cierre del año', 'pending', 4, enMilisegundos, momento(-6), momento(-6))

  // Caso: created_at en otro formato, ISO con zona horaria, como el de un script de importación.
  insertarTarea.run('Revisar la política de copias de seguridad', 'in_progress', 1, dia(18),
    `${dia(-14)}T08:15:00.000+01:00`, momento(-14))

  // Caso: estado fuera de la lista. Migra sin error, pero la aplicación no la muestra.
  insertarTarea.run('Archivar los tickets del sistema antiguo', 'Done', 2, null, momento(-70), momento(-70))

  // Caso: token huérfano. Pertenece a un usuario borrado.
  insertarToken.run(98, 'auth_token', 'sesión antigua', 'hash-de-semilla', '["*"]', momento(-80), momento(-80))
})

cargar()

const contar = (tabla) => db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}`).get().n
console.log('Semilla del ejercicio del módulo 3 cargada en', RUTA)
console.log(`  users: ${contar('users')}`)
console.log(`  tasks: ${contar('tasks')}`)
console.log(`  auth_access_tokens: ${contar('auth_access_tokens')}`)
console.log('Anota estos números: son los que tendrás que encontrar en PostgreSQL.')

