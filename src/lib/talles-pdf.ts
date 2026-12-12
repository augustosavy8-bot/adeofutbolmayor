import type { GrupoConPersonas } from '@/lib/types';
import { contarTalles } from '@/lib/talles';

export const TITULO = 'ADEO · Fútbol Mayor';
export const SUBTITULO = 'Talles por persona';

function escapar(texto: string) {
  return texto.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}

function fechaLarga(d = new Date()) {
  return d.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Qué columnas de talle tiene sentido mostrar para un grupo.
 *
 * Los grupos numéricos sólo llevan camiseta; los de letra llevan pantalón y
 * chomba. Mostrar las tres en todos dejaría media tabla vacía.
 */
function columnasDe(grupo: GrupoConPersonas) {
  return grupo.tipo === 'talle_numerico'
    ? ['Camiseta']
    : ['Pantalón', 'Chomba'];
}

function tallesDe(grupo: GrupoConPersonas, persona: GrupoConPersonas['personas'][number]) {
  return grupo.tipo === 'talle_numerico'
    ? [persona.talle]
    : [persona.talle_pantalon, persona.talle_chomba];
}

/**
 * El documento de talles, en HTML pensado para papel A4.
 *
 * Va como HTML y no como PDF armado a mano porque el navegador ya sabe
 * paginar, cortar las tablas entre hojas sin partir una fila y componer la
 * tipografía: rehacer eso acá sería mucho código para mantener.
 */
export function htmlTalles(grupos: GrupoConPersonas[], hoy = new Date()) {
  const conGente = grupos.filter((g) => g.personas.length > 0);

  const secciones = conGente
    .map((grupo) => {
      const columnas = columnasDe(grupo);
      const faltan = grupo.personas.filter((p) =>
        tallesDe(grupo, p).some((t) => !t)
      ).length;

      const filas = grupo.personas
        .map((p, i) => {
          const celdas = tallesDe(grupo, p)
            .map((t) =>
              t
                ? `<td class="talle">${escapar(t)}</td>`
                : '<td class="talle falta">falta</td>'
            )
            .join('');
          return `<tr><td class="n">${i + 1}</td><td>${escapar(p.nombre)}</td>${celdas}</tr>`;
        })
        .join('');

      // Resumen por talle: es lo que se le pasa al proveedor.
      const resumen = columnas
        .map((nombre, idx) => {
          const conteo = contarTalles(
            grupo.personas.map((p) => tallesDe(grupo, p)[idx])
          );
          if (!conteo.length) return '';
          const items = conteo
            .map((t) => `<span class="pastilla">${escapar(t.talle)} <b>${t.cantidad}</b></span>`)
            .join('');
          return `<div class="resumen"><span class="etiqueta">${nombre}</span>${items}</div>`;
        })
        .join('');

      return `<section>
  <h2>${escapar(grupo.nombre)} <span class="cuenta">${grupo.personas.length}</span>${
    faltan ? `<span class="pendiente">${faltan} sin talle</span>` : ''
  }</h2>
  <table>
    <thead><tr><th class="n">#</th><th>Nombre</th>${columnas
      .map((c) => `<th class="talle">${c}</th>`)
      .join('')}</tr></thead>
    <tbody>${filas}</tbody>
  </table>
  ${resumen}
</section>`;
    })
    .join('');

  const total = conGente.reduce((a, g) => a + g.personas.length, 0);

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapar(
    SUBTITULO
  )} — ADEO</title><style>
  @page { size: A4; margin: 14mm 12mm 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Archivo Narrow", "Arial Narrow", Arial, sans-serif;
    color: #000;
    background: #fff;
    font-size: 10.5pt;
  }
  header { border-bottom: 2px solid #000; padding-bottom: 6px; margin-bottom: 14px; }
  h1 { margin: 0; font-size: 17pt; letter-spacing: .02em; }
  .bajada { display: flex; justify-content: space-between; margin-top: 3px; font-size: 9pt; color: #444; }
  /* Que un grupo no se corte justo despues del titulo al cambiar de hoja. */
  section { margin-bottom: 16px; break-inside: avoid-page; }
  h2 {
    margin: 0 0 6px; font-size: 12pt; display: flex; align-items: center; gap: 8px;
    border-bottom: 1px solid #000; padding-bottom: 3px;
  }
  .cuenta { font-size: 9pt; font-weight: 400; color: #444; }
  .pendiente { margin-left: auto; font-size: 8.5pt; font-weight: 400; border: 1px solid #000; padding: 1px 6px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 3px 6px; border-bottom: 1px solid #ddd; }
  thead th { border-bottom: 1px solid #000; font-size: 8.5pt; text-transform: uppercase; letter-spacing: .06em; }
  /* Si un grupo ocupa mas de una hoja, el encabezado se repite arriba. */
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  .n { width: 22px; color: #888; font-size: 8.5pt; }
  .talle { width: 70px; font-weight: 700; }
  td.falta { font-weight: 400; color: #888; font-style: italic; }
  .resumen { margin-top: 6px; font-size: 9pt; display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .etiqueta { text-transform: uppercase; letter-spacing: .06em; font-size: 8pt; color: #444; margin-right: 2px; }
  .pastilla { border: 1px solid #000; padding: 1px 6px; }
  .vacio { color: #666; font-style: italic; }
</style></head><body>
<header>
  <h1>${escapar(TITULO)}</h1>
  <div class="bajada"><span>${escapar(SUBTITULO)} · ${total} ${
    total === 1 ? 'persona' : 'personas'
  }</span><span>${escapar(fechaLarga(hoy))}</span></div>
</header>
${secciones || '<p class="vacio">No hay nadie cargado todavía.</p>'}
</body></html>`;
}
