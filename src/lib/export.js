const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

/**
 * Kirim laporan sesuai format.
 * columns: [{ header, key, width }]  rows: [{ [key]: value }]
 */
async function sendReport(res, format, { title, filename, columns, rows }) {
  if (format === 'xlsx') {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Laporan');
    ws.addRow([title]).font = { bold: true, size: 14 };
    ws.addRow([`Dicetak: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`]);
    ws.addRow([]);
    const head = ws.addRow(columns.map((c) => c.header));
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    head.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E86DE' } }; });
    rows.forEach((r) => ws.addRow(columns.map((c) => r[c.key])));
    columns.forEach((c, i) => { ws.getColumn(i + 1).width = Math.max(12, Math.round(c.width / 5)); });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    await wb.xlsx.write(res);
    return res.end();
  }

  // PDF
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
  doc.pipe(res);

  const left = 30;
  const usable = doc.page.width - 60;
  const scale = usable / columns.reduce((s, c) => s + c.width, 0);
  const widths = columns.map((c) => c.width * scale);

  const drawRow = (vals, bold) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor('#000');
    const y = doc.y;
    let x = left, h = 0;
    vals.forEach((v, i) => {
      const t = String(v ?? '');
      doc.text(t, x + 2, y, { width: widths[i] - 4 });
      h = Math.max(h, doc.heightOfString(t, { width: widths[i] - 4 }));
      x += widths[i];
    });
    doc.x = left;
    doc.y = y + h + 4;
    doc.moveTo(left, doc.y - 2).lineTo(left + usable, doc.y - 2).strokeColor('#dddddd').stroke();
  };
  const header = () => drawRow(columns.map((c) => c.header), true);

  doc.font('Helvetica-Bold').fontSize(16).text(title, left, 30);
  doc.font('Helvetica').fontSize(9).fillColor('#666')
    .text(`Dicetak: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}   |   Total baris: ${rows.length}`);
  doc.moveDown();
  header();
  rows.forEach((r) => {
    if (doc.y > doc.page.height - 60) { doc.addPage(); doc.y = 30; header(); }
    drawRow(columns.map((c) => r[c.key]), false);
  });
  doc.end();
}

module.exports = { sendReport };
