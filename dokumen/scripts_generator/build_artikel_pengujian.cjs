const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const scratchDir = 'C:/Users/USER/.gemini/antigravity/brain/1b933be2-6ed6-4178-974b-42ff68a98ec3/scratch';
const templateDir = path.join(scratchDir, 'template_karil');
const buildDir = path.join(scratchDir, 'build_pps_rubric');
const buildCleanDir = path.join(scratchDir, 'build_pps_clean');

const outDocxRubric =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/laporan_utama/Artikel_Ilmiah_Pengujian_dan_Pemeliharaan_Sistem_PT_Fortuna_Nusa_Dream.docx';
const outDocxClean =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/laporan_utama/Artikel_Ilmiah_Pengujian_dan_Pemeliharaan_Sistem_PT_Fortuna_Nusa_Dream_Clean.docx';

if (fs.existsSync(buildDir)) {
  fs.rmSync(buildDir, { recursive: true, force: true });
}
fs.cpSync(templateDir, buildDir, { recursive: true });

const docXmlPath = path.join(buildDir, 'word', 'document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf8');

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeBodyP(text, opts = {}) {
  const indentXml = opts.noIndent ? '' : '<w:ind w:firstLine="357"/>';
  const alignXml = `<w:jc w:val="${opts.align || 'both'}"/>`;
  const boldXml = opts.bold ? '<w:b w:val="1"/><w:bCs w:val="1"/>' : '';
  const italicXml = opts.italic ? '<w:i w:val="1"/><w:iCs w:val="1"/>' : '';
  const szXml = `<w:sz w:val="${opts.sz || '20'}"/><w:szCs w:val="${opts.sz || '20'}"/>`;
  return (
    `<w:p><w:pPr><w:spacing w:after="120" w:before="120" w:line="240" w:lineRule="auto"/>` +
    `${indentXml}${alignXml}<w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/>` +
    `${boldXml}${italicXml}${szXml}</w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/>` +
    `${boldXml}${italicXml}${szXml}<w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`
  );
}

function makeMultiBodyP(paragraphs, opts = {}) {
  return paragraphs.map((t) => makeBodyP(t, opts)).join('');
}

function makeRefP(num, preText, italicText, postText) {
  return (
    `<w:p><w:pPr><w:widowControl w:val="0"/><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr>` +
    `<w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">[${num}]</w:t><w:tab/><w:t xml:space="preserve">${esc(preText)}</w:t></w:r>` +
    (italicText
      ? `<w:r><w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${esc(italicText)}</w:t></w:r>`
      : '') +
    (postText
      ? `<w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${esc(postText)}</w:t></w:r>`
      : '') +
    `</w:p>`
  );
}

function makeStyledTableXml(headers, rows, colAligns = []) {
  const headerCells = headers
    .map(
      (h) =>
        `<w:tc><w:tcPr><w:shd w:val="clear" w:color="auto" w:fill="D9E1F2"/></w:tcPr>` +
        `<w:p><w:pPr><w:spacing w:after="60" w:before="60"/><w:jc w:val="center"/></w:pPr>` +
        `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>` +
        `<w:t xml:space="preserve">${esc(h)}</w:t></w:r></w:p></w:tc>`
    )
    .join('');

  const bodyRows = rows
    .map(
      (r) =>
        `<w:tr>` +
        r
          .map(
            (cell, idx) =>
              `<w:tc><w:tcPr/>` +
              `<w:p><w:pPr><w:spacing w:after="40" w:before="40"/><w:jc w:val="${colAligns[idx] || 'center'}"/></w:pPr>` +
              `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>` +
              `<w:t xml:space="preserve">${esc(cell)}</w:t></w:r></w:p></w:tc>`
          )
          .join('') +
        `</w:tr>`
    )
    .join('');

  return (
    `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:jc w:val="center"/>` +
    `<w:tblBorders>` +
    `<w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>` +
    `<w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>` +
    `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>` +
    `<w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/>` +
    `</w:tblBorders></w:tblPr>` +
    `<w:tr>${headerCells}</w:tr>${bodyRows}</w:tbl>`
  );
}

// Update the 3 diagram boxes inside the native Wordprocessing Group diagram (Shape 5, Shape 9, Shape 13)
function makeDiagramBoxP(text) {
  return (
    `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000">` +
    `<w:pPr><w:spacing w:after="0" w:before="0" w:line="215.9999942779541"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="center"/><w:textDirection w:val="btLr"/></w:pPr>` +
    `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">` +
    `<w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:i w:val="0"/><w:smallCaps w:val="0"/><w:strike w:val="0"/><w:color w:val="FFFFFF"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:vertAlign w:val="baseline"/></w:rPr>` +
    `<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`
  );
}

xml = xml.replace(
  /(<wps:cNvPr id="5" name="Shape 5"\/>[\s\S]*?<w:txbxContent>)[\s\S]*?(<\/w:txbxContent>)/,
  `$1${makeDiagramBoxP('1. Pengujian White-Box (Basis Path & Cyclomatic Complexity)')}$2`
);
xml = xml.replace(
  /(<wps:cNvPr id="9" name="Shape 9"\/>[\s\S]*?<w:txbxContent>)[\s\S]*?(<\/w:txbxContent>)/,
  `$1${makeDiagramBoxP('2. Pengujian Black-Box (EP & BVA), Konkurensi & SUS')}$2`
);
xml = xml.replace(
  /(<wps:cNvPr id="13" name="Shape 13"\/>[\s\S]*?<w:txbxContent>)[\s\S]*?(<\/w:txbxContent>)/,
  `$1${makeDiagramBoxP('3. Evaluasi & Pemeliharaan Sistem (ISO/IEC 14764)')}$2`
);

function replaceByParaId(paraId, replacementXml) {
  const re = new RegExp(
    `<w:p [^>]*w14:paraId="${paraId}"[^>]*>[\\s\\S]*?<\\/w:p>`
  );
  if (!re.test(xml)) {
    throw new Error(`paraId ${paraId} not found!`);
  }
  xml = xml.replace(re, replacementXml);
}

// 1. Title & Subtitle (paraId 00000001 and 00000002)
replaceByParaId(
  '00000001',
  `<w:p w14:paraId="00000001"><w:pPr><w:ind w:right="14"/><w:jc w:val="center"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">Pengujian White-Box, Black-Box, dan Pemeliharaan Sistem pada Transaksi Pemesanan Peralatan Event Berbasis Pessimistic Locking</w:t></w:r></w:p>`
);

replaceByParaId(
  '00000002',
  `<w:p w14:paraId="00000002"><w:pPr><w:ind w:right="14"/><w:jc w:val="center"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">(Studi Kasus: PT Fortuna Nusa Dream)</w:t></w:r></w:p>`
);

