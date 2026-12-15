// Builds the readiness report as a Word (.docx) file in the browser.
import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, LevelFormat, Packer, PageNumber,
  PageOrientation, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import {
  COLUMNS, RECS, REC_TEXT, REC_TONE, TONE_BG, TONE_FG, TONE_LABEL, WEIGHTS, reasons,
  type ReadinessRow, type Tone,
} from '@/lib/readiness';

const GREEN = '0E3B32';
const hex = (c: string) => c.replace('#', '');
const border = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
const borders = { top: border, bottom: border, left: border, right: border };

// Landscape A4 with 0.5" margins → 16838 - 2×720 = 15398 DXA usable
const PAGE_W = 15398;

function txt(s: string, o: { bold?: boolean; size?: number; color?: string } = {}) {
  return new TextRun({ text: s, bold: o.bold, size: o.size ?? 20, color: o.color, font: 'Calibri' });
}
function para(s: string, o: { bold?: boolean; size?: number; color?: string; after?: number } = {}) {
  return new Paragraph({ spacing: { after: o.after ?? 80 }, children: [txt(s, o)] });
}
function bullet(children: TextRun[]) {
  return new Paragraph({ numbering: { reference: 'bul', level: 0 }, spacing: { after: 40 }, children });
}
function c(text: string, width: number, o: { tone?: Tone; head?: boolean; size?: number; align?: 'left' | 'center' } = {}) {
  const fill = o.head ? GREEN : o.tone ? hex(TONE_BG[o.tone]) : 'FFFFFF';
  const color = o.head ? 'FFFFFF' : o.tone ? hex(TONE_FG[o.tone]) : '000000';
  return new TableCell({
    borders, width: { size: width, type: WidthType.DXA },
    shading: { fill, type: ShadingType.CLEAR, color: 'auto' },
    margins: { top: 40, bottom: 40, left: 60, right: 60 },
    children: [new Paragraph({
      alignment: o.align === 'left' ? AlignmentType.LEFT : AlignmentType.CENTER,
      children: [txt(text, { bold: o.head, size: o.size ?? 14, color })],
    })],
  });
}
function table(widths: number[], rows: TableRow[]) {
  return new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows });
}

