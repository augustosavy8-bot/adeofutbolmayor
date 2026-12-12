'use client';

import { useEffect, useState } from 'react';
import type { GrupoConPersonas } from '@/lib/types';
import {
  armarFilasPlanilla,
  armarTsv,
  copiarAlPortapapeles,
  descargarCsv,
  nombreArchivoCsv,
} from '@/lib/exportar';
import { htmlTalles } from '@/lib/talles-pdf';

/**
 * Saca la lista completa —una fila por persona— para llevarla afuera.
 *
 * Son tres salidas y no una porque sirven para cosas distintas: copiar pega
 * las columnas directo en Google Sheets, el CSV queda como archivo para
 * guardar o abrir en Excel, y el PDF es el papel que se manda al proveedor o
 * se imprime para tener en la mano.
 */
export function ExportarPlanilla({ grupos }: { grupos: GrupoConPersonas[] }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const filas = armarFilasPlanilla(grupos).length;

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3000);
    return () => clearTimeout(t);
  }, [aviso]);

  async function copiar() {
    const ok = await copiarAlPortapapeles(armarTsv(grupos));
    setAviso(
      ok
        ? `${filas} filas copiadas. Pegalas en Sheets con Ctrl+V.`
        : 'No se pudo copiar. Probá con "Bajar CSV".'
    );
  }

  function bajar() {
    descargarCsv(grupos, nombreArchivoCsv());
    setAviso(`${filas} filas en el archivo.`);
  }

  /**
   * Abre el documento de talles listo para imprimir. El PDF lo hace el
   * navegador desde ahí, eligiendo "Guardar como PDF" en el destino: es el
   * mismo motor que compone la página, así que sale igual a lo que se ve.
   */
  function abrirPdf() {
    const ventana = window.open('', '_blank');
    if (!ventana) {
      setAviso('El navegador bloqueó la ventana. Permití las ventanas emergentes.');
      return;
    }
    ventana.document.write(htmlTalles(grupos, { origen: window.location.origin }));
    ventana.document.close();

    // Hay que esperar a las tipografías: si se imprime antes, el PDF sale en
    // la fuente de reemplazo y con otro ancho de línea.
    const imprimir = () => ventana.print();
    ventana.document.fonts?.ready.then(imprimir) ?? setTimeout(imprimir, 600);
    setAviso('Elegí "Guardar como PDF" en Destino.');
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void copiar()}
        disabled={filas === 0}
        className="btn-ghost text-xs disabled:opacity-40 sm:text-sm"
      >
        Copiar para Sheets
      </button>
      <button
        type="button"
        onClick={bajar}
        disabled={filas === 0}
        className="btn-ghost text-xs disabled:opacity-40 sm:text-sm"
      >
        Bajar CSV
      </button>
      <button
        type="button"
        onClick={abrirPdf}
        disabled={filas === 0}
        className="btn-ghost text-xs disabled:opacity-40 sm:text-sm"
      >
        PDF de talles
      </button>
      {aviso && (
        <span className="text-xs text-zinc-400" role="status">
          {aviso}
        </span>
      )}
    </div>
  );
}