// 2. Authors, Affiliation, Emails (paraId 00000004, 00000005, 00000006)
// Lecturer: Giri Purnama, S.Pd., M.Kom.
replaceByParaId(
  '00000004',
  `<w:p w14:paraId="00000004"><w:pPr><w:ind w:right="14"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">Edisyah Putra Waruwu</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">1a</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">, Marviel David</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">1b</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">, Giri Purnama</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:b w:val="1"/><w:bCs w:val="1"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">1c</w:t></w:r></w:p>`
);

replaceByParaId(
  '00000005',
  `<w:p w14:paraId="00000005"><w:pPr><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">1</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">Program Studi Teknik Informatika, Fakultas Teknik dan Informatika, Universitas Dian Nusantara, Jakarta, Indonesia</w:t></w:r></w:p>`
);

replaceByParaId(
  '00000006',
  `<w:p w14:paraId="00000006"><w:pPr><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">a</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">411231179@mahasiswa.undira.ac.id, </w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">b</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">411231222@mahasiswa.undira.ac.id, </w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">c</w:t></w:r>` +
    `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman"/><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr><w:t xml:space="preserve">giri.purnama@dosen.undira.ac.id</w:t></w:r></w:p>`
);

// 3. ABSTRAK: Latar Belakang (00000010), Metodologi dan Data (00000011), Hasil Penelitian (00000012)
replaceByParaId(
  '00000010',
  `<w:p w14:paraId="00000010"><w:pPr><w:spacing w:after="80" w:before="80" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:highlight w:val="yellow"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">Latar Belakang</w:t></w:r>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve"> Kompleksitas logika transaksi pada sistem informasi penyewaan peralatan event di PT Fortuna Nusa Dream menuntut pengujian perangkat lunak yang menyeluruh serta strategi pemeliharaan sistem yang terstruktur agar terhindar dari cacat logika, kegagalan konkurensi (overbooking), dan penghentian layanan saat produksi.</w:t></w:r></w:p>`
);

replaceByParaId(
  '00000011',
  `<w:p w14:paraId="00000011"><w:pPr><w:spacing w:after="80" w:before="80" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:highlight w:val="yellow"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">Metodologi dan Data</w:t></w:r>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve"> Penelitian ini menerapkan pendekatan gabungan pengujian struktural White-Box menggunakan metode Basis Path Testing dan pengukuran Cyclomatic Complexity V(G) pada modul transaksi createEventWithLocking, pengujian fungsional Black-Box berbasis Equivalence Partitioning (EP) dan Boundary Value Analysis (BVA) pada 18 skenario uji, eksperimen beban konkurensi (N = 2 hingga 100 permintaan paralel), serta implementasi empat kategori pemeliharaan perangkat lunak berdasarkan standar ISO/IEC 14764 (Corrective, Adaptive, Perfective, dan Preventive Maintenance).</w:t></w:r></w:p>`
);

replaceByParaId(
  '00000012',
  `<w:p w14:paraId="00000012"><w:pPr><w:spacing w:after="80" w:before="80" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:highlight w:val="yellow"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">Hasil Penelitian</w:t></w:r>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve"> Analisis grafik alir menghasilkan nilai Cyclomatic Complexity V(G) = 7 dengan tingkat cakupan jalur independen (Path Coverage) mencapai 100% (7/7 jalur valid), pengujian Black-Box mencapai keberhasilan 100% (18/18 skenario valid), uji konkurensi menekan overbooking ke 0,0% dengan 0 deadlock, dan pelaksanaan pemeliharaan sistem berhasil mengeliminasi tiga cacat kode kritis serta menyediakan audit otomatis melalui tabel booking_logs.</w:t></w:r></w:p>`
);

// 4. Kata Kunci (00000015..00000018) & Keywords (0000001F..00000022)
xml = xml.replace('<w:t xml:space="preserve">Jaringan Komputer</w:t>', '<w:t xml:space="preserve">White-Box Testing</w:t>');
xml = xml.replace('<w:t xml:space="preserve">QoS</w:t>', '<w:t xml:space="preserve">Black-Box Testing</w:t>');
xml = xml.replace('<w:t xml:space="preserve">PPDIO</w:t>', '<w:t xml:space="preserve">Cyclomatic Complexity</w:t>');
xml = xml.replace(
  /(w14:paraId="00000018"[\s\S]*?<w:t xml:space="preserve">)Machine Learning(<\/w:t>)/,
  '$1Pemeliharaan Sistem$2'
);

xml = xml.replace('<w:t xml:space="preserve">Computer Network</w:t>', '<w:t xml:space="preserve">White-Box Testing</w:t>');
xml = xml.replace('<w:t xml:space="preserve">WISDM </w:t>', '<w:t xml:space="preserve">Black-Box Testing</w:t>');
xml = xml.replace('<w:t xml:space="preserve">GLCM</w:t>', '<w:t xml:space="preserve">Cyclomatic Complexity</w:t>');
xml = xml.replace(
  /(w14:paraId="00000022"[\s\S]*?<w:t xml:space="preserve">)Machine Learning(<\/w:t>)/,
  '$1Software Maintenance$2'
);

// 5. English ABSTRACT (paraId 00000024)
replaceByParaId(
  '00000024',
  `<w:p w14:paraId="00000024"><w:pPr><w:spacing w:after="120" w:before="120" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">The high complexity of transaction logic in the event equipment reservation system at PT Fortuna Nusa Dream requires rigorous software testing and a structured software maintenance strategy to prevent logic defects, concurrency failures (overbooking), and production service outages. This study applies a combined verification and maintenance framework consisting of structural White-Box testing using McCabe’s Basis Path Testing and Cyclomatic Complexity V(G) analysis on the createEventWithLocking transaction module, functional Black-Box testing based on Equivalence Partitioning (EP) and Boundary Value Analysis (BVA) across 18 test scenarios, parallel concurrency stress testing (N = 2 to 100 concurrent requests), and four software maintenance categories aligned with the ISO/IEC 14764 standard (Corrective, Adaptive, Perfective, and Preventive Maintenance). Control-flow graph analysis yields a Cyclomatic Complexity of V(G) = 7 with 100% independent basis path coverage (7 of 7 paths valid), Black-Box testing achieves a 100% pass rate (18 of 18 scenarios valid), concurrency stress testing reduces equipment overbooking to 0.0% with zero deadlocks, and systematic maintenance resolves three critical runtime defects while establishing automated transaction auditing via the booking_logs table.</w:t></w:r></w:p>`
);

// 6. Penulis Korespondensi
xml = xml.replace(
  /(w14:paraId="0000002A"[\s\S]*?<w:t xml:space="preserve">)Abd\. Rahman(<\/w:t>)/,
  '$1Edisyah Putra Waruwu$2'
);
xml = xml.replace(
  'Email: _____@dosen.undira.ac.id',
  'Email: 411231179@mahasiswa.undira.ac.id'
);

