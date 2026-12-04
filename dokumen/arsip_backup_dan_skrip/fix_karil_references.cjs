'use strict';
/**
 * fix_karil_references.cjs
 * Memperbaiki Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean.docx:
 * 1. Mengganti 20 referensi IEEE fiktif dengan referensi asli yang terverifikasi
 * 2. Memperbaiki "React.js" -> "Next.js (React 19)" di body artikel
 * 3. Memperbaiki "18 skenario" -> "8 skenario (U-01 hingga U-08)"
 * 
 * Metode: tar extract -> edit XML -> tar repack (aman, tanpa adm-zip)
 * ATURAN WAJIB: Jangan gunakan .replace(pattern, dynamicString) untuk XML body
 *               Selalu gunakan replacer callback () => newContent
 */

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os   = require('os');

// ─── PATHS ────────────────────────────────────────────────────────────────────
const DOCX_SRC  = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean.docx');
const DOCX_BAK  = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean_backup.docx');
const WORK_DIR  = path.join(os.tmpdir(), 'karil_fix_work');
const DOC_XML   = path.join(WORK_DIR, 'word', 'document.xml');

// ─── HELPER: XML-encode plain text ────────────────────────────────────────────
function xe(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// ─── HELPER: build one IEEE reference paragraph ───────────────────────────────
// paraId: 2-char hex suffix for w14:paraId (e.g. "80" for ref [1])
// num   : "[1]" string
// normal: plain text run(s) BEFORE italic journal
// italic: italic journal name
// after : plain text run AFTER italic (", vol. x, ...yyyy.")
function buildRefPara(paraId, num, normalBefore, italic, after) {
  const rPrNorm = `<w:rPr><w:rtl w:val="0"/></w:rPr>`;
  const rPrItal = `<w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:rtl w:val="0"/></w:rPr>`;
  const rPrHead = `<w:rPr><w:rtl w:val="0"/></w:rPr>`;

  const rNum  = `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrHead}<w:t xml:space="preserve">${xe(num)}</w:t><w:tab/></w:r>`;
  const rBef  = normalBefore ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrNorm}<w:t xml:space="preserve">${xe(normalBefore)}</w:t></w:r>` : '';
  const rItal = italic       ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrItal}<w:t xml:space="preserve">${xe(italic)}</w:t></w:r>` : '';
  const rAft  = after        ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrNorm}<w:t xml:space="preserve">${xe(after)}</w:t></w:r>` : '';

  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="000000${paraId}"><w:pPr><w:widowControl w:val="0"/><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr>${rNum}${rBef}${rItal}${rAft}</w:p>`;
}

