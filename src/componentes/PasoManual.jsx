import { useEffect } from "react";
import { GRADOS_POR_DEFECTO } from "../informes/temas";
import { notaDe, NOTA_MINIMA } from "../dominio/reglas";
import { compararCursos } from "../dominio/areas";
import { DIFICULTADES_FRECUENTES, ESTRATEGIAS_POR_DIFICULTAD, VALORES_FRECUENTES } from "../dominio/catalogos";

/**
 * Las dificultades elegidas en la nómina del área tienen que aparecer en la
 * tabla de estrategias, cada una con sus soluciones. Agrega las que faltan;
 * no toca ni borra lo que la profesora ya escribió o quitó a mano.
 */
function conEstrategiasDeLasDificultades(detalles, filas) {
  const norm = t => (t || "").trim().toLowerCase();
  const actuales = filas.filter(f => norm(f.dificultad) || norm(f.estrategia));
  const yaEstan = new Set(actuales.map(f => norm(f.dificultad)));
  const nuevas = [];
  for (const d of Object.values(detalles || {})) {
    const dificultad = (d || "").trim();
    const sugeridas = ESTRATEGIAS_POR_DIFICULTAD[dificultad];
    if (!sugeridas || yaEstan.has(norm(dificultad))) continue;
    yaEstan.add(norm(dificultad));
    nuevas.push({ dificultad, estrategia: sugeridas[0] });
  }
  return nuevas.length ? [...actuales, ...nuevas] : null;
}

/**
 * Paso 4: lo único que no está en las notas.
 *
 * Cada informe pide lo suyo y nada más: el de tutoría no pregunta por temas
 * avanzados, y el de temas no pregunta por valores ético-morales.
 */