export async function buildReadinessDocx(rows: ReadinessRow[], meta: { asOf: string; mockTitle: string }): Promise<Blob> {
  const byRec = (rec: string) => rows.filter((r) => r.recommendation === rec);

  // ---- 1. facts table
  const wNum = 300, wName = 1900, wRec = 1350;
  const wCol = Math.floor((PAGE_W - wNum - wName - wRec) / COLUMNS.length);
  const factWidths = [wNum, wName, ...COLUMNS.map(() => wCol), wRec];
  const facts = table(factWidths, [
    new TableRow({
      tableHeader: true,
      children: [c('#', wNum, { head: true }), c('Participant', wName, { head: true, align: 'left' }),
        ...COLUMNS.map((col) => c(col.head, wCol, { head: true })), c('Recommendation', wRec, { head: true })],
    }),
    ...rows.map((r, i) => new TableRow({
      cantSplit: true,
      children: [
        c(String(i + 1), wNum),
        new TableCell({
          borders, width: { size: wName, type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 60, right: 60 },
          children: [new Paragraph({ children: [txt(r.full_name, { size: 14, bold: true })] }),
                     new Paragraph({ children: [txt(r.company ?? '', { size: 12, color: '666666' })] })],
        }),
        ...COLUMNS.map((col) => c(col.text(r), wCol, { tone: col.tone(r) })),
        c(r.recommendation, wRec, { tone: REC_TONE[r.recommendation] }),
      ],
    })),
  ]);

  // ---- legend
  const legendW = [1400, PAGE_W - 1400];
  const legend = table(legendW, [
    ...(['good', 'warn', 'bad', 'none'] as Tone[]).map((t) => new TableRow({
      children: [c(TONE_LABEL[t], legendW[0], { tone: t, size: 16 }),
        c(t === 'good' ? 'Meets the target' : t === 'warn' ? 'Below target' : t === 'bad' ? 'Unusual or poor result: see concerns' : 'Not applicable or no data',
          legendW[1], { size: 16, align: 'left' })],
    })),
  ]);
  const ruleW = [2600, PAGE_W - 2600];
  const rules = table(ruleW, [
    new TableRow({ tableHeader: true, children: [c('Column', ruleW[0], { head: true, align: 'left', size: 16 }), c('What it measures and the colour rule', ruleW[1], { head: true, align: 'left', size: 16 })] }),
    ...COLUMNS.map((col) => new TableRow({ children: [c(col.head, ruleW[0], { size: 16, align: 'left' }), c(col.hint, ruleW[1], { size: 16, align: 'left' })] })),
  ]);

  // ---- 2. concerns
  const cW = [2600, 1600, PAGE_W - 4200];
  const concerns = table(cW, [
    new TableRow({ tableHeader: true, children: [c('Participant', cW[0], { head: true, align: 'left', size: 16 }),
      c('Recommendation', cW[1], { head: true, size: 16 }), c('Concerns', cW[2], { head: true, align: 'left', size: 16 })] }),
    ...rows.filter((r) => reasons(r).concerns.length).map((r) => new TableRow({
      cantSplit: true,
      children: [c(r.full_name, cW[0], { size: 16, align: 'left' }),
        c(r.recommendation, cW[1], { size: 16, tone: REC_TONE[r.recommendation] }),
        new TableCell({ borders, width: { size: cW[2], type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 60, right: 60 },
          children: reasons(r).concerns.map((x, k) => new Paragraph({ children: [txt(`${k < (r.flags?.length ?? 0) ? '⚠ ' : '• '}${x}`, {
            size: 16, color: k < (r.flags?.length ?? 0) ? '8B1A1A' : '000000', bold: k < (r.flags?.length ?? 0) })] })) })],
    })),
  ]);

  // ---- 3. recommendation
  const recs = RECS.flatMap((rec) => [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      shading: { fill: hex(TONE_BG[REC_TONE[rec]]), type: ShadingType.CLEAR, color: 'auto' },
      children: [txt(`${rec} (${byRec(rec).length})`, { bold: true, size: 24, color: hex(TONE_FG[REC_TONE[rec]]) })],
    }),
    para(REC_TEXT[rec], { size: 18, color: '444444' }),
    ...(byRec(rec).length ? byRec(rec) : []).map((r) => {
      const { concerns: cc, strengths } = reasons(r);
      const why = rec === 'Pay for the exam' ? strengths.slice(0, 3) : cc.slice(0, 3);
      return bullet([txt(r.full_name, { bold: true, size: 18 }), txt(` (index ${r.idx})${why.length ? ` — ${why.join('; ')}` : ''}`, { size: 18 })]);
    }),
    ...(byRec(rec).length ? [] : [para('None.', { size: 18 })]),
  ]);

  // ---- 4. method
  const mW = [4200, 1000, PAGE_W - 5200];
  const method = table(mW, [
    new TableRow({ tableHeader: true, children: [c('Component', mW[0], { head: true, align: 'left', size: 16 }), c('Points', mW[1], { head: true, size: 16 }), c('Rule', mW[2], { head: true, align: 'left', size: 16 })] }),
    ...WEIGHTS.map((w) => new TableRow({ children: [c(w.label, mW[0], { size: 16, align: 'left' }), c(String(w.max), mW[1], { size: 16 }), c(w.rule, mW[2], { size: 16, align: 'left' })] })),
  ]);

  const doc = new Document({
    styles: {
      default: { document: { run: { font: 'Calibri', size: 20 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 30, bold: true, color: GREEN, font: 'Calibri' }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
          run: { size: 24, bold: true, color: GREEN, font: 'Calibri' }, paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 1 } },
      ],
    },
    numbering: { config: [{ reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
        margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT,
        children: [txt('CFPS Preparation Program · Readiness report · page ', { size: 16, color: '666666' }),
                   new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '666666' })] })] }) },
      children: [
        new Paragraph({ children: [txt('CFPS Preparation Program', { bold: true, size: 36, color: GREEN })] }),
        para(`Exam sponsorship readiness report · data as of ${meta.asOf}`, { size: 24 }),
        para(`Prepared by Amr Abousamra, CFPS — Course Instructor · ${rows.length} participants`, { size: 18, color: '444444', after: 160 }),
        table([PAGE_W / 3, PAGE_W / 3, PAGE_W / 3].map(Math.floor), [new TableRow({
          children: RECS.map((rec) => c(`${byRec(rec).length}  ${rec}`, Math.floor(PAGE_W / 3), { tone: REC_TONE[rec], size: 24 })),
        })]),
        para('', { after: 60 }),
        para(`This recommendation is based on each participant's full study record on the platform: how much of the question bank they practised, how accurately they answered on first attempts, how regularly they studied, live classes and FPH table practice. Practice is counted up to the moment each participant started the ${meta.mockTitle}. The mock exam is the least important measure: every participant had already seen most of the question bank and its answers, so a high mock score alone is not evidence of readiness.`, { size: 18 }),

        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [txt('1. Facts by participant', { bold: true, size: 30, color: GREEN })] }),
        legend, para('', { after: 60 }), facts,

        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [txt('Column rules', { bold: true, size: 24, color: GREEN })] }),
        rules,

        new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [txt('2. Concerns by participant', { bold: true, size: 30, color: GREEN })] }),
        para('⚠ = unusual pattern in the mock exam or answer-key use (in red). • = red fact from the table.', { size: 18, color: '444444' }),
        concerns,

        new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [txt('3. Recommendation', { bold: true, size: 30, color: GREEN })] }),
        ...recs,

        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [txt('4. How the readiness index works', { bold: true, size: 30, color: GREEN })] }),
        method,
        para('', { after: 60 }),
        para('Pay for the exam: index ≥ 75, first-try accuracy ≥ 75%, at least 80% of the bank practised. Supervised retest first: index ≥ 60 and first-try accuracy ≥ 65%. Not ready yet: everyone else. The 75% benchmark is the programme standard, not an NFPA pass mark.', { size: 18 }),
      ],
    }],
  });

  return Packer.toBlob(doc);
}