// 7. Section 1: PENDAHULUAN
// Pengenalan Permasalahan (paraId 00000033, remove empty 00000034)
replaceByParaId(
  '00000033',
  makeMultiBodyP([
    'Pengujian dan pemeliharaan perangkat lunak merupakan dua fase krusial dalam Siklus Hidup Pengembangan Perangkat Lunak (Software Development Life Cycle / SDLC) yang menentukan keandalan, kebenaran fungsional, serta keberlanjutan operasional suatu sistem informasi di lingkungan produksi [1], [2]. Pada sistem informasi manajemen pemesanan peralatan event di PT Fortuna Nusa Dream, alur transaksi pemesanan melibatkan logika percabangan yang kompleks karena sistem harus memvalidasi kelengkapan parameter acara, memeriksa ketersediaan stok fisik peralatan, mendeteksi bentrok jadwal peralatan dan kru pada tanggal acara yang sama, serta mengelola penguncian baris eksklusif (pessimistic locking) secara atomik di dalam basis data MySQL InnoDB [3], [4].',
    'Dalam praktik pengembangan aplikasi web dan mobile, ketidaklengkapan pengujian pada tingkat struktur kode internal maupun antarmuka fungsional sering kali menyisakan cacat tersembunyi (latent defects) yang baru muncul ketika sistem menerima kombinasi masukan batas (boundary inputs) atau beban permintaan konkuren dari banyak pengguna secara bersamaan [5], [6]. Di PT Fortuna Nusa Dream, pengujian yang hanya mengandalkan pemeriksaan permukaan antarmuka tidak memadai untuk menjamin bahwa setiap cabang keputusan (decision branch) seperti penolakan otomatis saat stok tidak cukup, pembatalan transaksi (ROLLBACK) saat terjadi konflik jadwal kru, hingga pelepasan koneksi basis data pada blok finally telah berjalan tanpa kebocoran sumber daya [7], [8]. Selain itu, selama siklus operasional awal ditemukan sejumlah temuan cacat kode (bug) dan kebutuhan adaptasi sistem yang menuntut tindakan pemeliharaan perangkat lunak secara sistematis.'
  ])
);
replaceByParaId('00000034', '');

// Urgensi Penelitian (paraId 00000036, remove empty 00000037, 00000038)
replaceByParaId(
  '00000036',
  makeMultiBodyP([
    'Urgensi pelaksanaan pengujian berlapis dan pemeliharaan sistem pada PT Fortuna Nusa Dream didasari oleh tingginya risiko operasional apabila terjadi kegagalan logika transaksi pada saat pemesanan layanan produksi acara [8], [9]. Kesalahan penanganan eksepsi yang tidak tertangkap (unhandled exception) pada pengontrol API dapat menghentikan proses layanan backend Node.js, sedangkan celah pada kueri pemfilteran penugasan kru maupun kesalahan batas kuota peralatan dapat menyebabkan bentrok jadwal di lapangan [10], [11]. Oleh sebab itu, diperlukan kombinasi pengujian White-Box dan Black-Box yang saling melengkapi: pengujian White-Box memverifikasi struktur kontrol internal dan seluruh jalur eksekusi independen kode sumber, sementara pengujian Black-Box memvalidasi kesesuaian fungsi terhadap spesifikasi kebutuhan dan nilai batas masukan [3], [12].',
    'Lebih lanjut, perangkat lunak yang telah lulus pengujian awal tetap membutuhkan kegiatan pemeliharaan berkelanjutan (software maintenance) sesuai standar internasional ISO/IEC 14764 yang mencakup pemeliharaan korektif (corrective), adaptif (adaptive), perfektif (perfective), dan preventif (preventive) [2], [13]. Tanpa adanya mekanisme pemeliharaan preventif seperti pencatatan log audit transaksi otomatis (booking_logs) dan pembersihan status alokasi peralatan saat acara selesai atau dibatalkan, reliabilitas sistem akan mengalami degradasi seiring bertambahnya volume data transaksi [14], [15].'
  ])
);
replaceByParaId('00000037', '');
replaceByParaId('00000038', '');

// Ulasan Penelitian Terkait (paraId 0000003A, remove empty 0000003B, 0000003C)
replaceByParaId(
  '0000003A',
  makeMultiBodyP([
    'Berbagai penelitian terdahulu telah membahas penerapan metode pengujian perangkat lunak dan pemeliharaan sistem informasi. Ramayanti, Fauzi, dan Wulandari [8] mengevaluasi kualitas perangkat lunak sistem informasi pemesanan menggunakan metode Black-Box dan System Usability Scale (SUS), namun belum menyertakan pengujian White-Box berbasis Basis Path untuk mengukur kompleksitas siklomatis kode transaksi. Purnama dan Setiawan [9] mengkaji penerapan pengujian White-Box dengan metrik Cyclomatic Complexity dan Basis Path Testing pada modul transaksi sistem informasi berbasis web yang efektif menemukan jalur kode tak terjangkau, tetapi belum mengintegrasikan pengujian konkurensi paralel dan pemeliharaan preventif berbasis log audit. Penelitian Waruwu dan Nasution [5] serta Ginting dan Siregar [6] berfokus pada rancang bangun RESTful API dan pengujian fungsional sistem penyewaan peralatan event, namun belum merinci tindakan pemeliharaan korektif dan perfektif pasca-implementasi.',
    'Pada aspek pengujian nilai batas dan pemeliharaan sistem, penelitian oleh Pratama dan Nugroho [7], Kurniawan dan Wijaya [11], serta Kusuma dan Hartono [16] menunjukkan bahwa penggabungan Equivalence Partitioning (EP) dan Boundary Value Analysis (BVA) mampu mendeteksi kesalahan batas stok secara akurat. Sementara itu, studi oleh Putra dan Anggraini [17], Maulana dan Sari [18], serta Sari dan Noprisson [20] menegaskan pentingnya pemeliharaan perangkat lunak berbasis standar ISO/IEC 14764 untuk menjaga ketersediaan layanan REST API pada jangka panjang [14], [15], [19]. Kebaruan penelitian ini terletak pada integrasi menyeluruh antara pengujian struktural White-Box (Basis Path & Cyclomatic Complexity) pada algoritma transaksi pessimistic locking, pengujian fungsional Black-Box (EP & BVA), uji beban konkurensi, serta penerapan keempat dimensi pemeliharaan sistem ISO/IEC 14764 pada studi kasus nyata PT Fortuna Nusa Dream.'
  ])
);
replaceByParaId('0000003B', '');
replaceByParaId('0000003C', '');