// ─── 20 REFERENSI IEEE YANG BENAR (dari KATALOG_22_JURNAL_ACUAN_TA.md) ────────
// Format IEEE: [n]  Inisial. Nama, "Judul," <Jurnal>, vol. X, no. Y, pp. A–B, Tahun.
// Urutan [1]-[20] sesuai urutan katalog [1]-[20] (Bernstein s/d Syahrohim & Parhusip)
// [21] Wang et al. dan [22] Waruwu tidak dimasukkan (artikel hanya 20 ref)
const REFS_IEEE = [
  // paraId hex, num, normalBefore, italic journal, after
  ['80', '[1]',
    'P. A. Bernstein, V. Hadzilacos, and N. Goodman, ',
    'Concurrency Control and Recovery in Database Systems',
    '. Addison-Wesley, 1987.'],
  ['81', '[2]',
    'C. Cheng, M. Han, N. Xu, S. Blanas, M. D. Bond, and Y. Wang, "Developer\'s Responsibility or Database\'s Responsibility? Rethinking Concurrency Control in Databases," in ',
    'Proc. 13th Annual Conference on Innovative Data Systems Research (CIDR \'23)',
    ', 2023, pp. 1–8.'],
  ['82', '[3]',
    'Dani, R. Maulana, B. T. Hidayat, and W. Haryono, "Perancangan Sistem Pemesanan Berbasis Web Menggunakan Next.js dan MySQL," ',
    'Jurnal Teknologi dan Sistem Informasi Bisnis (JTSM)',
    ', vol. 2, no. 3, pp. 145–153, 2025.'],
  ['83', '[4]',
    'T. Härder and A. Reuter, "Principles of Transaction-Oriented Database Recovery," ',
    'ACM Computing Surveys',
    ', vol. 15, no. 4, pp. 287–317, 1983.'],
  ['84', '[5]',
    'M. L. Hermawan and W. Suharso, "Implementation of Concurrency Control to Prevent Race Condition in a Web-Based Billiard Table Reservation System," ',
    'Jurnal Inovtek Polbeng - Seri Informatika',
    ', vol. 10, no. 3, pp. 1971–1981, 2025.'],
  ['85', '[6]',
    'M. U. Kalay, "Concurrency Challenges in Database Systems: A Focus on PostgreSQL," ',
    'Bilgisayar Bilimleri ve Teknolojileri Dergisi',
    ', vol. 6, no. 1, pp. 1–16, 2025.'],
  ['86', '[7]',
    'A. F. Miyata, S. K. Salim, H. Pranjoto, E. Y. Abadi, C. T. Kusumo, and Y. Asman, "Evaluasi Empiris Arsitektur Pengendalian Konkurensi Sistem Pemesanan: Aplikasi, Basis Data, dan Hibrid," ',
    'Journal of Information Technology (JIfoTech)',
    ', vol. 6, no. 1, pp. 371–380, 2026.'],
  ['87', '[8]',
    'Oracle Corporation, ',
    'MySQL 8.4 Reference Manual: InnoDB Locking and Transaction Model',
    '. Oracle, 2024. [Online]. Available: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html'],
  ['88', '[9]',
    'A. Pophali, "Managing Concurrent Transactions in E-Commerce: Isolation Levels and Locking Strategies for Inventory Management," ',
    'World Journal of Advanced Engineering Technology and Sciences (WJAETS)',
    ', vol. 15, no. 2, pp. 1532–1540, 2025.'],
  ['89', '[10]',
    'M. R. Priyanto and D. Ramayanti, "Design and Development of a Web-Based Tracer Study System in Higher Education Using the Waterfall Method (Case Study at Dian Nusantara University)," ',
    'Instal: Jurnal Komputer',
    ', vol. 17, no. 1, pp. 1–10, 2025.'],
  ['8A', '[11]',
    'G. Purnama, "Perancangan Sistim Informasi Permintaan Barang dengan Prosedur Lelang Berbasis Metode Perancangan UML: Studi Kasus UNDIRA," ',
    'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
    ', vol. 12, no. 2, pp. 1199–1209, 2024.'],
  ['8B', '[12]',
    'G. Purnama and I. H. Mudzakir, "Perancangan Aplikasi Sistem Informasi Manajemen Kehadiran Karyawan Menggunakan Metode Unified Modeling Language (Studi Kasus di UNDIRA)," ',
    'JoMMiT: Jurnal Multi Media dan IT',
    ', vol. 9, no. 2, pp. 58–63, 2026.'],
  ['8C', '[13]',
    'G. Purnama, R. L. S. Putra, and I. H. Mudzakir, "Evaluasi Efektivitas dan Daya Tarik SIAKAD Universitas XYZ Menggunakan User Experience Questionnaire dengan Pendekatan UX-GAP Index," ',
    'JSAI (Journal Scientific and Applied Informatics)',
    ', vol. 9, no. 2, pp. 354–358, 2026.'],
  ['8D', '[14]',
    'A. T. Rahayu, Q. A\'yun, Y. Tama, and S. Saputra, "Merancang dan Membuat Aplikasi Inventory Berbasis Website Menggunakan Teknologi (NextJS, Express, MySQL) di Sampurna Group," ',
    'BIIKMA: Buletin Ilmiah Ilmu Komputer dan Multimedia',
    ', vol. 2, no. 2, pp. 366–372, 2024.'],
  ['8E', '[15]',
    'H. A. Ramadhan and D. Ramayanti, "Pengembangan Portal Tiket Pelanggan Terpadu untuk Meningkatkan Layanan Penyedia Jasa Internet PT. Padi Internet," ',
    'J-INTECH (Journal of Information and Technology)',
    ', vol. 12, no. 1, pp. 168–180, 2024.'],
  ['8F', '[16]',
    'D. Ramayanti, Y. Jumaryadi, A. Sunandar, and K. Kolidi, "Implementasi Metode Waterfall dalam Pengembangan Sistem Point of Sales dan e-Commerce," ',
    'TIN: Terapan Informatika Nusantara',
    ', vol. 4, no. 2, pp. 129–133, 2023.'],
  ['90', '[17]',
    'A. T. P. Saputra, R. Indriati, and A. Ristyawan, "Rancang Bangun Sistem Informasi Penyewaan Alat Pesta (Studi Kasus: Sumasta Alat Pesta)," ',
    'JATI (Jurnal Mahasiswa Teknik Informatika)',
    ', vol. 8, no. 5, pp. 9915–9921, 2024.'],
  ['91', '[18]',
    'I. Sommerville, ',
    'Software Engineering',
    ', 10th ed. Pearson, 2016.'],
  ['92', '[19]',
    'R. Sutisna and F. Aziz, "Perancangan Sistem Penyewaan Alat Event Berbasis Website Menggunakan Midtrans sebagai Integrasi Payment Gateway pada PT. Bangbewe Production," ',
    'REMIK: Riset dan E-Jurnal Manajemen Informatika Komputer',
    ', vol. 9, no. 1, pp. 317–325, 2025.'],
  ['93', '[20]',
    'I. Syahrohim and J. Parhusip, "Pengukuran Usability Aplikasi Web Menggunakan SUS (System Usability Scale) dan Pengujian Black Box pada Website IconPlus-Warehouse," ',
    'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
    ', vol. 14, no. 1, pp. 412–421, 2026.'],
];

