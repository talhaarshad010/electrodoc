import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SIGNATURE_CANDIDATES = [
  path.resolve(__dirname, '../../assets/signature.jpeg'),
  path.resolve(process.cwd(), 'assets/signature.jpeg'),
];

function resolveSignaturePath() {
  for (const p of SIGNATURE_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function formatNumber(amount) {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;
  const formatted = abs.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-${formatted}` : formatted;
}

function formatPKR(amount) {
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const hasDecimals = Math.round(abs * 100) % 100 !== 0;
  const formatted = abs.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-Rs. ${formatted}` : `Rs. ${formatted}`;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
}

function formatMethod(method) {
  switch (method) {
    case 'cash':
      return 'Cash';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'jazzcash':
      return 'JazzCash';
    case 'easypaisa':
      return 'EasyPaisa';
    case 'cheque':
      return 'Cheque';
    default:
      return 'Cash';
  }
}

function numberToWords(num) {
  const n = Math.floor(Math.abs(Number(num || 0)));
  if (n === 0) return 'Zero';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
  ];

  function belowThousand(x) {
    let out = '';
    if (x >= 100) {
      out += `${ones[Math.floor(x / 100)]} Hundred `;
      x %= 100;
    }
    if (x >= 20) {
      out += `${tens[Math.floor(x / 10)]} `;
      x %= 10;
    }
    if (x > 0) {
      out += `${ones[x]} `;
    }
    return out.trim();
  }

  let rem = n;
  const parts = [];
  if (rem >= 10000000) {
    parts.push(`${belowThousand(Math.floor(rem / 10000000))} Crore`);
    rem %= 10000000;
  }
  if (rem >= 100000) {
    parts.push(`${belowThousand(Math.floor(rem / 100000))} Lac`);
    rem %= 100000;
  }
  if (rem >= 1000) {
    parts.push(`${belowThousand(Math.floor(rem / 1000))} Thousand`);
    rem %= 1000;
  }
  if (rem > 0) {
    parts.push(belowThousand(rem));
  }
  return parts.join(' ').trim();
}

function hasSignatureFile() {
  return Boolean(resolveSignaturePath());
}

/**
 * Streams an Excel spreadsheet-style A4 Invoice PDF (or compact thermal receipt) directly into res.
 */
export function streamBillPdf(
  res,
  { bill, shop, profile, previousBalance = 0, shopRemainingBalance = 0, format = 'A4' },
) {
  if (format === 'thermal_80mm') {
    streamThermalPdf(res, { bill, shop, profile, shopRemainingBalance });
  } else {
    streamExcelA4Pdf(res, {
      bill,
      shop,
      profile,
      previousBalance,
      shopRemainingBalance,
    });
  }
}

function streamExcelA4Pdf(
  res,
  { bill, shop, profile, previousBalance, shopRemainingBalance },
) {
  const doc = new PDFDocument({ size: 'A4', margin: 34 });
  doc.pipe(res);

  const left = 34;
  const right = doc.page.width - 34;
  const width = right - left; // ~527.28 pt

  // Excel-inspired crisp monochrome + subtle header fills
  const borderDark = '#1E293B';
  const gridLine = '#64748B';
  const headerFill = '#E2E8F0';
  const subHeaderFill = '#F1F5F9';
  const zebraFill = '#F8FAFC';
  const totalFill = '#E2E8F0';
  const textDark = '#0F172A';
  const textMuted = '#334155';
  const green = '#15803D';
  const red = '#B91C1C';

  const remainingOnBill = Math.max(0, bill.totalAmount - bill.paidAtBilling);
  const closingBalance =
    bill.status === 'active'
      ? previousBalance + bill.totalAmount - bill.paidAtBilling
      : previousBalance;
  const statusLabel =
    bill.status === 'void'
      ? 'VOID'
      : remainingOnBill === 0
      ? 'PAID'
      : 'CREDIT / DUE';

  function drawCell(x, y, w, h, text, opts = {}) {
    const {
      fill = null,
      bold = false,
      size = 9,
      align = 'left',
      color = textDark,
      padX = 6,
      padY = null,
      strokeColor = gridLine,
      lineWidth = 0.6,
    } = opts;

    if (fill) {
      doc.rect(x, y, w, h).fill(fill);
    }
    doc.rect(x, y, w, h).strokeColor(strokeColor).lineWidth(lineWidth).stroke();

    if (text !== undefined && text !== null && String(text) !== '') {
      const textY = padY !== null ? y + padY : y + Math.max(3, (h - size) / 2 - 1);
      doc
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(size)
        .fillColor(color)
        .text(String(text), x + padX, textY, {
          width: w - padX * 2,
          align,
          lineBreak: false,
          ellipsis: true,
        });
    }
  }

  let y = 34;

  // =========================================================================
  // 1. TOP EXCEL SHEET HEADER BLOCK (Merged Title + Business Info)
  // =========================================================================
  const headerH = 58;
  doc.rect(left, y, width, headerH).fill(subHeaderFill);
  doc.rect(left, y, width, headerH).strokeColor(borderDark).lineWidth(1.2).stroke();

  doc
    .font('Helvetica-Bold')
    .fontSize(17)
    .fillColor(textDark)
    .text((profile.businessName || 'ELECTRODOC').toUpperCase(), left + 8, y + 8, {
      width: width - 16,
      align: 'center',
      lineBreak: false,
    });

  const contactLine = [
    profile.ownerName ? `Prop: ${profile.ownerName}` : '',
    profile.phone ? `Cell: ${profile.phone}` : '',
  ]
    .filter(Boolean)
    .join('   |   ');

  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor(textMuted)
    .text(contactLine || 'Iron Manufacturing & Wholesale Supply', left + 8, y + 30, {
      width: width - 16,
      align: 'center',
      lineBreak: false,
    });

  if (profile.address) {
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(textMuted)
      .text(profile.address, left + 8, y + 43, {
        width: width - 16,
        align: 'center',
        lineBreak: false,
      });
  }
  y += headerH;

  // Sub-banner: INVOICE / BILL SHEET
  drawCell(left, y, width, 22, 'SALES BILL / INVOICE SHEET', {
    fill: headerFill,
    bold: true,
    size: 10.5,
    align: 'center',
    strokeColor: borderDark,
    lineWidth: 1,
  });
  y += 22;

  // =========================================================================
  // 2. EXCEL METADATA GRID (Party & Invoice Info in 4-column grid)
  // =========================================================================
  const metaRowH = 21;
  const col1 = 92;
  const col2 = 195;
  const col3 = 90;
  const col4 = width - col1 - col2 - col3;

  // Row 1: Party / Shop Name & Bill #
  drawCell(left, y, col1, metaRowH, 'Party / Shop:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1, y, col2, metaRowH, shop?.shopName || '-', { bold: true, size: 9.5 });
  drawCell(left + col1 + col2, y, col3, metaRowH, 'Bill No:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1 + col2 + col3, y, col4, metaRowH, bill.billNumber, { bold: true, size: 9.5 });
  y += metaRowH;

  // Row 2: Owner Name & Date
  drawCell(left, y, col1, metaRowH, 'Owner Name:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1, y, col2, metaRowH, shop?.ownerName || '-', { size: 9 });
  drawCell(left + col1 + col2, y, col3, metaRowH, 'Bill Date:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1 + col2 + col3, y, col4, metaRowH, formatDate(bill.billDate), { size: 9 });
  y += metaRowH;

  // Row 3: Market / City & Phone
  drawCell(left, y, col1, metaRowH, 'Market / City:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1, y, col2, metaRowH, shop?.cityArea || shop?.address || '-', { size: 9 });
  drawCell(left + col1 + col2, y, col3, metaRowH, 'Phone:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1 + col2 + col3, y, col4, metaRowH, shop?.phone || '-', { size: 9 });
  y += metaRowH;

  // Row 4: Payment Mode & Bill Status
  drawCell(left, y, col1, metaRowH, 'Payment Mode:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(
    left + col1,
    y,
    col2,
    metaRowH,
    bill.paidAtBilling > 0 ? formatMethod(bill.paymentMethod) : 'Credit / Ledger',
    { size: 9 },
  );
  drawCell(left + col1 + col2, y, col3, metaRowH, 'Status:', { fill: zebraFill, bold: true, size: 8.5 });
  drawCell(left + col1 + col2 + col3, y, col4, metaRowH, statusLabel, {
    bold: true,
    size: 8.5,
    color: bill.status === 'void' ? red : remainingOnBill === 0 ? green : '#B45309',
  });
  y += metaRowH + 10;

  // =========================================================================
  // 3. EXCEL ITEMIZED TABLE (Full Grid Borders + Blank Sheet Rows)
  // =========================================================================
  const tCols = [
    { key: 'sr', label: 'Sr.#', w: 34, align: 'center' },
    { key: 'item', label: 'Item Description', w: 229, align: 'left' },
    { key: 'unit', label: 'Unit', w: 54, align: 'center' },
    { key: 'qty', label: 'Qty', w: 50, align: 'center' },
    { key: 'rate', label: 'Rate (PKR)', w: 76, align: 'right' },
    { key: 'amt', label: 'Amount (PKR)', w: width - (34 + 229 + 54 + 50 + 76), align: 'right' },
  ];

  function drawItemTableHeader(topY) {
    let cx = left;
    const hh = 24;
    for (const c of tCols) {
      drawCell(cx, topY, c.w, hh, c.label, {
        fill: headerFill,
        bold: true,
        size: 9,
        align: c.align,
        strokeColor: borderDark,
        lineWidth: 0.9,
      });
      cx += c.w;
    }
    return topY + hh;
  }

  y = drawItemTableHeader(y);

  const itemRowH = 22;
  const minGridRows = 12; // Classic Excel sheet feel even for 1–3 item bills
  const totalRows = Math.max(bill.items.length, minGridRows);
  let totalQty = 0;

  for (let i = 0; i < totalRows; i++) {
    if (y > doc.page.height - 255) {
      doc.addPage();
      y = drawItemTableHeader(34);
    }

    const item = bill.items[i];
    const rowFill = i % 2 === 1 ? zebraFill : null;
    let cx = left;

    if (item) {
      totalQty += Number(item.quantity || 0);
      const values = [
        String(i + 1),
        item.itemName,
        item.unit || 'Piece',
        String(item.quantity),
        formatNumber(item.unitPrice),
        formatNumber(item.lineTotal),
      ];

      tCols.forEach((c, idx) => {
        drawCell(cx, y, c.w, itemRowH, values[idx], {
          fill: rowFill,
          bold: idx === 1 || idx === 5,
          size: 9,
          align: c.align,
        });
        cx += c.w;
      });
    } else {
      // Blank bordered grid row for spreadsheet consistency
      for (const c of tCols) {
        drawCell(cx, y, c.w, itemRowH, '', { fill: rowFill });
        cx += c.w;
      }
    }
    y += itemRowH;
  }

  // Table Footer Row: Total Qty & Subtotal
  const leftSpan = tCols[0].w + tCols[1].w + tCols[2].w;
  drawCell(left, y, leftSpan, 24, 'TOTAL ITEMS / SUBTOTAL', {
    fill: totalFill,
    bold: true,
    size: 9,
    align: 'right',
    strokeColor: borderDark,
    lineWidth: 0.9,
  });
  drawCell(left + leftSpan, y, tCols[3].w, 24, String(totalQty), {
    fill: totalFill,
    bold: true,
    size: 9.5,
    align: 'center',
    strokeColor: borderDark,
    lineWidth: 0.9,
  });
  drawCell(left + leftSpan + tCols[3].w, y, tCols[4].w, 24, 'PKR', {
    fill: totalFill,
    bold: true,
    size: 8.5,
    align: 'right',
    strokeColor: borderDark,
    lineWidth: 0.9,
  });
  drawCell(
    left + leftSpan + tCols[3].w + tCols[4].w,
    y,
    tCols[5].w,
    24,
    formatNumber(bill.subtotal),
    {
      fill: totalFill,
      bold: true,
      size: 10,
      align: 'right',
      strokeColor: borderDark,
      lineWidth: 0.9,
    },
  );
  y += 24;

  // =========================================================================
  // 4. EXCEL SUMMARY & ACCOUNT BALANCE GRID (2-Side Boxed Table)
  // =========================================================================
  if (y > doc.page.height - 220) {
    doc.addPage();
    y = 34;
  }

  const summaryRows = [
    { label: 'Previous Balance (Baqaya)', value: formatPKR(previousBalance), bold: false },
    { label: 'Current Bill Subtotal', value: formatPKR(bill.subtotal), bold: false },
    ...(bill.discount > 0
      ? [{ label: 'Discount', value: `-${formatPKR(bill.discount)}`, bold: false }]
      : []),
    { label: 'Net Bill Amount', value: formatPKR(bill.totalAmount), bold: true, fill: zebraFill },
    { label: 'Cash / Payment Received', value: `-${formatPKR(bill.paidAtBilling)}`, bold: false, color: green },
    {
      label: 'Closing Remaining Balance',
      value: formatPKR(closingBalance),
      bold: true,
      fill: totalFill,
      color: closingBalance > 0 ? red : green,
    },
  ];

  const sumRowH = 21;
  const totalSummaryH = summaryRows.length * sumRowH;
  const leftBoxW = 287;
  const rightLabelW = 140;
  const rightValW = width - leftBoxW - rightLabelW;

  // Left merged cell: Amount in Words + Notes
  doc
    .rect(left, y, leftBoxW, totalSummaryH)
    .strokeColor(borderDark)
    .lineWidth(0.9)
    .stroke();

  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor(textMuted)
    .text('NET BILL AMOUNT IN WORDS:', left + 8, y + 8, { width: leftBoxW - 16 });

  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(textDark)
    .text(
      `Rupees ${numberToWords(bill.totalAmount)} Only`,
      left + 8,
      y + 21,
      { width: leftBoxW - 16 },
    );

  if (bill.notes) {
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(textMuted)
      .text('REMARKS / DELIVERY NOTES:', left + 8, y + 54, {
        width: leftBoxW - 16,
      });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor(textDark)
      .text(bill.notes, left + 8, y + 66, {
        width: leftBoxW - 16,
        height: Math.max(20, totalSummaryH - 72),
      });
  } else {
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(textMuted)
      .text(
        `Live Account Balance: ${formatPKR(shopRemainingBalance)}`,
        left + 8,
        y + totalSummaryH - 18,
        { width: leftBoxW - 16, lineBreak: false },
      );
  }

  // Right stacked Excel summary rows
  let ry = y;
  for (const row of summaryRows) {
    drawCell(left + leftBoxW, ry, rightLabelW, sumRowH, row.label, {
      fill: row.fill || null,
      bold: row.bold,
      size: 8.5,
      strokeColor: borderDark,
      lineWidth: 0.7,
    });
    drawCell(
      left + leftBoxW + rightLabelW,
      ry,
      rightValW,
      sumRowH,
      row.value,
      {
        fill: row.fill || null,
        bold: true,
        size: row.bold ? 9.5 : 9,
        align: 'right',
        color: row.color || textDark,
        strokeColor: borderDark,
        lineWidth: 0.7,
      },
    );
    ry += sumRowH;
  }

  y += totalSummaryH;

  // =========================================================================
  // 5. BORDERED SIGNATURE ROW (Excel Footer Cells with Handwritten Sign)
  // =========================================================================
  const sigBoxH = 74;
  const halfW = width / 2;

  // Left signature cell: Receiver / Party
  doc.rect(left, y, halfW, sigBoxH).strokeColor(borderDark).lineWidth(0.9).stroke();
  doc
    .moveTo(left + 32, y + sigBoxH - 22)
    .lineTo(left + halfW - 32, y + sigBoxH - 22)
    .strokeColor(gridLine)
    .lineWidth(0.8)
    .stroke();
  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(textMuted)
    .text('Receiver / Shop Owner Signature', left + 8, y + sigBoxH - 16, {
      width: halfW - 16,
      align: 'center',
      lineBreak: false,
    });

  // Right signature cell: Authorized Signature + Owner Handwritten JPEG
  const rightSigX = left + halfW;
  doc
    .rect(rightSigX, y, halfW, sigBoxH)
    .strokeColor(borderDark)
    .lineWidth(0.9)
    .stroke();

  const sigPath = resolveSignaturePath();
  if (sigPath) {
    try {
      doc.image(sigPath, rightSigX + halfW / 2 - 58, y + 4, {
        fit: [116, 44],
        align: 'center',
        valign: 'bottom',
      });
    } catch (err) {
      console.warn('[billPdf] Could not embed signature:', err?.message);
    }
  }

  doc
    .moveTo(rightSigX + 32, y + sigBoxH - 22)
    .lineTo(rightSigX + halfW - 32, y + sigBoxH - 22)
    .strokeColor(borderDark)
    .lineWidth(0.8)
    .stroke();

  doc
    .font('Helvetica-Bold')
    .fontSize(8.5)
    .fillColor(textDark)
    .text(
      `Authorized Signature (${profile.businessName || 'ElectroDoc'})`,
      rightSigX + 8,
      y + sigBoxH - 16,
      {
        width: halfW - 16,
        align: 'center',
        lineBreak: false,
      },
    );

  // Subtle single-line footer inside page margin
  const footerY = Math.min(y + sigBoxH + 10, doc.page.height - 46);
  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(gridLine)
    .text(
      `ElectroDoc Digital Bill Book  •  ${bill.billNumber}  •  Generated ${formatDate(new Date().toISOString())}`,
      left,
      footerY,
      { width, align: 'center', lineBreak: false },
    );

  doc.end();
}

function streamThermalPdf(res, { bill, shop, profile, shopRemainingBalance }) {
  const width = 226.77;
  const margin = 12;
  const contentW = width - margin * 2;
  const estimatedHeight = 310 + bill.items.length * 26 + (bill.notes ? 28 : 0);

  const doc = new PDFDocument({
    size: [width, Math.max(360, estimatedHeight)],
    margin,
  });
  doc.pipe(res);

  const remainingOnBill = Math.max(0, bill.totalAmount - bill.paidAtBilling);

  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor('#000000')
    .text(profile.businessName || 'ElectroDoc', { align: 'center' });

  doc.font('Helvetica').fontSize(8);
  if (profile.phone) doc.text(profile.phone, { align: 'center' });
  if (profile.address) doc.text(profile.address, { align: 'center' });

  doc.moveDown(0.4);
  doc
    .moveTo(margin, doc.y)
    .lineTo(width - margin, doc.y)
    .dash(2, { space: 2 })
    .stroke('#000000')
    .undash();
  doc.moveDown(0.4);

  doc.font('Helvetica-Bold').fontSize(9).text(`BILL: ${bill.billNumber}`);
  doc.font('Helvetica').fontSize(8).text(`Date: ${formatDate(bill.billDate)}`);
  doc.text(`Shop: ${shop?.shopName || '-'}`);
  if (shop?.ownerName) doc.text(`Owner: ${shop.ownerName}`);

  doc.moveDown(0.4);
  doc
    .moveTo(margin, doc.y)
    .lineTo(width - margin, doc.y)
    .dash(2, { space: 2 })
    .stroke('#000000')
    .undash();
  doc.moveDown(0.4);

  bill.items.forEach(item => {
    doc.font('Helvetica-Bold').fontSize(8.5).text(item.itemName);
    const lineY = doc.y;
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(
        `${item.quantity} ${item.unit} x ${formatPKR(item.unitPrice)}`,
        margin,
        lineY,
        { width: contentW - 72 },
      );
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(formatPKR(item.lineTotal), margin + contentW - 72, lineY, {
        width: 72,
        align: 'right',
      });
    doc.moveDown(0.3);
  });

  doc
    .moveTo(margin, doc.y)
    .lineTo(width - margin, doc.y)
    .dash(2, { space: 2 })
    .stroke('#000000')
    .undash();
  doc.moveDown(0.4);

  const row = (label, val, bold = false) => {
    const ry = doc.y;
    doc
      .font(bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(bold ? 9 : 8)
      .text(label, margin, ry, { width: contentW - 80 });
    doc
      .font(bold ? 'Helvetica-Bold' : 'Helvetica')
      .fontSize(bold ? 9 : 8)
      .text(val, margin + contentW - 80, ry, { width: 80, align: 'right' });
    doc.moveDown(0.25);
  };

  row('Subtotal', formatPKR(bill.subtotal));
  if (bill.discount > 0) row('Discount', `-${formatPKR(bill.discount)}`);
  row('NET TOTAL', formatPKR(bill.totalAmount), true);
  row('Paid Now', formatPKR(bill.paidAtBilling));
  row('Bill Due', formatPKR(remainingOnBill));
  row('TOTAL BAQAYA', formatPKR(shopRemainingBalance), true);

  if (bill.notes) {
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(7.5).text(`Note: ${bill.notes}`);
  }

  doc.moveDown(0.6);
  const thermalSigPath = resolveSignaturePath();
  if (thermalSigPath) {
    try {
      const imgY = doc.y;
      doc.image(thermalSigPath, width / 2 - 48, imgY, {
        fit: [96, 38],
        align: 'center',
      });
      doc.y = imgY + 40;
    } catch {}
  }

  doc
    .moveTo(margin + 36, doc.y)
    .lineTo(width - margin - 36, doc.y)
    .stroke('#000000');
  doc
    .font('Helvetica')
    .fontSize(7.5)
    .text('Authorized Signature', margin, doc.y + 3, {
      width: contentW,
      align: 'center',
    });

  doc.end();
}
