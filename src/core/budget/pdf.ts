/**
 * Découpe un PDF en lignes de texte positionnées, avec pdf.js, sur cet ordinateur.
 * Le relevé n'est jamais envoyé en ligne.
 */
import type { LignePdf } from './releves';

interface ItemTexte {
  str: string;
  transform: number[];
  width: number;
}
interface PdfJs {
  getDocument(src: { data: Uint8Array; isEvalSupported?: boolean }): {
    promise: Promise<{ numPages: number; getPage(n: number): Promise<{ getTextContent(): Promise<{ items: unknown[] }> }> }>;
  };
}

let charge: Promise<PdfJs> | null = null;
async function pdfjsNavigateur(): Promise<PdfJs> {
  charge ??= (async () => {
    const lib = await import('pdfjs-dist');
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib as unknown as PdfJs;
  })();
  return charge;
}

/** Lignes de chaque page, de haut en bas ; les morceaux d'une ligne sont triés de gauche à droite. */
export async function lignesDuPdf(data: ArrayBuffer, lib?: PdfJs): Promise<LignePdf[][]> {
  const pdfjs = lib ?? (await pdfjsNavigateur());
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false }).promise;
  const pages: LignePdf[][] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const { items } = await page.getTextContent();
    const lignes: LignePdf[] = [];
    for (const it of items as ItemTexte[]) {
      if (!it.str?.trim()) continue;
      const y = it.transform[5];
      let l = lignes.find((x) => Math.abs(x.y - y) <= 2);
      if (!l) {
        l = { y, m: [] };
        lignes.push(l);
      }
      l.m.push({ x: it.transform[4], w: it.width, s: it.str.trim() });
    }
    for (const l of lignes) l.m.sort((a, b) => a.x - b.x);
    pages.push(lignes.sort((a, b) => b.y - a.y));
  }
  return pages;
}