export default function PasoManual({ modo, cursos, trimestre, manual, setManual, avanzar, retroceder }) {
  const set = (campo, valor) => setManual({ ...manual, [campo]: valor });

  // Cambia la dificultad de un estudiante y, si es una de la lista, deja su
  // fila de soluciones en la tabla de estrategias.
  const cambiarDetalle = (clave, texto) => {
    const detalles = { ...(manual.detalles || {}), [clave]: texto };
    // Volver atrás: si la fila de soluciones de una dificultad la puso el
    // sistema, sigue sin tocar y ya nadie la usa, se retira.
    const usadas = new Set(Object.values(detalles).map(d => (d || "").trim()));
    const base = (manual.estrategiasArea ?? []).filter(f => {
      const auto = ESTRATEGIAS_POR_DIFICULTAD[(f.dificultad || "").trim()];
      const intacta = auto && (f.estrategia || "") === auto[0];
      return !(intacta && !usadas.has((f.dificultad || "").trim()));
    });
    const filas = conEstrategiasDeLasDificultades(detalles, base) ?? base;
    setManual({ ...manual, detalles, estrategiasArea: filas });
  };

  // Al entrar: las dificultades que ya se habían elegido también cuentan.
  useEffect(() => {
    if (modo !== "area") return;
    const filas = conEstrategiasDeLasDificultades(manual.detalles, manual.estrategiasArea ?? []);
    if (filas) setManual({ ...manual, estrategiasArea: filas });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lista = (campo, porDefecto) => manual[campo] ?? porDefecto;

  const cambiarEnLista = (campo, porDefecto, indice, clave, valor) => {
    const actual = [...lista(campo, porDefecto)];
    actual[indice] = { ...actual[indice], [clave]: valor };
    set(campo, actual);
  };

  const agregar = (campo, porDefecto, fila) => set(campo, [...lista(campo, porDefecto), fila]);
  const quitar = (campo, porDefecto, indice) =>
    set(campo, lista(campo, porDefecto).filter((_, i) => i !== indice));

  // conSugerencias: listas para elegir dificultad y estrategia (sin llenar nada).
  // Si la dificultad es una de la lista, se ofrecen sus estrategias; si no, todas.
  const opcionesDeEstrategia = (dificultad) => {
    const propias = ESTRATEGIAS_POR_DIFICULTAD[(dificultad || "").trim()];
    if (propias) return propias.map(t => <option key={t} value={t}>{t}</option>);
    return Object.entries(ESTRATEGIAS_POR_DIFICULTAD).map(([d, lista]) => (
      <optgroup key={d} label={d}>
        {lista.map(t => <option key={t} value={t}>{t}</option>)}
      </optgroup>
    ));
  };

  const parejas = (campo, etiquetas, conSugerencias = false) => {
    const filas = lista(campo, [{ dificultad: "", estrategia: "" }]);
    return (
      <>
        <table className="tabla-manual">
          <thead><tr><th>{etiquetas[0]}</th><th>{etiquetas[1]}</th><th /></tr></thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={i}>
                <td>
                  {conSugerencias && (
                    <select
                      value={DIFICULTADES_FRECUENTES.includes(f.dificultad) ? f.dificultad : ""}
                      onChange={e => {
                        if (e.target.value === "__quitar") cambiarEnLista(campo, filas, i, "dificultad", "");
                        else if (e.target.value) cambiarEnLista(campo, filas, i, "dificultad", e.target.value);
                      }}>
                      <option value="">Elegí una dificultad frecuente…</option>
                      {DIFICULTADES_FRECUENTES.map(d => <option key={d} value={d}>{d}</option>)}
                      {f.dificultad && <option value="__quitar">↩ Quitar la elección (dejar vacío)</option>}
                    </select>
                  )}
                  <textarea rows={2} value={f.dificultad || ""}
                    placeholder={conSugerencias ? "O escribí la dificultad acá" : undefined}
                    onChange={e => cambiarEnLista(campo, filas, i, "dificultad", e.target.value)} />
                </td>
                <td>
                  {conSugerencias && (
                    <select value="" onChange={e => {
                      if (e.target.value === "__quitar") cambiarEnLista(campo, filas, i, "estrategia", "");
                      else if (e.target.value) cambiarEnLista(campo, filas, i, "estrategia", e.target.value);
                    }}>
                      <option value="">Elegí otra estrategia…</option>
                      {opcionesDeEstrategia(f.dificultad)}
                      {f.estrategia && <option value="__quitar">↩ Quitar la estrategia (dejar vacío)</option>}
                    </select>
                  )}
                  <textarea rows={2} value={f.estrategia || ""}
                    placeholder={conSugerencias ? "O escribí la estrategia acá" : undefined}
                    onChange={e => cambiarEnLista(campo, filas, i, "estrategia", e.target.value)} />
                </td>
                <td><button className="btn-quitar" onClick={() => quitar(campo, filas, i)}>quitar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button className="btn-secundario"
          onClick={() => agregar(campo, filas, { dificultad: "", estrategia: "" })}>
          + agregar fila
        </button>
      </>
    );
  };

  return (
    <div className="paso">
      <h2>Paso 4 · Lo que no sale de las notas</h2>

      {modo === "tutoria" && (
        <>
          <section className="bloque">
            <h3>Tutor/a</h3>
            <input
              className="ancho-total"
              value={manual.tutor ?? cursos[0]?.profesor ?? ""}
              onChange={e => set("tutor", e.target.value.toUpperCase())}
              placeholder="APELLIDOS Y NOMBRES"
            />
          </section>

          <section className="bloque">
            <h3>Estudiantes destacados por valores ético-morales</h3>
            <p className="ayuda">Esto no se puede calcular: lo elegís vos.</p>
            {(() => {
              const filas = lista("valores", [{ nombre: "", valor: "" }]);
              return (
                <>
                  <table className="tabla-manual">
                    <thead><tr><th>Nombre</th><th>Valor destacado</th><th /></tr></thead>
                    <tbody>
                      {filas.map((f, i) => (
                        <tr key={i}>
                          <td>
                            <input list="nomina" value={f.nombre || ""}
                              onChange={e => cambiarEnLista("valores", filas, i, "nombre", e.target.value)} />
                          </td>
                          <td>
                            <select value="" onChange={e => {
                              const v = e.target.value;
                              if (v === "__quitar") cambiarEnLista("valores", filas, i, "valor", "");
                              else if (v) {
                                // se pueden sumar varios: RESPONSABILIDAD / LIDERAZGO
                                const actuales = (f.valor || "").split("/").map(x => x.trim()).filter(Boolean);
                                if (!actuales.includes(v)) actuales.push(v);
                                cambiarEnLista("valores", filas, i, "valor", actuales.join(" / "));
                              }
                            }}>
                              <option value="">Elegí un valor…</option>
                              {VALORES_FRECUENTES.map(v => <option key={v} value={v}>{v}</option>)}
                              {f.valor && <option value="__quitar">↩ Quitar la elección (dejar vacío)</option>}
                            </select>
                            <input value={f.valor || ""} placeholder="O escribí el valor acá"
                              onChange={e => cambiarEnLista("valores", filas, i, "valor", e.target.value)} />
                          </td>
                          <td><button className="btn-quitar" onClick={() => quitar("valores", filas, i)}>quitar</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <datalist id="nomina">
                    {(cursos[0]?.estudiantes || []).map(e => <option key={e.nro} value={e.nombre} />)}
                  </datalist>
                  <button className="btn-secundario"
                    onClick={() => agregar("valores", filas, { nombre: "", valor: "" })}>
                    + agregar estudiante
                  </button>
                </>
              );
            })()}
          </section>

          <section className="bloque">
            <h3>Dificultades del curso y estrategias</h3>
            {parejas("estrategiasTutoria", ["Dificultad del curso", "Estrategia innovadora"], true)}
          </section>
        </>
      )}

      {modo === "area" && (
        <>
          <section className="bloque">
            <h3>Profesor/a</h3>
            <input
              className="ancho-total"
              value={manual.profesor ?? cursos[0]?.profesor ?? ""}
              onChange={e => set("profesor", e.target.value.toUpperCase())}
              placeholder="APELLIDOS Y NOMBRES"
            />
          </section>

          <section className="bloque">
            <h3>Dificultad presentada por cada estudiante</h3>
            <p className="ayuda">
              La nómina es la de quienes reprobaron el área en el {trimestre}º trimestre. Elegí una
              dificultad frecuente para completar rápido, o escribí la tuya en el recuadro de abajo.
            </p>
            <table className="tabla-manual">
              <thead><tr><th>Curso</th><th>Estudiante</th><th>Nota</th><th>Dificultad presentada</th></tr></thead>
              <tbody>
                {[...cursos].sort((a, b) => compararCursos(a.curso, b.curso)).flatMap(curso =>
                  (curso.estudiantes || [])
                    .map(est => ({ curso, est, nota: notaDe(est.notas[curso.areas[0]], trimestre) }))
                    .filter(x => x.nota !== null && x.nota < NOTA_MINIMA)
                    .map(({ curso: c, est, nota }) => {
                      const clave = `${c.curso}|${est.nombre}`;
                      const detalles = manual.detalles || {};
                      return (
                        <tr key={clave}>
                          <td>{c.curso}</td>
                          <td>{est.nombre}</td>
                          <td>{nota}</td>
                          <td>
                            <select
                              className="ancho-total"
                              value={DIFICULTADES_FRECUENTES.includes(detalles[clave]) ? detalles[clave] : ""}
                              onChange={e => {
                                if (e.target.value === "__quitar") cambiarDetalle(clave, "");
                                else if (e.target.value) cambiarDetalle(clave, e.target.value);
                              }}
                            >
                              <option value="">Elegí una dificultad frecuente…</option>
                              {DIFICULTADES_FRECUENTES.map(d => <option key={d} value={d}>{d}</option>)}
                              {detalles[clave] && <option value="__quitar">↩ Quitar la elección (dejar vacío)</option>}
                            </select>
                            <textarea rows={2} value={detalles[clave] || ""}
                              placeholder="O escribí la dificultad acá"
                              onChange={e => cambiarDetalle(clave, e.target.value)} />
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </section>

          <section className="bloque">
            <h3>Estrategias de superación de dificultades del área</h3>
            {parejas("estrategiasArea", ["Dificultad", "Estrategia innovadora"], true)}
          </section>
        </>
      )}

      {modo === "temas" && (
        <>
          <section className="bloque">
            <h3>Profesor/a</h3>
            <input
              className="ancho-total"
              value={manual.profesor ?? cursos[0]?.profesor ?? ""}
              onChange={e => set("profesor", e.target.value.toUpperCase())}
              placeholder="APELLIDOS Y NOMBRES"
            />
          </section>

          <section className="bloque">
            <h3>Temas programados y avanzados por grado</h3>
            <p className="ayuda">
              El porcentaje se calcula solo. Los aprobados y reprobados de cada curso salen de los PDF cargados.
            </p>
            {(() => {
              const filas = lista("grados", GRADOS_POR_DEFECTO);
              return (
                <>
                  <table className="tabla-manual">
                    <thead>
                      <tr><th>Grado</th><th>Programados</th><th>Avanzados</th><th>%</th><th /></tr>
                    </thead>
                    <tbody>
                      {filas.map((f, i) => {
                        const p = Number(f.programados) || 0;
                        const a = Number(f.avanzados) || 0;
                        return (
                          <tr key={i}>
                            <td><input value={f.grado || ""} size={8}
                              onChange={e => cambiarEnLista("grados", filas, i, "grado", e.target.value)} /></td>
                            <td><input type="number" min="0" value={f.programados ?? ""} size={4}
                              onChange={e => cambiarEnLista("grados", filas, i, "programados", e.target.value)} /></td>
                            <td><input type="number" min="0" value={f.avanzados ?? ""} size={4}
                              onChange={e => cambiarEnLista("grados", filas, i, "avanzados", e.target.value)} /></td>
                            <td>{p > 0 ? `${Math.round((a / p) * 100)}%` : "—"}</td>
                            <td><button className="btn-quitar" onClick={() => quitar("grados", filas, i)}>quitar</button></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <button className="btn-secundario"
                    onClick={() => agregar("grados", filas, { grado: "", programados: "", avanzados: "" })}>
                    + agregar grado
                  </button>
                </>
              );
            })()}
          </section>
        </>
      )}

      <div className="acciones">
        <button className="btn-back" onClick={retroceder}>← Atrás</button>
        <button className="btn-primary" onClick={avanzar}>Generar informe →</button>
      </div>
    </div>
  );
}