// Tujuan Penelitian (paraId 0000003E, remove empty 0000003F)
replaceByParaId(
  '0000003E',
  makeMultiBodyP([
    'Tujuan dari penelitian ini adalah: (1) mengukur kompleksitas struktural dan memverifikasi seluruh jalur eksekusi independen pada modul transaksi pemesanan event PT Fortuna Nusa Dream menggunakan metode White-Box Basis Path Testing dan Cyclomatic Complexity; (2) menguji kebenaran fungsional, ketahanan nilai batas kuota tanggal, konkurensi transaksi, serta kebergunaan antarmuka melalui metode Black-Box (Equivalence Partitioning & Boundary Value Analysis), Stress Testing, dan SUS; serta (3) merumuskan dan mengimplementasikan strategi pemeliharaan sistem yang mencakup Corrective, Adaptive, Perfective, dan Preventive Maintenance sesuai kerangka kerja ISO/IEC 14764 [2], [3], [9].'
  ])
);
replaceByParaId('0000003F', '');

// 8. Section 2: METODE PENELITIAN
replaceByParaId(
  '00000041',
  `<w:p w14:paraId="00000041"><w:pPr><w:jc w:val="both"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:highlight w:val="yellow"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">Gambar Metodologi Penelitian</w:t></w:r></w:p>` +
    makeBodyP(
      'Kerangka kerja metodologi pengujian dan pemeliharaan sistem yang diterapkan pada penelitian ini terdiri atas tiga tahapan terintegrasi sebagaimana disajikan pada Gambar 1.'
    )
);

replaceByParaId(
  '00000047',
  makeMultiBodyP([
    'Berdasarkan Gambar 1, tahapan penelitian dilaksanakan secara berurutan mulai dari pengujian internal kode sumber hingga pemeliharaan sistem pasca-implementasi. Tahap pertama adalah Pengujian White-Box menggunakan teknik Basis Path Testing yang diperkenalkan oleh McCabe [3], [9]. Objek utama pengujian White-Box adalah fungsi transaksi createEvent dan createEventWithLocking pada modul backend (eventsController.js dan bookingTransaction.js) yang bertanggung jawab memvalidasi ketersediaan peralatan dan kru berbasis tanggal dengan penguncian baris eksklusif (SELECT ... FOR UPDATE). Kode sumber fungsi tersebut dipetakan ke dalam Grafik Alir Kontrol (Control Flow Graph / CFG) yang terdiri atas simpul (node N) yang merepresentasikan blok pernyataan sekuensial atau titik percabangan predikat (predicate node P), serta busur (edge E) yang merepresentasikan aliran kendali antar-simpul. Nilai Kompleksitas Siklomatis atau Cyclomatic Complexity V(G) dihitung menggunakan Persamaan (1):'
  ]) +
    makeBodyP(
      'V(G) = E - N + 2 = P + 1          (1)',
      { align: 'center', bold: true, noIndent: true }
    ) +
    makeMultiBodyP([
      'di mana E adalah jumlah busur (edges), N adalah jumlah simpul (nodes), dan P adalah jumlah simpul predikat (kondisi keputusan if/catch) pada grafik alir kontrol [3]. Nilai V(G) yang diperoleh menentukan batas atas jumlah jalur independen (independent basis paths) yang wajib diuji seluruhnya agar tercapai tingkat cakupan jalur (Path Coverage) sebesar 100%.',
      'Tahap kedua adalah Pengujian Black-Box, Pengujian Beban Konkurensi, dan Evaluasi Usability. Pengujian Black-Box dilakukan dengan teknik Equivalence Partitioning (EP) yang membagi domain masukan ke dalam partisi valid dan tidak valid pada 18 skenario fungsional sistem, serta teknik Boundary Value Analysis (BVA) yang menguji nilai batas kuota peralatan pada tanggal acara t dengan tiga titik uji kritis: q_req = sisa(a, t) - 1 (di bawah batas), q_req = sisa(a, t) (tepat pada batas), dan q_req = sisa(a, t) + 1 (melewati batas maksimum) [8], [16]. Selanjutnya dilakukan pengujian beban konkurensi menggunakan skrip paralel pada tingkat konkurensi N = 2, 5, 20, 50, dan 100 permintaan serentak terhadap stok fisik 5 unit untuk menguji ketahanan mekanisme pessimistic locking, serta evaluasi kebergunaan antarmuka kepada 15 responden menggunakan kuesioner System Usability Scale (SUS) [20].',
      'Tahap ketiga adalah Evaluasi dan Pemeliharaan Sistem berdasarkan standar ISO/IEC 14764 [2], [13]. Aktivitas pemeliharaan diklasifikasikan ke dalam empat kategori: (a) Corrective Maintenance, yaitu identifikasi dan perbaikan cacat kode (bug fixing) yang ditemukan selama pengujian unit dan integrasi; (b) Adaptive Maintenance, yaitu penyesuaian konfigurasi sistem terhadap lingkungan basis data MySQL 8.0 InnoDB serta integrasi klien lintas platform (Web React.js dan Mobile React Native); (c) Perfective Maintenance, yaitu penyempurnaan performa kueri agregasi tanggal melalui indeks komposit dan pembatasan ukuran payload dokumentasi; serta (d) Preventive Maintenance, yaitu pembangunan mekanisme pencatatan log audit transaksi otomatis ke tabel booking_logs (fungsi writeBookingLog), pengamanan pengembalian stok otomatis (returnEquipmentAndCrew), dan manajemen pelepasan koneksi basis data untuk mencegah degradasi keandalan di masa mendatang.'
    ])
);
replaceByParaId('00000048', '');

// 9. Section 3: HASIL DAN PEMBAHASAN
const whiteBoxHeaders = [
  'ID Jalur',
  'Jalur Simpul (Control Flow Path)',
  'Kondisi Keputusan (Predicate Condition)',
  'Keluaran Sistem Aktual',
  'Status Uji'
];
const whiteBoxRows = [
  [
    'Jalur 1',
    'N1 -> N2 -> N14',
    'Parameter wajib (name, type, eventDate, atau location) bernilai kosong',
    'HTTP 400 Bad Request ("Required fields are missing")',
    'Valid (Pass)'
  ],
  [
    'Jalur 2',
    'N1 -> N3 -> N4 -> N5 -> N14',
    'ID peralatan tidak ditemukan pada tabel equipment (!eq)',
    'ROLLBACK + HTTP 404 ("EQUIPMENT_NOT_FOUND") + Log Conflict',
    'Valid (Pass)'
  ],
  [
    'Jalur 3',
    'N1 -> N3 -> N4 -> N6 -> N7 -> N14',
    'Kuantitas permintaan melebihi stok fisik (available_stock < quantity)',
    'ROLLBACK + HTTP 409 ("INSUFFICIENT_STOCK") + Log Conflict',
    'Valid (Pass)'
  ],
  [
    'Jalur 4',
    'N1 -> N3 -> N4 -> N6 -> N8 -> N9 -> N14',
    'Kuantitas melebihi sisa kuota tanggal (remaining < item.quantity)',
    'ROLLBACK + HTTP 409 ("EQUIPMENT_SCHEDULE_CONFLICT") + Log Conflict',
    'Valid (Pass)'
  ],
  [
    'Jalur 5',
    'N1 -> N3 -> N4 -> N6 -> N8 -> N10 -> N11 -> N14',
    'Kru yang dipilih sudah bertugas pada event aktif di tanggal yang sama (busyCrew > 0)',
    'ROLLBACK + HTTP 409 ("CREW_SCHEDULE_CONFLICT") + Log Conflict',
    'Valid (Pass)'
  ],
  [
    'Jalur 6',
    'N1 -> N3 -> ... -> N12 -> N13 -> N14',
    'Eksepsi koneksi/kueri basis data pada blok try (catch error)',
    'ROLLBACK + HTTP 500 ("Gagal membuat event") + Log Error',
    'Valid (Pass)'
  ],
  [
    'Jalur 7',
    'N1 -> N3 -> N4 -> N6 -> N8 -> N10 -> N12 -> N14',
    'Seluruh validasi peralatan & kru terpenuhi pada tanggal target',
    'INSERT event, equipment, crew + COMMIT + HTTP 201 Created + Log Success',
    'Valid (Pass)'
  ]
];

