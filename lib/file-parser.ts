import "@/lib/server-only";
import JSZip from "jszip";
import { extractText, getDocumentProxy } from "unpdf";

export type FileHealth = { type: "pdf" | "docx"; pages: number; columns: number; tables: boolean; textBoxes: boolean; graphics: boolean; images: boolean; words: number; wordsPerPage: number; fonts: string[]; bytes: number };
const wordCount = (s: string) => s.trim() ? s.trim().split(/\s+/).length : 0;
function docxText(xml: string) {
  const decode = (value: string) => value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_m, n: string) => String.fromCodePoint(parseInt(n, 16)));
  return [...xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)].map(([, paragraph]) => {
    const parts = [...paragraph.matchAll(/<w:(t|tab|br|cr)(?:\s[^>]*)?>([\s\S]*?)<\/w:\1>|<w:(tab|br|cr)\s*\/>/g)];
    return parts.map((part) => part[1] === "tab" || part[3] === "tab" ? "\t" : part[1] === "br" || part[1] === "cr" || part[3] === "br" || part[3] === "cr" ? " " : decode(part[2] || "")).join("");
  }).filter((line) => line.trim()).join("\n");
}

export async function parseResume(file: File) {
  if (file.size > 4 * 1024 * 1024) throw new Error("FILE_TOO_LARGE");
  const name = file.name.toLowerCase();
  if (!name.endsWith(".pdf") && !name.endsWith(".docx")) throw new Error("UNSUPPORTED_FILE");
  const buffer = Buffer.from(await file.arrayBuffer());
  let text = "";
  let health: FileHealth;

  if (name.endsWith(".pdf")) {
    if (!buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) throw new Error("INVALID_FILE");
    let doc;
    try {
      doc = await getDocumentProxy(new Uint8Array(buffer), { isEvalSupported: false, disableFontFace: true });
    } catch {
      throw new Error("PDF_ENCRYPTED_OR_INVALID");
    }
    try {
      if (doc.numPages > 6) throw new Error("TOO_MANY_PAGES");
      const extracted = await extractText(doc, { mergePages: false });
      text = extracted.text.join("\n");
      let columns = 0;
      const fonts = new Set<string>();
      for (let pageNo = 1; pageNo <= doc.numPages; pageNo++) {
        const page = await doc.getPage(pageNo);
        const content = await page.getTextContent();
        const items = content.items.filter((x): x is typeof x & { str: string; transform: number[]; fontName: string } => "fontName" in x && "str" in x && Boolean(x.str.trim()));
        const width = page.getViewport({ scale: 1 }).width;
        const lines = new Map<number, typeof items>();
        for (const item of items) {
          const y = Math.round(item.transform[5] / 3) * 3;
          lines.set(y, [...(lines.get(y) || []), item]);
        }
        const splitLines = [...lines.values()].filter((line) => {
          const x = line.map((item) => item.transform[4]);
          return Math.min(...x) < width * 0.38 && Math.max(...x) > width * 0.38 && Math.max(...x) - Math.min(...x) > width * 0.22;
        }).length;
        const repeatedX = new Map<number,number>();
        items.forEach((item)=>{const x=Math.round(item.transform[4]/20)*20;repeatedX.set(x,(repeatedX.get(x)||0)+1);});
        const peaks=[...repeatedX].filter(([,count])=>count>=Math.max(4,items.length*0.08)).sort((a,b)=>b[1]-a[1]);
        const spacedPeaks=peaks.length>=2&&Math.abs(peaks[0][0]-peaks[1][0])>width*0.2;
        if (splitLines >= 2 || (spacedPeaks && splitLines >= 1)) columns = 2;
        else if (columns !== 2 && items.length >= 12 && lines.size >= 8) columns = 1;
        for (const item of items) {
          const style = content.styles[item.fontName];
          if (style?.fontFamily) fonts.add(style.fontFamily);
        }
      }
      const words = wordCount(text);
      if (words < 150) throw new Error("SCANNED_PDF");
      health = { type: "pdf", pages: doc.numPages, columns, tables: false, textBoxes: false, graphics: false, images: false, words, wordsPerPage: Math.round(words / doc.numPages), fonts: [...fonts], bytes: buffer.length };
    } finally {
      await doc.destroy();
    }
  } else {
    if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) throw new Error("INVALID_FILE");
    let zip: JSZip;
    try {
      // Avoid JSZip's eager CRC pass: it decompresses every archive member before
      // we can enforce limits on total expanded content.
      zip = await JSZip.loadAsync(buffer, { checkCRC32: false });
    } catch {
      throw new Error("INVALID_FILE");
    }
    const document = zip.file("word/document.xml");
    if (!document) throw new Error("INVALID_FILE");
    const members=Object.values(zip.files) as Array<JSZip.JSZipObject & {_data?:{uncompressedSize?:number}}>;
    if(members.length>256)throw new Error("DOCX_TOO_COMPLEX");
    const expandedBytes=members.reduce((total,member)=>total+(member._data?.uncompressedSize||0),0);
    const documentBytes=(document as JSZip.JSZipObject & {_data?:{uncompressedSize?:number}})._data?.uncompressedSize||0;
    if(expandedBytes>12*1024*1024||documentBytes>8*1024*1024)throw new Error("DOCX_TOO_COMPLEX");
    const xml = await document.async("string");
    const entries = Object.keys(zip.files).join(" ");
    if (/vbaProject|vbaData|\.docm/i.test(entries)) throw new Error("UNSUPPORTED_FILE");
    text = docxText(xml);
    const columnCounts = [...xml.matchAll(/<w:cols[^>]*w:num="(\d+)"/g)].map((x) => Number(x[1]));
    const pages = Math.max(1, Math.ceil(wordCount(text) / 500));
    health = { type: "docx", pages, columns: columnCounts.some((x) => x > 1) ? 2 : 1, tables: /<w:tbl[ >]/.test(xml), textBoxes: /<w:txbxContent/.test(xml), graphics: /<w:drawing|<w:pict/.test(xml), images: /<w:drawing|<w:pict/.test(xml), words: wordCount(text), wordsPerPage: Math.round(wordCount(text) / pages), fonts: [], bytes: buffer.length };
  }

  if (wordCount(text) < 100) throw new Error("NOT_A_RESUME");
  return { text: text.slice(0, 12000), health };
}
