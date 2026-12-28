/**
 * Opens a clean, self-contained printable legal document in a dedicated tab
 * (using a Blob URL) so Chrome Print Preview renders reliably without SPA
 * layout interference or hidden-iframe zero-size bugs.
 */
export function printLegalDocument({
  brand,
  title,
  subtitle,
  meta = [],
  overviewCards = [],
  contacts = [],
  sections = [],
}) {
  const escapeHtml = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const metaHtml = meta
    .map(
      (m) => `
      <div class="meta-item">
        <div class="meta-label">${escapeHtml(m.label)}</div>
        <div class="meta-val">${escapeHtml(m.value)}</div>
      </div>`
    )
    .join('');

  const overviewHtml = overviewCards
    .map(
      (card, idx) => `
      <div class="ov-card">
        <div class="ov-head">
          <span class="ov-num">0${idx + 1}</span>
          <h3>${escapeHtml(card.title)}</h3>
        </div>
        <ul>
          ${card.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
        </ul>
      </div>`
    )
    .join('');

  const contactHtml = contacts
    .map(
      (c) => `
      <div class="ct-item">
        <div class="ct-label">${escapeHtml(c.label)}</div>
        <div class="ct-val">${escapeHtml(c.value)}</div>
      </div>`
    )
    .join('');

  const sectionsHtml = sections
    .map(
      (sec) => `
      <section class="clause">
        <div class="clause-head">
          <span class="clause-num">${escapeHtml(sec.num)}</span>
          <div>
            <h2>${escapeHtml(sec.title)}</h2>
            <div class="clause-tag">${escapeHtml(sec.tag)}</div>
          </div>
        </div>
        <p class="clause-intro">${escapeHtml(sec.intro)}</p>
        <ul class="clause-list">
          ${sec.bullets
            .map(
              (b) =>
                `<li><strong>${escapeHtml(b.label)}:</strong> ${escapeHtml(b.text)}</li>`
            )
            .join('')}
        </ul>
        ${
          sec.callout
            ? `<div class="callout">${escapeHtml(sec.callout.text)}</div>`
            : ''
        }
      </section>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(brand)} — ${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 14mm 14mm 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #f1f5f9;
      font-size: 12px;
      line-height: 1.55;
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 14px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 14px;
    }
    .toolbar-tip {
      font-size: 12px;
      color: #475569;
    }
    .toolbar-actions {
      display: flex;
      gap: 8px;
    }
    .btn {
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
    }
    .btn-primary {
      background: #0f4c81;
      border-color: #0f4c81;
      color: #ffffff;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      padding: 24px 28px;
      border-radius: 12px;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }
    .doc-header {
      background: #0f2c59;
      color: #ffffff;
      padding: 18px 20px;
      border-radius: 10px;
      margin-bottom: 14px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-brand {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #fed7aa;
      margin-bottom: 4px;
    }
    .doc-header h1 {
      margin: 0 0 6px 0;
      font-size: 21px;
      font-weight: 800;
    }
    .doc-header p {
      margin: 0;
      font-size: 11.5px;
      color: #e2e8f0;
    }
    .meta-grid {
      display: table;
      width: 100%;
      table-layout: fixed;
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid rgba(255,255,255,0.2);
    }
    .meta-item { display: table-cell; padding-right: 10px; vertical-align: top; }
    .meta-label { font-size: 8.5px; text-transform: uppercase; color: #cbd5e1; font-weight: 700; }
    .meta-val { font-size: 10.5px; font-weight: 700; color: #ffffff; margin-top: 2px; }

    .section-kicker {
      font-size: 12px;
      font-weight: 800;
      color: #0f4c81;
      margin: 14px 0 8px 0;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .ov-wrap {
      font-size: 0;
      margin-bottom: 8px;
    }
    .ov-card {
      display: inline-block;
      width: 49%;
      vertical-align: top;
      border: 1px solid #cbd5e1;
      border-top: 3px solid #0f4c81;
      border-radius: 8px;
      padding: 10px 12px;
      margin: 0 1% 8px 0;
      background: #f8fafc;
      font-size: 11px;
      break-inside: avoid;
      page-break-inside: avoid;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ov-head { margin-bottom: 6px; }
    .ov-num {
      display: inline-block;
      background: #0f4c81;
      color: #fff;
      font-size: 9px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      margin-right: 6px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ov-card h3 { display: inline; font-size: 11.5px; font-weight: 800; margin: 0; color: #0f172a; }
    .ov-card ul { margin: 5px 0 0 14px; padding: 0; }
    .ov-card li { margin-bottom: 3px; font-size: 10.5px; color: #334155; }

    .ct-bar {
      display: table;
      width: 100%;
      table-layout: fixed;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 9px 12px;
      margin-bottom: 14px;
      break-inside: avoid;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ct-item { display: table-cell; padding-right: 8px; vertical-align: top; }
    .ct-label { font-size: 8.5px; text-transform: uppercase; font-weight: 700; color: #64748b; }
    .ct-val { font-size: 10.5px; font-weight: 700; color: #0f172a; margin-top: 2px; }

    .clause {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 10px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .clause-head {
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin-bottom: 7px;
    }
    .clause-num {
      display: inline-block;
      background: #0f4c81;
      color: #ffffff;
      font-weight: 800;
      font-size: 10px;
      padding: 3px 7px;
      border-radius: 5px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .clause h2 { margin: 0; font-size: 13px; font-weight: 800; color: #0f172a; }
    .clause-tag { font-size: 9.5px; color: #64748b; font-weight: 600; }
    .clause-intro { margin: 0 0 6px 0; color: #334155; }
    .clause-list { margin: 0 0 0 16px; padding: 0; }
    .clause-list li { margin-bottom: 4px; color: #334155; }
    .callout {
      margin-top: 8px;
      padding: 7px 10px;
      background: #fff7ed;
      border-left: 3px solid #ff7a00;
      border-radius: 4px;
      font-size: 10.5px;
      color: #9a3412;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-footer {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      font-size: 10px;
      color: #64748b;
      text-align: center;
    }
    @media print {
      body { background: #ffffff; padding: 0; font-size: 11px; }
      .toolbar { display: none !important; }
      .sheet { box-shadow: none; padding: 0; max-width: 100%; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-tip">
      <strong>Print / Save as PDF:</strong> If preview takes long on an offline printer, switch <em>Destination</em> to <strong>Save as PDF</strong>.
    </div>
    <div class="toolbar-actions">
      <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>
      <button type="button" class="btn" onclick="window.close()">Close</button>
    </div>
  </div>
  <div class="sheet">
    <header class="doc-header">
      <div class="doc-brand">${escapeHtml(brand)} — Official Legal Documentation</div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)}</p>
      <div class="meta-grid">${metaHtml}</div>
    </header>

    <div class="section-kicker">Key Details at a Glance</div>
    <div class="ov-wrap">${overviewHtml}</div>
    <div class="ct-bar">${contactHtml}</div>

    <div class="section-kicker">Detailed Clauses</div>
    ${sectionsHtml}

    <footer class="doc-footer">
      © ${new Date().getFullYear()} ${escapeHtml(brand)} • www.vyaparadnet.com • support@vyaparadnet.com • Subhash Nagar, Meerut, UP, India
    </footer>
  </div>
  <script>
    window.addEventListener('load', function () {
      requestAnimationFrame(function () {
        setTimeout(function () {
          window.print();
        }, 150);
      });
    });
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const printWin = window.open(blobUrl, '_blank');

  if (printWin) {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    return;
  }

  // Fallback if browser blocks popups: trigger direct page print
  URL.revokeObjectURL(blobUrl);
  window.print();
}