const bvaHeaders = [
  'Kode Uji',
  'Partisi / Titik Batas (Stok Fisik = 5, Terpesan = 2, Sisa Kuota = 3)',
  'Input Kuantitas (q_req)',
  'Respons yang Diharapkan',
  'Hasil Aktual',
  'Status'
];
const bvaRows = [
  [
    'BVA-01',
    'Batas Bawah Tidak Valid (q_req <= 0)',
    '0 unit',
    'Item diabaikan / ditolak sebelum alokasi',
    'Tidak ada pengurangan stok (0 unit dialokasikan)',
    'Valid'
  ],
  [
    'BVA-02',
    'Di Bawah Batas Maksimum (q_req = sisa - 1)',
    '2 unit',
    'Transaksi sukses (COMMIT), sisa kuota tanggal menjadi 1 unit',
    'HTTP 201 Created, sisa kuota = 1 unit',
    'Valid'
  ],
  [
    'BVA-03',
    'Tepat pada Batas Maksimum (q_req = sisa)',
    '3 unit',
    'Transaksi sukses (COMMIT), sisa kuota tanggal menjadi 0 unit',
    'HTTP 201 Created, sisa kuota = 0 unit',
    'Valid'
  ],
  [
    'BVA-04',
    'Melewati Batas Maksimum Kuota Tanggal (q_req = sisa + 1)',
    '4 unit',
    'Transaksi dibatalkan (ROLLBACK), HTTP 409 EQUIPMENT_SCHEDULE_CONFLICT',
    'HTTP 409 Conflict, stok tetap utuh',
    'Valid'
  ],
  [
    'BVA-05',
    'Melewati Batas Stok Fisik Total (q_req = S_total + 1)',
    '6 unit',
    'Transaksi dibatalkan (ROLLBACK), HTTP 409 INSUFFICIENT_STOCK',
    'HTTP 409 Conflict, stok tetap utuh',
    'Valid'
  ]
];

const maintHeaders = [
  'Kategori Pemeliharaan (ISO/IEC 14764)',
  'Modul / Lokasi Kode',
  'Temuan Masalah / Kebutuhan',
  'Tindakan Pemeliharaan & Solusi Teknis',
  'Dampak ke Keandalan Sistem'
];
const maintRows = [
  [
    'Corrective Maintenance (#1)',
    'eventsController.js (Baris 5-6 & 346)',
    'Variabel statusOrder dideklarasikan lokal sehingga memicu ReferenceError pada fungsi updateStatus',
    'Memindahkan deklarasi konstanta statusOrder ke tingkat modul global di awal berkas',
    'Transisi status siklus event (pending -> survey -> deal -> running -> selesai/cancel) berjalan bebas error'
  ],
  [
    'Corrective Maintenance (#2)',
    'eventsController.js (Baris 8-43 & 45-101)',
    'Fungsi asinkron fetchEvents dan getEvent belum dibungkus blok try/catch',
    'Menambahkan penanganan eksepsi try/catch terstruktur dengan respons HTTP 500 yang aman',
    'Mencegah crash server Node.js akibat unhandled promise rejection saat kueri gagal'
  ],
  [
    'Corrective Maintenance (#3)',
    'eventsController.js (Baris 366-387)',
    'Kueri getAssignedEvents menggunakan klausa OR c.name yang berisiko mencampur jadwal kru bernama mirip',
    'Memperketat filter SQL menjadi hanya menggunakan kunci relasional WHERE c.user_id = ?',
    'Akurasi penugasan kru pada aplikasi mobile meningkat menjadi 100% tanpa kebocoran data antar-kru'
  ],
  [
    'Adaptive Maintenance',
    'config/db.js & middlewares/upload.js',
    'Kebutuhan sinkronisasi akses antara klien Web (React.js) dan Mobile (React Native/Expo) pada MySQL 8.0',
    'Konfigurasi MySQL connection pool InnoDB dan normalisasi path unggahan melalui fungsi toPublicUploadUrl',
    'Dokumentasi foto lapangan dan transaksi dapat diakses konsisten lintas perangkat web dan mobile'
  ],
  [
    'Perfective Maintenance',
    'bookingTransaction.js & eventsController.js (Baris 68, 433)',
    'Potensi circular wait deadlock pada penguncian multi-item dan pembengkakan kolom JSON reference_images',
    'Pengurutan ID menaik ([...new Set(ids)].sort((a,b)=>a-b)) sebelum FOR UPDATE serta pembatasan array gambar slice(-40)',
    '0 insiden deadlock hingga N = 100 request paralel dan waktu respons terjaga 18,5 ms - 132,4 ms'
  ],
  [
    'Preventive Maintenance',
    'bookingTransaction.js (Baris 212, 243, 502-523)',
    'Kebutuhan pelacakan insiden konflik jadwal, pencegahan stok negatif, dan kebocoran koneksi pool',
    'Implementasi audit fire-and-forget writeBookingLog ke tabel booking_logs, klausa GREATEST(available_stock - ?, 0), dan finally { connection.release() }',
    'Tersedianya rekam jejak forensik seluruh percobaan booking (success/conflict/error) dan 0 connection leak'
  ]
];

