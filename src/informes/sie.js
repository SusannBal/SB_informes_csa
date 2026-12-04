/**
 * Datos para cargar las notas de un trimestre en el SIE.
 *
 * La profesora tutora carga a mano, estudiante por estudiante, las notas de
 * todas las áreas. Acá se prepara lo que hace falta para automatizarlo: un
 * archivo JSON con las notas del trimestre elegido y el texto que se le da a
 * Claude Desktop para que las cargue.
 *
 * Una nota vacía en el centralizador sigue vacía (null): no se inventa un 0.
 */
import { notaDe } from "../dominio/reglas.js";

/** Nombre de cada área tal como aparece en el formulario del SIE, en su orden. */
export const AREAS_SIE = [
  { codigo: "CYL", nombre: "COMUNICACIÓN Y LENGUAJES: LENGUA CASTELLANA Y ORIGINARIA" },
  { codigo: "LEX", nombre: "LENGUA EXTRANJERA" },
  { codigo: "CSO", nombre: "CIENCIAS SOCIALES" },
  { codigo: "EFD", nombre: "EDUCACIÓN FÍSICA Y DEPORTES" },
  { codigo: "EMU", nombre: "EDUCACIÓN MUSICAL" },
  { codigo: "APV", nombre: "ARTES PLÁSTICAS Y VISUALES" },
  { codigo: "MAT", nombre: "MATEMÁTICA" },
  { codigo: "CNA", nombre: "CIENCIAS NATURALES: BIOLOGÍA - GEOGRAFÍA" },
  { codigo: "FIS", nombre: "CIENCIAS NATURALES: FÍSICA" },
  { codigo: "QMC", nombre: "CIENCIAS NATURALES: QUÍMICA" },
  { codigo: "CFP", nombre: "COSMOVISIONES, FILOSOFÍA Y SICOLOGÍA" },
  { codigo: "VER", nombre: "VALORES, ESPIRITUALIDAD Y RELIGIONES" },
  { codigo: "TEC", nombre: "TÉCNICA TECNOLÓGICA GENERAL" },
];

const GRADOS = ["Primero", "Segundo", "Tercero", "Cuarto", "Quinto", "Sexto"];
const TRIMESTRES = ["Primer", "Segundo", "Tercer"];

/** "S4A" → { grado: "Cuarto de Secundaria", paralelo: "A" } */
export function describirCurso(curso) {
  const m = /^S?([1-6])([A-D])$/.exec((curso || "").toUpperCase());
  if (!m) return { grado: curso || "", paralelo: "" };
  return { grado: `${GRADOS[Number(m[1]) - 1]} de Secundaria`, paralelo: m[2] };
}

export function prepararSie(curso, trimestre) {
  const { grado, paralelo } = describirCurso(curso.curso);
  const presentes = AREAS_SIE.filter(a => curso.areas.includes(a.codigo));

  const estudiantes = curso.estudiantes.map(e => ({
    nro: e.nro,
    nombre: e.nombre,
    notas: Object.fromEntries(
      presentes.map(a => [a.nombre, notaDe(e.notas[a.codigo], trimestre)])
    ),
  }));

  const vacias = estudiantes.reduce(
    (n, e) => n + Object.values(e.notas).filter(v => v === null).length, 0);

  return {
    curso: curso.curso,
    grado,
    paralelo,
    gestion: curso.gestion,
    trimestre,
    trimestreNombre: `${TRIMESTRES[trimestre - 1]} trimestre`,
    totalEstudiantes: estudiantes.length,
    areas: presentes,
    vacias,
    json: {
      curso: curso.curso,
      grado,
      paralelo,
      gestion: curso.gestion,
      trimestre: `${TRIMESTRES[trimestre - 1]} trimestre`,
      total_estudiantes: estudiantes.length,
      areas: presentes.map(a => a.nombre),
      estudiantes,
    },
  };
}

export function nombreArchivoSie(datos) {
  return `notas_SIE_${datos.curso}_T${datos.trimestre}.json`;
}

/** Texto para pegar en Claude Desktop, ya con los números de este curso. */
export function promptSie(datos, rutaArchivo = "[RUTA_DONDE_GUARDASTE_EL_ARCHIVO]") {
  const archivo = nombreArchivoSie(datos);
  const lista = datos.areas.map(a => `      - ${a.nombre}`).join("\n");
  return `Necesito que me ayudes a cargar calificaciones del ${datos.trimestreNombre.toLowerCase()} en el sistema SIE académico de Bolivia.

ARCHIVO DE DATOS:
- Tengo un archivo JSON llamado "${archivo}" en ${rutaArchivo}
- Contiene ${datos.totalEstudiantes} estudiantes de ${datos.grado}, Paralelo ${datos.paralelo}
- Cada estudiante tiene ${datos.areas.length} calificaciones de áreas

SITIO WEB:
- URL: https://academico.sie.gob.bo/sie/infoEstudiante/#
- Ya estoy logueado
- Ya estoy en la pantalla de "Recibidos" donde se ve la lista de estudiantes de ${datos.grado.split(" ")[0]} - ${datos.paralelo}

PROCESO QUE NECESITO:
1. Lee el archivo JSON para cargar los datos en memoria
2. Para CADA estudiante (del 1 al ${datos.totalEstudiantes}):
   a. Haz clic en el botón rojo de "Opciones" (columna derecha)
   b. Espera a que se abra el formulario de calificaciones
   c. Ingresa las ${datos.areas.length} notas en los campos correspondientes:
${lista}
   d. Haz clic en "Guardar Cambios"
   e. Espera confirmación
   f. Cierra el formulario y vuelve a la lista
   g. Continúa con el siguiente estudiante

IMPORTANTE:
- Ve DESPACIO, espera que cada página cargue completamente
- Si una nota es null (vacía) en el JSON, deja ese campo vacío: no escribas 0 ni ningún otro valor
- Si encuentras algún error, detente y avísame
- Muéstrame el progreso cada 5 estudiantes
- Si un campo no acepta el valor, sáltalo y avísame al final

¿Estás listo para comenzar? Por favor confirma que puedes ver mi pantalla y el archivo JSON antes de empezar.`;
}
