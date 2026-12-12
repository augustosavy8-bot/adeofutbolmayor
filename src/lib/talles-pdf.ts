import type { GrupoConPersonas } from '@/lib/types';
import { contarTalles } from '@/lib/talles';

export const TITULO = 'ADEO';
export const SUBTITULO = 'Fútbol Mayor';
export const BAJADA = 'Talles por persona';

type Persona = GrupoConPersonas['personas'][number];

function escapar(texto: string) {
  return texto.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
}

function fechaLarga(d = new Date()) {
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/**
 * Qué columnas de talle tiene sentido mostrar para un grupo.
 *
 * Los grupos numéricos sólo llevan camiseta; los de letra llevan pantalón y
 * chomba. Mostrar las tres en todos dejaría media tabla vacía.
 */
function columnasDe(grupo: GrupoConPersonas) {
  return grupo.tipo === 'talle_numerico' ? ['Camiseta'] : ['Pantalón', 'Chomba'];
}

function tallesDe(grupo: GrupoConPersonas, persona: Persona) {
  return grupo.tipo === 'talle_numerico'
    ? [persona.talle]
    : [persona.talle_pantalon, persona.talle_chomba];
}

function seccion(grupo: GrupoConPersonas) {
  const columnas = columnasDe(grupo);
  const faltan = grupo.personas.filter((p) => tallesDe(grupo, p).some((t) => !t)).length;

  // Dos por renglón: el nombre y el talle ocupan poco y así entra el doble de
  // gente por hoja. Antes cada grupo se llevaba una página con dos tercios en
  // blanco.
  const filas = grupo.personas
    .map((p, i) => {
      const valores = tallesDe(grupo, p)
        .map((t) =>
          t
            ? `<b class="t">${escapar(t)}</b>`
            : '<i class="t falta">falta</i>'
        )
        .join('');
      return `<li><span class="n">${i + 1}</span><span class="nom">${escapar(
        p.nombre
      )}</span>${valores}</li>`;
    })
    .join('');

  const resumen = columnas
    .map((nombre, idx) => {
      const conteo = contarTalles(grupo.personas.map((p) => tallesDe(grupo, p)[idx]));
      if (!conteo.length) return '';
      const items = conteo
        .map((t) => `<span class="p"><em>${escapar(t.talle)}</em>${t.cantidad}</span>`)
        .join('');
      return `<div class="res"><span class="rot">${nombre}</span>${items}</div>`;
    })
    .join('');

  const doble = columnas.length === 2 ? ' doble' : '';

  return `<section class="grupo${doble}">
  <h2><span class="nom-grupo">${escapar(grupo.nombre)}</span><span class="cant">${
    grupo.personas.length
  }</span><span class="que">${columnas.join(' · ')}</span>${
    faltan ? `<span class="falt">${faltan} sin talle</span>` : ''
  }</h2>
  <ol class="lista">${filas}</ol>
  ${resumen}
</section>`;
}

/**
 * El documento de talles, en HTML pensado para papel A4.
 *
 * Va como HTML y no como PDF armado a mano porque el navegador ya sabe
 * paginar, cortar entre hojas sin partir un renglón y componer la tipografía:
 * rehacer eso acá sería mucho código para mantener.
 *
 * `origen` es la dirección de la app, para traer las tipografías del club. El
 * documento se abre en una ventana nueva y en blanco, que no hereda el CSS de
 * la página: sin esto el PDF salía en Arial.
 */
export function htmlTalles(
  grupos: GrupoConPersonas[],
  { origen = '', hoy = new Date() }: { origen?: string; hoy?: Date } = {}
) {
  const conGente = grupos.filter((g) => g.personas.length > 0);
  const total = conGente.reduce((a, g) => a + g.personas.length, 0);
  const sinTalle = conGente.reduce(
    (a, g) => a + g.personas.filter((p) => tallesDe(g, p).some((t) => !t)).length,
    0
  );

  const fuente = (archivo: string, peso: number) => `@font-face {
    font-family: 'Archivo Narrow';
    font-weight: ${peso};
    font-display: block;
    src: url('${origen}/fonts/${archivo}') format('truetype');
  }`;

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Talles por persona — ADEO</title><style>
  ${fuente('archivo-narrow-400.ttf', 400)}
  ${fuente('archivo-narrow-700.ttf', 700)}

  @page { size: A4; margin: 13mm 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Archivo Narrow', 'Arial Narrow', Arial, sans-serif;
    font-size: 10pt;
    color: #000;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* ---------------------------------------------------------- encabezado */
  header { display: flex; align-items: flex-end; gap: 10px; border-bottom: 2.5pt solid #000; padding-bottom: 5px; }
  .marca { font-size: 26pt; font-weight: 700; letter-spacing: .06em; line-height: .95; }
  .marca small { display: block; font-size: 8.5pt; letter-spacing: .3em; font-weight: 400; }
  .meta { margin-left: auto; text-align: right; font-size: 8.5pt; line-height: 1.5; }
  .meta b { font-size: 11pt; }

  /* -------------------------------------------------------------- grupos */
  .grupo { margin-top: 11px; }
  /* El titulo no se queda solo al pie de una hoja. */
  h2 { break-after: avoid; page-break-after: avoid; }
  h2 {
    margin: 0; display: flex; align-items: center; gap: 7px;
    background: #000; color: #fff; padding: 3.5px 8px;
    font-size: 12pt; letter-spacing: .05em; text-transform: uppercase;
  }
  .cant { font-size: 8.5pt; font-weight: 400; opacity: .75; }
  .que { font-size: 7.5pt; font-weight: 400; letter-spacing: .14em; opacity: .65; margin-left: 2px; }
  .falt { margin-left: auto; font-size: 8pt; font-weight: 400; border: .75pt solid #fff; padding: 0 5px; }

  .lista li { display: flex; align-items: baseline; gap: 7px; }

  /* Dos por renglon: entra el doble de gente por hoja. */
  .lista { margin: 0; padding: 0; list-style: none; column-count: 2; column-gap: 14px; }
  .lista li {
    padding: 2.6px 8px;
    border-bottom: .5pt solid #ccc;
    break-inside: avoid; page-break-inside: avoid;
  }
  .lista li:nth-child(odd) { background: #f2f2f2; }
  .n { width: 16px; flex: none; font-size: 7.5pt; color: #777; text-align: right; }
  .nom { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .t { width: 52px; flex: none; text-align: right; font-weight: 700; }
  .grupo.doble .t { width: 38px; }
  .falta { font-weight: 400; font-style: italic; color: #999; font-size: 8.5pt; }

  /* ------------------------------------------------------------- resumen */
  .res { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-top: 5px; padding: 0 8px; break-inside: avoid; }
  .rot { font-size: 7.5pt; letter-spacing: .1em; text-transform: uppercase; color: #555; margin-right: 2px; }
  .p { border: .75pt solid #000; padding: 0 5px; font-size: 9pt; font-weight: 700; }
  .p em { font-style: normal; font-weight: 400; margin-right: 4px; }
  .vacio { color: #666; font-style: italic; margin-top: 14px; }
</style></head><body>
<header>
  <div class="marca">${escapar(TITULO)}<small>${escapar(SUBTITULO)}</small></div>
  <div class="meta"><b>${escapar(BAJADA)}</b><br>${total} ${
    total === 1 ? 'persona' : 'personas'
  }${sinTalle ? ` · ${sinTalle} sin talle` : ''}<br>${escapar(fechaLarga(hoy))}</div>
</header>
${conGente.map(seccion).join('') || '<p class="vacio">No hay nadie cargado todavía.</p>'}
</body></html>`;
}