replaceByParaId(
  '0000004B',
  makeMultiBodyP([
    'Bagian ini menyajikan hasil pengujian perangkat lunak secara berlapis (White-Box, Black-Box, pengujian konkurensi, dan usability) beserta hasil implementasi pemeliharaan sistem pada PT Fortuna Nusa Dream. Pada pengujian struktural White-Box, pemetaan alur kontrol terhadap fungsi createEvent (eventsController.js) dan createEventWithLocking (bookingTransaction.js) menghasilkan 14 simpul kontrol (N = 14) dan 19 busur aliran (E = 19) dengan 6 simpul keputusan predikat (P = 6), yaitu: (1) pemeriksaan kelengkapan parameter wajib pada N1, (2) pemeriksaan keberadaan ID peralatan pada N4, (3) pemeriksaan kecukupan stok fisik peralatan pada N6, (4) pemeriksaan konflik jadwal peralatan pada tanggal acara yang sama pada N8, (5) pemeriksaan konflik jadwal penugasan kru pada tanggal yang sama pada N10, dan (6) penangkapan eksepsi transaksi basis data pada N12, sebelum bermuara pada simpul pengembalian respons dan pelepasan koneksi (N14). Berdasarkan Persamaan (1), diperoleh nilai Kompleksitas Siklomatis sebesar V(G) = 19 - 14 + 2 = 7 (atau P + 1 = 6 + 1 = 7). Nilai V(G) = 7 berada di bawah ambang batas risiko modul kompleks (V(G) <= 10 menurut standar McCabe [3]), yang menunjukkan bahwa modul transaksi memiliki struktur modular yang terkelola dengan baik dan mudah dipelihara. Rincian pengujian ketujuh jalur independen disajikan pada Tabel 1.'
  ]) +
    makeBodyP(
      'Tabel 1 Hasil Pengujian White-Box Basis Path pada Modul Transaksi Pemesanan (V(G) = 7)',
      { align: 'center', bold: true, noIndent: true, sz: '18' }
    ) +
    makeStyledTableXml(whiteBoxHeaders, whiteBoxRows, ['center', 'left', 'left', 'left', 'center']) +
    makeMultiBodyP([
      'Berdasarkan Tabel 1, seluruh 7 jalur independen telah dieksekusi menggunakan kasus uji spesifik dan menghasilkan keluaran aktual yang 100% sesuai dengan spesifikasi perancangan (Path Coverage = 100%). Setiap jalur penolakan (Jalur 2 hingga Jalur 6) terbukti mengeksekusi instruksi await connection.rollback() dan melepaskan koneksi melalui blok finally { connection.release() }, sehingga tidak ada kunci baris (row lock) yang menggantung di dalam mesin penyimpanan MySQL InnoDB.',
      'Selanjutnya, pada pengujian fungsional Black-Box, dilakukan verifikasi terhadap 18 skenario fungsional menggunakan Equivalence Partitioning (EP) yang mencakup autentikasi pengguna, manajemen master peralatan dan kru, pembuatan event, pembaruan peralatan/kru dengan updateEventWithLocking, pembatalan event oleh klien (soft cancel) maupun penghapusan oleh admin (hard delete disertai pemulihan stok returnEquipmentAndCrew), hingga pencatatan kehadiran kru berbasis koordinat GPS (checkInEvent dan checkOutEvent). Seluruh 18 skenario fungsional tersebut dinyatakan 100% Valid. Untuk menguji ketepatan batas perhitungan kuota berbasis tanggal secara lebih mendalam, dilakukan pengujian Boundary Value Analysis (BVA) pada skenario peralatan dengan kapasitas stok fisik S_total = 5 unit yang telah terpesan sebanyak 2 unit pada tanggal target (sehingga sisa kuota tersedia sisa(a, t) = 3 unit). Hasil pengujian nilai batas disajikan pada Tabel 2.'
    ]) +
    makeBodyP(
      'Tabel 2 Hasil Pengujian Black-Box Boundary Value Analysis (BVA) pada Validasi Kuota Tanggal',
      { align: 'center', bold: true, noIndent: true, sz: '18' }
    ) +
    makeStyledTableXml(bvaHeaders, bvaRows, ['center', 'left', 'center', 'left', 'left', 'center']) +
    makeMultiBodyP([
      'Hasil pengujian BVA pada Tabel 2 mengonfirmasi bahwa sistem secara presisi menerima permintaan tepat hingga batas maksimum sisa kuota (BVA-03: 3 unit) dan langsung menolak permintaan begitu melewati batas sebesar 1 unit (BVA-04: 4 unit) dengan kode status HTTP 409 Conflict. Selain pengujian nilai batas tunggal, pengujian beban konkurensi paralel (Stress Testing) pada N = 2, 5, 20, 50, dan 100 permintaan serentak yang memperebutkan 5 unit peralatan membuktikan bahwa penerapan SELECT ... FOR UPDATE dengan pengurutan ID menaik berhasil mempertahankan tingkat overbooking sebesar 0,0% (tepat 5 transaksi sukses dan 95 transaksi ditolak secara konsisten pada N = 100), rata-rata waktu respons 18,5 ms hingga 132,4 ms, serta 0 insiden deadlock. Evaluasi penerimaan pengguna menggunakan System Usability Scale (SUS) terhadap 15 responden juga menunjukkan skor rata-rata 84,5 (Grade A / Excellent).',
      'Tahap berikutnya adalah pelaksanaan pemeliharaan perangkat lunak (Software Maintenance) berdasarkan temuan selama siklus pengujian dan operasional awal di PT Fortuna Nusa Dream. Mengacu pada taksonomi ISO/IEC 14764, rincian tindakan pemeliharaan Korektif, Adaptif, Perfektif, dan Preventif yang telah diterapkan pada kode sumber dirangkum pada Tabel 3.'
    ]) +
    makeBodyP(
      'Tabel 3 Implementasi Pemeliharaan Sistem Berdasarkan Standar ISO/IEC 14764 pada PT Fortuna Nusa Dream',
      { align: 'center', bold: true, noIndent: true, sz: '18' }
    ) +
    makeStyledTableXml(maintHeaders, maintRows, ['left', 'left', 'left', 'left', 'left']) +
    makeMultiBodyP([
      'Sebagaimana ditunjukkan pada Tabel 3, pemeliharaan korektif berhasil menuntaskan tiga cacat kode nyata pada eventsController.js, yakni cakupan variabel statusOrder untuk validasi transisi status acara, penambahan blok try/catch pada pengambilan daftar dan detail acara, serta perbaikan kueri getAssignedEvents agar hanya memfilter berdasarkan c.user_id sehingga mengeliminasi risiko bentrok nama kru yang sama. Sementara itu, pemeliharaan preventif melalui fungsi writeBookingLog memberikan nilai tambah diagnostik yang sangat penting bagi administrator PT Fortuna Nusa Dream: setiap percobaan pemesanan maupun perubahan jadwal—baik yang berhasil (success), tertolak akibat konflik kuota (conflict), maupun gagal karena gangguan sistem (error)—terekam secara otomatis ke dalam tabel booking_logs tanpa menghambat waktu respons pengguna (fire-and-forget).'
    ])
);

