import { useMemo, useState } from "react";
import { saveAs } from "file-saver";
import { prepararSie, promptSie, nombreArchivoSie } from "../informes/sie";

/**
 * Último paso del apartado "Notas para el SIE": el JSON con las notas del
 * trimestre y el texto para que Claude Desktop las cargue en el sistema.
 */
export default function PasoSie({ curso, trimestre, retroceder }) {
  const [ruta, setRuta] = useState("");
  const [copiado, setCopiado] = useState(false);

  const datos = useMemo(() => prepararSie(curso, trimestre), [curso, trimestre]);
  const prompt = promptSie(datos, ruta.trim() || undefined);

  const descargarJson = () => {
    const blob = new Blob([JSON.stringify(datos.json, null, 2)], { type: "application/json" });
    saveAs(blob, nombreArchivoSie(datos));
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="paso">
      <h2>Notas para el SIE</h2>

      <ul className="resumen">
        <li>{datos.grado}, paralelo <strong>{datos.paralelo}</strong> · {datos.trimestreNombre} · gestión {datos.gestion}</li>
        <li>{datos.totalEstudiantes} estudiantes · {datos.areas.length} áreas</li>
        {datos.vacias > 0 && (
          <li className="aviso-inline">
            {datos.vacias} nota(s) vacía(s) en el centralizador: quedan vacías, no se cargan como 0.
          </li>
        )}
      </ul>

      <section className="bloque">
        <h3>1 · Archivo con las notas</h3>
        <button className="btn-primary" onClick={descargarJson}>
          Descargar {nombreArchivoSie(datos)}
        </button>
      </section>

      <section className="bloque">
        <h3>2 · Texto para Claude Desktop</h3>
        <p className="ayuda">Dónde guardaste el archivo (opcional, queda escrito en el texto):</p>
        <input
          type="text"
          value={ruta}
          onChange={e => setRuta(e.target.value)}
          placeholder="Ej: Escritorio"
        />
        <textarea readOnly value={prompt} rows={14} style={{ width: "100%", marginTop: "0.75rem" }} />
        <div className="acciones">
          <button className="btn-primary" onClick={copiar}>
            {copiado ? "¡Copiado!" : "Copiar texto"}
          </button>
        </div>
      </section>

      <div className="acciones">
        <button className="btn-back" onClick={retroceder}>← Atrás</button>
      </div>
    </div>
  );
}