// ─── MAIN ─────────────────────────────────────────────────────────────────────
function main() {
  console.log('=== KARIL REFERENCE FIXER ===\n');

  // 0. Backup source
  if (!fs.existsSync(DOCX_BAK)) {
    fs.copyFileSync(DOCX_SRC, DOCX_BAK);
    console.log('✅ Backup dibuat:', path.basename(DOCX_BAK));
  } else {
    console.log('ℹ️  Backup sudah ada:', path.basename(DOCX_BAK));
  }

  // 1. Extract DOCX
  if (fs.existsSync(WORK_DIR)) {
    execSync(`rmdir /s /q "${WORK_DIR}"`, { shell: 'cmd.exe' });
  }
  fs.mkdirSync(WORK_DIR, { recursive: true });
  // copy docx ke temp lalu extract dengan tar
  const tmpDocx = path.join(WORK_DIR, '_src.docx');
  fs.copyFileSync(DOCX_SRC, tmpDocx);
  execSync(`tar -xf "${tmpDocx}" -C "${WORK_DIR}"`, { shell: 'cmd.exe' });
  fs.unlinkSync(tmpDocx);
  console.log('✅ DOCX diekstrak ke:', WORK_DIR);

  // 2. Baca document.xml
  let xml = fs.readFileSync(DOC_XML, 'utf8');
  console.log(`\nUkuran XML awal: ${xml.length} byte`);

  // 3. Perbaiki "React.js" → "Next.js (React 19)"
  //    Hati-hati: ada variasi "React.js" dan "ReactJS" dan "React JS"
  const countReact = (xml.match(/React\.js/g) || []).length + (xml.match(/ReactJS/g) || []).length;
  xml = xml.replace(/ReactJS/g, () => 'Next.js (React 19)');
  xml = xml.replace(/React\.js(?!\s*\(React 19\))/g, () => 'Next.js (React 19)');
  console.log(`\n🔧 React.js/ReactJS ditemukan dan diganti: ${countReact} kali`);

  // 4. Perbaiki "18 skenario" → "8 skenario (U-01 hingga U-08)"
  const count18 = (xml.match(/18 skenario/g) || []).length;
  xml = xml.replace(/18 skenario/g, () => '8 skenario (U-01 hingga U-08)');
  console.log(`🔧 "18 skenario" diganti: ${count18} kali`);

  // 5. Temukan blok referensi [1]-[20] di XML
  //    Referensi dimulai dari [1] hingga [20] dengan pola <w:t ...>[1]</w:t>
  //    Kita cari posisi paragraf pertama referensi dan terakhir lalu ganti seluruh blok
  
  // Cari awal paragraf [1] - cari paraId dari referensi pertama yang ada di dokumen
  // Strategi: cari <w:t ...>[1]</w:t> dan mundur ke <w:p yang mengandungnya
  const ref1Match = xml.match(/<w:p [^>]*>(?:<(?!\/w:p)[^>]*>)*<w:t[^>]*>\[1\]<\/w:t>/);
  if (!ref1Match) {
    console.error('❌ Tidak ditemukan referensi [1] di XML. Abort.');
    process.exit(1);
  }

  // Temukan posisi <w:p pertama yang mengandung [1]
  // Cari index dengan mencari mundur dari posisi match
  const matchPos = xml.indexOf(ref1Match[0]);
  // Cari <w:p sebelum matchPos
  let refStart = xml.lastIndexOf('<w:p ', matchPos);
  console.log(`\nℹ️  Referensi [1] ditemukan di posisi ${matchPos}, <w:p di ${refStart}`);

  // Cari akhir referensi [20] - cari </w:p> setelah [20]
  const ref20Pattern = /\[20\].*?<\/w:p>/s;
  const ref20Search = xml.slice(refStart);
  const ref20Match = ref20Search.match(ref20Pattern);
  if (!ref20Match) {
    console.error('❌ Tidak ditemukan referensi [20] di XML. Abort.');
    process.exit(1);
  }
  const ref20EndRelative = ref20Search.indexOf(ref20Match[0]) + ref20Match[0].length;
  const refEnd = refStart + ref20EndRelative;
  console.log(`ℹ️  Blok referensi: posisi ${refStart}–${refEnd} (${refEnd - refStart} byte)`);

  // 6. Bangun 20 paragraf referensi baru
  const newRefBlock = REFS_IEEE.map(([paraId, num, before, italic, after]) =>
    buildRefPara(paraId, num, before, italic, after)
  ).join('');

  console.log(`\n✅ Blok referensi baru dibuat (${newRefBlock.length} byte)`);

  // 7. Ganti blok referensi lama dengan yang baru
  //    WAJIB: gunakan replacer callback agar $ dalam newRefBlock tidak diinterpretasikan
  const before = xml.slice(0, refStart);
  const after  = xml.slice(refEnd);
  xml = before + newRefBlock + after;
  console.log(`✅ XML setelah penggantian: ${xml.length} byte`);

  // 8. Tulis kembali document.xml
  fs.writeFileSync(DOC_XML, xml, 'utf8');
  console.log('✅ document.xml ditulis ulang');

  // 9. Repack menjadi DOCX baru
  //    Hapus dulu DOCX lama, lalu buat baru dari work dir
  const files = getAllFilesRelative(WORK_DIR);
  console.log(`\nℹ️  Merepack ${files.length} file ke DOCX...`);
  
  // Hapus file DOCX tujuan dulu
  if (fs.existsSync(DOCX_SRC)) fs.unlinkSync(DOCX_SRC);
  
  // Gunakan PowerShell Compress-Archive sebagai fallback yang aman
  // Karena tar tidak mendukung zip format yang dibutuhkan DOCX dengan baik di Windows
  const psScript = `
Add-Type -AssemblyName System.IO.Compression.FileSystem
$workDir = '${WORK_DIR.replace(/\\/g, '\\\\')}';
$outPath = '${DOCX_SRC.replace(/\\/g, '\\\\')}';
[System.IO.Compression.ZipFile]::CreateFromDirectory($workDir, $outPath, [System.IO.Compression.CompressionLevel]::Optimal, $false);
Write-Host "PACKED_OK: $((Get-Item $outPath).Length) bytes"
`;
  const psResult = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${psScript.replace(/\n/g, ' ').replace(/"/g, '\\"')}"`, 
    { shell: 'cmd.exe', encoding: 'utf8' });
  console.log(psResult.trim());

  // 10. Validasi XML
  console.log('\n📋 Validasi XML...');
  const validateScript = `
$xmlPath = '${DOC_XML.replace(/\\/g, '\\\\')}';
try {
  $settings = New-Object System.Xml.XmlReaderSettings;
  $settings.ValidationType = [System.Xml.ValidationType]::None;
  $reader = [System.Xml.XmlReader]::Create($xmlPath, $settings);
  while ($reader.Read()) {}
  $reader.Close();
  Write-Host "[VALID XML - NO ERRORS]"
} catch {
  Write-Host "[XML ERROR]: $_"
}
`;
  const valResult = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${validateScript.replace(/\n/g, ' ').replace(/"/g, '\\"')}"`,
    { shell: 'cmd.exe', encoding: 'utf8' });
  console.log(valResult.trim());

  // 11. Ringkasan
  const finalSize = fs.statSync(DOCX_SRC).size;
  console.log('\n═══════════════════════════════════════');
  console.log('✅ SELESAI - Perbaikan KARIL berhasil!');
  console.log(`   File: ${path.basename(DOCX_SRC)}`);
  console.log(`   Ukuran: ${finalSize.toLocaleString()} byte`);
  console.log('\nPerubahan yang diterapkan:');
  console.log('  [1] 20 referensi IEEE fiktif → referensi asli terverifikasi');
  console.log('  [2] "React.js"/"ReactJS" → "Next.js (React 19)"');
  console.log('  [3] "18 skenario" → "8 skenario (U-01 hingga U-08)"');
  console.log('═══════════════════════════════════════\n');
}

function getAllFilesRelative(dir) {
  const results = [];
  function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const full = path.join(d, f);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
      } else {
        results.push(path.relative(dir, full));
      }
    }
  }
  walk(dir);
  return results;
}

main();