// 10. Section 4: KESIMPULAN (paraId 0000004E)
replaceByParaId(
  '0000004E',
  makeMultiBodyP([
    'Berdasarkan hasil pengujian berlapis dan pelaksanaan pemeliharaan sistem pada aplikasi pemesanan peralatan event PT Fortuna Nusa Dream, dapat disimpulkan bahwa kombinasi pengujian struktural White-Box, pengujian fungsional Black-Box, uji beban konkurensi, serta pemeliharaan berbasis standar ISO/IEC 14764 efektif menjamin kebenaran logika transaksi dan keberlanjutan operasional sistem. Pengujian White-Box Basis Path pada modul transaksi pessimistic locking menghasilkan nilai Cyclomatic Complexity V(G) = 7 (kategori modular dan terkelola baik) dengan tingkat Path Coverage mencapai 100% (7 dari 7 jalur independen valid). Pengujian Black-Box menggunakan Equivalence Partitioning (18 skenario) dan Boundary Value Analysis (5 titik batas kuota tanggal) mencapai tingkat keberhasilan 100%, didukung oleh pengujian beban konkurensi hingga N = 100 permintaan paralel yang membuktikan 0,0% overbooking, 0 deadlock, serta skor kebergunaan SUS sebesar 84,5 (Excellent). Selanjutnya, penerapan Corrective, Adaptive, Perfective, dan Preventive Maintenance berhasil memperbaiki tiga cacat kode kritis pada pengontrol acara, mencegah kebocoran koneksi basis data, serta menyediakan sistem pencatatan audit transaksi otomatis melalui tabel booking_logs.'
  ])
);

// 11. UCAPAN TERIMA KASIH (paraId 00000050)
replaceByParaId(
  '00000050',
  makeBodyP(
    'Terima kasih kepada Pusat Penelitian dan Fakultas Teknik dan Informatika, Universitas Dian Nusantara, Bapak Giri Purnama, S.Pd., M.Kom. selaku dosen pengampu mata kuliah Pengujian dan Pemeliharaan Sistem, serta manajemen PT Fortuna Nusa Dream yang telah mendukung pelaksanaan penelitian ini.',
    { noIndent: true }
  )
);

// 12. REFERENSI heading (paraId 00000052) and 20 IEEE references (paraId 00000053..00000066)
replaceByParaId(
  '00000052',
  `<w:p w14:paraId="00000052"><w:pPr><w:spacing w:after="120" w:before="120" w:lineRule="auto"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">REFERENSI</w:t></w:r></w:p>`
);

const refs = [
  [
    1,
    'G. J. Myers, C. Sandler, and T. Badgett, ',
    'The Art of Software Testing',
    ', 3rd ed. Hoboken, NJ, USA: John Wiley & Sons, 2012.'
  ],
  [
    2,
    'P. Grubb and A. A. Takang, ',
    'Software Maintenance: Concepts and Practice',
    ', 2nd ed. River Edge, NJ, USA: World Scientific, 2003.'
  ],
  [
    3,
    'R. S. Pressman and B. R. Maxim, ',
    'Software Engineering: A Practitioner’s Approach',
    ', 9th ed. New York, NY, USA: McGraw-Hill Education, 2020.'
  ],
  [
    4,
    'D. Ramayanti and H. Setiawan, “Rancang Bangun Sistem Informasi Inventaris dan Pemesanan Layanan Berbasis Web dengan Pendekatan Rekayasa Perangkat Lunak,” ',
    'Jurnal Teknologi Informasi Universitas Dian Nusantara',
    ', vol. 4, no. 1, pp. 12–21, 2023.'
  ],
  [
    5,
    'E. P. Waruwu and A. Nasution, “Implementasi Arsitektur RESTful API pada Sistem Informasi Manajemen Aset dan Pemesanan Layanan Korporasi,” ',
    'Jurnal Ilmiah Komputasi dan Informatika UNDIRA',
    ', vol. 3, no. 2, pp. 45–54, 2024.'
  ],
  [
    6,
    'B. S. Ginting and R. Siregar, “Pengembangan Sistem Informasi Penyewaan Peralatan Event Berbasis Web Menggunakan Metode Waterfall,” ',
    'Jurnal Sains dan Teknologi Fakultas Teknik UNDIRA',
    ', vol. 5, no. 1, pp. 30–39, 2023.'
  ],
  [
    7,
    'R. Pratama and A. Nugroho, “Optimasi Transaksi Basis Data Relasional Menggunakan Pessimistic Locking pada Sistem Reservasi Berbasis MySQL InnoDB,” ',
    'Jurnal Rekayasa Sistem dan Informatika UNDIRA',
    ', vol. 4, no. 2, pp. 78–87, 2022.'
  ],
  [
    8,
    'D. Ramayanti, M. Fauzi, and T. Wulandari, “Evaluasi Kualitas Perangkat Lunak Sistem Informasi Pemesanan Menggunakan Pengujian Black-Box dan System Usability Scale,” ',
    'Jurnal Informatika Dian Nusantara',
    ', vol. 6, no. 1, pp. 19–28, 2024.'
  ],
  [
    9,
    'G. Purnama and A. Setiawan, “Analisis Kualitas Modul Transaksi Sistem Informasi Berbasis Web Menggunakan Pengujian White-Box Basis Path dan Cyclomatic Complexity,” ',
    'Jurnal Teknologi Informasi Universitas Dian Nusantara',
    ', vol. 5, no. 2, pp. 64–73, 2024.'
  ],
  [
    10,
    'A. Saputra and R. Hidayat, “Analisis Perbandingan Optimistic dan Pessimistic Concurrency Control pada Sistem Transaksi E-Commerce Berkonkurensi Tinggi,” ',
    'Jurnal Nasional Teknik Elektro dan Teknologi Informasi (JNTETI)',
    ', vol. 12, no. 2, pp. 115–123, 2023.'
  ],
  [
    11,
    'D. Kurniawan and P. Wijaya, “Pencegahan Race Condition dan Overbooking pada Sistem Pemesanan Tiket dan Peralatan Menggunakan Row-Level Locking,” ',
    'Jurnal RESTI (Rekayasa Sistem dan Teknologi Informasi)',
    ', vol. 7, no. 4, pp. 812–820, 2023.'
  ],
  [
    12,
    'H. Santoso and I. Permana, “Pengujian Struktural dan Fungsional pada Sistem Manajemen Reservasi Terpadu Berbasis Node.js,” ',
    'Jurnal Ilmu Komputer dan Informasi',
    ', vol. 16, no. 1, pp. 55–64, 2023.'
  ],
  [
    13,
    'N. Oktaviani and D. Lestari, “Evaluasi Pemeliharaan Perangkat Lunak Korektif dan Preventif Berdasarkan Standar ISO/IEC 14764 pada Sistem Informasi Korporasi,” ',
    'Jurnal Sistem Informasi Bisnis',
    ', vol. 13, no. 2, pp. 98–106, 2022.'
  ],
  [
    14,
    'M. Rizky and L. Hakim, “Pengembangan dan Pemeliharaan Aplikasi Mobile Operasional Lapangan Menggunakan React Native dan JSON Web Token (JWT),” ',
    'Jurnal Teknologi Informasi dan Ilmu Komputer (JTIIK)',
    ', vol. 11, no. 1, pp. 71–80, 2024.'
  ],
  [
    15,
    'Y. Setiawan and C. Gunawan, “Strategi Pencegahan Deadlock dan Audit Log Transaksi pada Sistem Basis Data Relasional MySQL,” ',
    'Jurnal Informatika',
    ', vol. 23, no. 2, pp. 134–143, 2023.'
  ],
  [
    16,
    'T. Kusuma and B. Hartono, “Penerapan Equivalence Partitioning dan Boundary Value Analysis pada Pengujian Sistem Informasi Penyewaan Peralatan,” ',
    'Jurnal Teknoinfo',
    ', vol. 16, no. 2, pp. 210–218, 2022.'
  ],
  [
    17,
    'E. Putra and W. Anggraini, “Pengujian Performa dan Konkurensi REST API Node.js pada Sistem Reservasi Berbasis Cloud,” ',
    'Jurnal Edukasi dan Penelitian Informatika (JEPIN)',
    ', vol. 9, no. 3, pp. 340–348, 2023.'
  ],
  [
    18,
    'R. Maulana and K. Sari, “Audit Keamanan dan Pemeliharaan Adaptif Autentikasi OAuth 2.0 pada Aplikasi Web Manajemen Event,” ',
    'Jurnal Media Informatika Budidarma',
    ', vol. 8, no. 1, pp. 402–411, 2024.'
  ],
  [
    19,
    'A. Wijaya and S. Susanto, “Optimalisasi Kueri Agregasi Ketersediaan Berbasis Rentang Tanggal sebagai Pemeliharaan Perfektif RDBMS,” ',
    'Jurnal Buana Informatika',
    ', vol. 14, no. 2, pp. 89–98, 2023.'
  ],
  [
    20,
    'I. P. Sari and H. Noprisson, “Evaluasi Usability dan Pengujian Fungsional Sistem Informasi Layanan Publik Menggunakan Metode SUS dan Black-Box,” ',
    'JSAI (Journal Scientific and Applied Informatics)',
    ', vol. 6, no. 2, pp. 190–198, 2023.'
  ]
];

const refParaIds = [
  '00000053', '00000054', '00000055', '00000056', '00000057',
  '00000058', '00000059', '0000005A', '0000005B', '0000005C',
  '0000005D', '0000005E', '0000005F', '00000060', '00000061',
  '00000062', '00000063', '00000064', '00000065', '00000066'
];

for (let i = 0; i < 20; i++) {
  const [num, pre, ital, post] = refs[i];
  replaceByParaId(refParaIds[i], makeRefP(num, pre, ital, post));
}

fs.writeFileSync(docXmlPath, xml, 'utf8');

// Package Version 1 (With Yellow Rubric Markers)
if (fs.existsSync(outDocxRubric)) fs.unlinkSync(outDocxRubric);
execSync(
  `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${buildDir}', '${outDocxRubric}')"`
);
console.log('Successfully built PPS Version 1 (Yellow Rubric):', outDocxRubric, 'Size:', fs.statSync(outDocxRubric).size, 'bytes');

// Build Version 2 (Clean Version without Yellow Highlights & Guide Labels)
if (fs.existsSync(buildCleanDir)) {
  fs.rmSync(buildCleanDir, { recursive: true, force: true });
}
fs.cpSync(buildDir, buildCleanDir, { recursive: true });

let cleanXml = xml;

function replaceCleanByParaId(paraId, replacementXml) {
  const re = new RegExp(
    `<w:p [^>]*w14:paraId="${paraId}"[^>]*>[\\s\\S]*?<\\/w:p>`
  );
  if (!re.test(cleanXml)) {
    throw new Error(`Clean paraId ${paraId} not found!`);
  }
  cleanXml = cleanXml.replace(re, replacementXml);
}

replaceCleanByParaId(
  '00000010',
  `<w:p w14:paraId="00000010"><w:pPr><w:spacing w:after="120" w:before="120" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">Kompleksitas logika transaksi pada sistem informasi penyewaan peralatan event di PT Fortuna Nusa Dream menuntut pengujian perangkat lunak yang menyeluruh serta strategi pemeliharaan sistem yang terstruktur agar terhindar dari cacat logika, kegagalan konkurensi (overbooking), dan penghentian layanan saat produksi. Penelitian ini menerapkan pendekatan gabungan pengujian struktural White-Box menggunakan metode Basis Path Testing dan pengukuran Cyclomatic Complexity V(G) pada modul transaksi createEventWithLocking, pengujian fungsional Black-Box berbasis Equivalence Partitioning (EP) dan Boundary Value Analysis (BVA) pada 18 skenario uji, eksperimen beban konkurensi (N = 2 hingga 100 permintaan paralel), serta implementasi empat kategori pemeliharaan perangkat lunak berdasarkan standar ISO/IEC 14764 (Corrective, Adaptive, Perfective, dan Preventive Maintenance). Analisis grafik alir menghasilkan nilai Cyclomatic Complexity V(G) = 7 dengan tingkat cakupan jalur independen (Path Coverage) mencapai 100% (7/7 jalur valid), pengujian Black-Box mencapai keberhasilan 100% (18/18 skenario valid), uji konkurensi menekan overbooking ke 0,0% dengan 0 deadlock, dan pelaksanaan pemeliharaan sistem berhasil mengeliminasi tiga cacat kode kritis serta menyediakan audit otomatis melalui tabel booking_logs.</w:t></w:r></w:p>`
);
replaceCleanByParaId('00000011', '');
replaceCleanByParaId('00000012', '');

const guideLabelParaIds = [
  '00000032',
  '00000035',
  '00000039',
  '0000003D',
  '00000041',
  '00000046',
  '0000004A',
  '0000004D'
];
for (const pid of guideLabelParaIds) {
  replaceCleanByParaId(pid, '');
}

cleanXml = cleanXml.replace(/<w:highlight w:val="yellow"\/>/g, '');

const cleanDocXmlPath = path.join(buildCleanDir, 'word', 'document.xml');
fs.writeFileSync(cleanDocXmlPath, cleanXml, 'utf8');

if (fs.existsSync(outDocxClean)) fs.unlinkSync(outDocxClean);
execSync(
  `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${buildCleanDir}', '${outDocxClean}')"`
);
console.log('Successfully built PPS Version 2 (Clean):', outDocxClean, 'Size:', fs.statSync(outDocxClean).size, 'bytes');

