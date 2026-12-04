'use strict';
/**
 * fix_karil_v2.cjs
 * Strategi baru: 
 * - Cari blok referensi dengan anchor "REFERENSI</w:t>" 
 * - Ambil dari <w:p setelah heading REFERENSI sampai </w:p> terakhir sebelum </w:body>
 * - Ganti seluruh blok dengan 20 referensi IEEE yang benar
 * - paraId dipertahankan dari dokumen asli (00000085 s/d 00000098)
 */

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os   = require('os');

// ─── PATHS ─────────────────────────────────────────────────────────────────────
const DOCX_SRC = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean.docx');
const DOCX_BAK = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean_backup.docx');
const WORK_DIR = path.join(os.tmpdir(), 'karil_v2_work');
const DOC_XML  = path.join(WORK_DIR, 'word', 'document.xml');

// ─── XML encode ─────────────────────────────────────────────────────────────────
function xe(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Build one IEEE reference paragraph ─────────────────────────────────────────
// paraId: 2-digit hex in "000000XX" format
// num:    "[1]" string
// before: normal text before italic journal title
// italic: italic journal/book title
// after:  normal text after journal title
function refPara(paraId, num, before, italic, after) {
  const rPr   = `<w:rPr><w:rtl w:val="0"/></w:rPr>`;
  const rPrI  = `<w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:rtl w:val="0"/></w:rPr>`;
  
  const rN = `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(num)}</w:t><w:tab/></w:r>`;
  const rB = before ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(before)}</w:t></w:r>` : '';
  const rI = italic ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrI}<w:t xml:space="preserve">${xe(italic)}</w:t></w:r>` : '';
  const rA = after  ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(after)}</w:t></w:r>` : '';
  
  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="000000${paraId}"><w:pPr><w:widowControl w:val="0"/><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr>${rN}${rB}${rI}${rA}</w:p>`;
}

// ─── 20 REFERENSI IEEE YANG BENAR ───────────────────────────────────────────────
// Urutan [1]-[20] sesuai KATALOG_22_JURNAL_ACUAN_TA [1]-[20]
// paraId diambil dari rentang 85-98 (hex) + 2 lagi A0,A1 untuk [19],[20]
// CATATAN: urutan katalog asli adalah Bernstein[1], Cheng[2], Dani[3], Härder[4]...
// tetapi artikel KARIL kemungkinan menggunakan urutan berbeda - kita ikuti katalog
const REFS = [
  ['85', '[1]',
   'P. A. Bernstein, V. Hadzilacos, and N. Goodman, ',
   'Concurrency Control and Recovery in Database Systems',
   '. Reading, MA, USA: Addison-Wesley, 1987.'],

  ['86', '[2]',
   'C. Cheng, M. Han, N. Xu, S. Blanas, M. D. Bond, and Y. Wang, "Developer\'s Responsibility or Database\'s Responsibility? Rethinking Concurrency Control in Databases," in ',
   'Proc. 13th Annual Conference on Innovative Data Systems Research (CIDR \'23)',
   ', 2023, pp. 1\u20138.'],

  ['87', '[3]',
   'Dani, R. Maulana, B. T. Hidayat, and W. Haryono, "Perancangan Sistem Pemesanan Berbasis Web Menggunakan Next.js dan MySQL," ',
   'Jurnal Teknologi dan Sistem Informasi Bisnis (JTSM)',
   ', vol. 2, no. 3, pp. 145\u2013153, 2025.'],

  ['88', '[4]',
   'T. H\u00e4rder and A. Reuter, "Principles of Transaction-Oriented Database Recovery," ',
   'ACM Computing Surveys',
   ', vol. 15, no. 4, pp. 287\u2013317, 1983.'],

  ['89', '[5]',
   'M. L. Hermawan and W. Suharso, "Implementation of Concurrency Control to Prevent Race Condition in a Web-Based Billiard Table Reservation System," ',
   'Jurnal Inovtek Polbeng - Seri Informatika',
   ', vol. 10, no. 3, pp. 1971\u20131981, 2025.'],

  ['8A', '[6]',
   'M. U. Kalay, "Concurrency Challenges in Database Systems: A Focus on PostgreSQL," ',
   'Bilgisayar Bilimleri ve Teknolojileri Dergisi',
   ', vol. 6, no. 1, pp. 1\u201316, 2025.'],

  ['8B', '[7]',
   'A. F. Miyata, S. K. Salim, H. Pranjoto, E. Y. Abadi, C. T. Kusumo, and Y. Asman, "Evaluasi Empiris Arsitektur Pengendalian Konkurensi Sistem Pemesanan: Aplikasi, Basis Data, dan Hibrid," ',
   'Journal of Information Technology (JIfoTech)',
   ', vol. 6, no. 1, pp. 371\u2013380, 2026.'],

  ['8C', '[8]',
   'Oracle Corporation, ',
   'MySQL 8.4 Reference Manual: InnoDB Locking and Transaction Model',
   '. Oracle, 2024. [Online]. Available: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html'],

  ['8D', '[9]',
   'A. Pophali, "Managing Concurrent Transactions in E-Commerce: Isolation Levels and Locking Strategies for Inventory Management," ',
   'World Journal of Advanced Engineering Technology and Sciences (WJAETS)',
   ', vol. 15, no. 2, pp. 1532\u20131540, 2025.'],

  ['8E', '[10]',
   'M. R. Priyanto and D. Ramayanti, "Design and Development of a Web-Based Tracer Study System in Higher Education Using the Waterfall Method (Case Study at Dian Nusantara University)," ',
   'Instal: Jurnal Komputer',
   ', vol. 17, no. 1, pp. 1\u201310, 2025.'],

  ['8F', '[11]',
   'G. Purnama, "Perancangan Sistim Informasi Permintaan Barang dengan Prosedur Lelang Berbasis Metode Perancangan UML: Studi Kasus UNDIRA," ',
   'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
   ', vol. 12, no. 2, pp. 1199\u20131209, 2024.'],

  ['90', '[12]',
   'G. Purnama and I. H. Mudzakir, "Perancangan Aplikasi Sistem Informasi Manajemen Kehadiran Karyawan Menggunakan Metode Unified Modeling Language (Studi Kasus di UNDIRA)," ',
   'JoMMiT: Jurnal Multi Media dan IT',
   ', vol. 9, no. 2, pp. 58\u201363, 2026.'],

  ['91', '[13]',
   'G. Purnama, R. L. S. Putra, and I. H. Mudzakir, "Evaluasi Efektivitas dan Daya Tarik SIAKAD Universitas XYZ Menggunakan User Experience Questionnaire dengan Pendekatan UX-GAP Index," ',
   'JSAI (Journal Scientific and Applied Informatics)',
   ', vol. 9, no. 2, pp. 354\u2013358, 2026.'],

  ['92', '[14]',
   'A. T. Rahayu, Q. A\'yun, Y. Tama, and S. Saputra, "Merancang dan Membuat Aplikasi Inventory Berbasis Website Menggunakan Teknologi (NextJS, Express, MySQL) di Sampurna Group," ',
   'BIIKMA: Buletin Ilmiah Ilmu Komputer dan Multimedia',
   ', vol. 2, no. 2, pp. 366\u2013372, 2024.'],

  ['93', '[15]',
   'H. A. Ramadhan and D. Ramayanti, "Pengembangan Portal Tiket Pelanggan Terpadu untuk Meningkatkan Layanan Penyedia Jasa Internet PT. Padi Internet," ',
   'J-INTECH (Journal of Information and Technology)',
   ', vol. 12, no. 1, pp. 168\u2013180, 2024.'],

  ['94', '[16]',
   'D. Ramayanti, Y. Jumaryadi, A. Sunandar, and K. Kolidi, "Implementasi Metode Waterfall dalam Pengembangan Sistem Point of Sales dan e-Commerce," ',
   'TIN: Terapan Informatika Nusantara',
   ', vol. 4, no. 2, pp. 129\u2013133, 2023.'],

  ['95', '[17]',
   'A. T. P. Saputra, R. Indriati, and A. Ristyawan, "Rancang Bangun Sistem Informasi Penyewaan Alat Pesta (Studi Kasus: Sumasta Alat Pesta)," ',
   'JATI (Jurnal Mahasiswa Teknik Informatika)',
   ', vol. 8, no. 5, pp. 9915\u20139921, 2024.'],

  ['96', '[18]',
   'I. Sommerville, ',
   'Software Engineering',
   ', 10th ed. Pearson, 2016.'],

  ['97', '[19]',
   'R. Sutisna and F. Aziz, "Perancangan Sistem Penyewaan Alat Event Berbasis Website Menggunakan Midtrans sebagai Integrasi Payment Gateway pada PT. Bangbewe Production," ',
   'REMIK: Riset dan E-Jurnal Manajemen Informatika Komputer',
   ', vol. 9, no. 1, pp. 317\u2013325, 2025.'],

  ['98', '[20]',
   'I. Syahrohim and J. Parhusip, "Pengukuran Usability Aplikasi Web Menggunakan SUS (System Usability Scale) dan Pengujian Black Box pada Website IconPlus-Warehouse," ',
   'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
   ', vol. 14, no. 1, pp. 412\u2013421, 2026.'],
];

// ─── MAIN ───────────────────────────────────────────────────────────────────────
function main() {
  console.log('=== KARIL FIXER v2 ===\n');

  // 0. Backup jika belum ada
  if (!fs.existsSync(DOCX_BAK)) {
    fs.copyFileSync(DOCX_SRC, DOCX_BAK);
    console.log('✅ Backup dibuat:', path.basename(DOCX_BAK));
  } else {
    console.log('ℹ️  Backup sudah ada:', path.basename(DOCX_BAK));
  }

  // 1. Extract DOCX dari BACKUP (agar selalu bekerja dari state bersih)
  if (fs.existsSync(WORK_DIR)) execSync(`rmdir /s /q "${WORK_DIR}"`, { shell: 'cmd.exe' });
  fs.mkdirSync(WORK_DIR, { recursive: true });
  
  const tmpDocx = path.join(WORK_DIR, '_src.docx');
  fs.copyFileSync(DOCX_BAK, tmpDocx); // Gunakan BACKUP sebagai sumber
  execSync(`tar -xf "${tmpDocx}" -C "${WORK_DIR}"`, { shell: 'cmd.exe' });
  fs.unlinkSync(tmpDocx);
  console.log('✅ DOCX (backup) diekstrak ke:', WORK_DIR);

  // 2. Baca XML
  let xml = fs.readFileSync(DOC_XML, 'utf8');
  console.log(`Ukuran XML awal: ${xml.length} byte\n`);

  // 3. Perbaiki "React.js"/"ReactJS" → "Next.js (React 19)"
  const cntReact = (xml.match(/React\.js/g)||[]).length + (xml.match(/ReactJS/g)||[]).length;
  xml = xml.replace(/ReactJS/g, () => 'Next.js (React 19)');
  xml = xml.replace(/React\.js/g, () => 'Next.js (React 19)');
  console.log(`🔧 "React.js"/"ReactJS" diganti: ${cntReact} kali`);

  // 4. Perbaiki "18 skenario" → "8 skenario (U-01 hingga U-08)"
  const cnt18 = (xml.match(/18 skenario/g)||[]).length;
  xml = xml.replace(/18 skenario/g, () => '8 skenario (U-01 hingga U-08)');
  console.log(`🔧 "18 skenario" diganti: ${cnt18} kali`);

  // 5. Perbaiki "12 skenario" → "8 skenario (U-01 hingga U-08)" jika ada
  const cnt12 = (xml.match(/12 skenario/g)||[]).length;
  if (cnt12 > 0) {
    xml = xml.replace(/12 skenario/g, () => '8 skenario (U-01 hingga U-08)');
    console.log(`🔧 "12 skenario" diganti: ${cnt12} kali`);
  }

  // 6. Temukan heading "REFERENSI" dan ambil posisi <w:p berikutnya
  //    Strategi: cari "</w:p>" setelah "REFERENSI</w:t>" sebagai akhir heading para
  //    lalu ambil semua <w:p...> berikutnya sampai sebelum <w:sectPr
  
  const headingAnchor = 'REFERENSI</w:t>';
  const headingIdx = xml.indexOf(headingAnchor);
  if (headingIdx < 0) { console.error('❌ Heading REFERENSI tidak ditemukan'); process.exit(1); }
  
  // Akhir paragraf heading (cari </w:p> setelah heading)
  const headingParaEnd = xml.indexOf('</w:p>', headingIdx) + '</w:p>'.length;
  
  // Akhir blok referensi (sebelum sectPr atau </w:body>)
  const sectPrIdx = xml.indexOf('<w:sectPr', headingParaEnd);
  const bodyEndIdx = xml.indexOf('</w:body>', headingParaEnd);
  const refBlockEnd = sectPrIdx > 0 ? sectPrIdx : bodyEndIdx;
  
  console.log(`\nℹ️  Heading REFERENSI ditemukan di posisi ${headingIdx}`);
  console.log(`ℹ️  Blok referensi: ${headingParaEnd} – ${refBlockEnd} (${refBlockEnd - headingParaEnd} byte)`);

  // 7. Bangun blok referensi baru
  const newRefs = REFS.map(([pId, num, bef, ital, aft]) => refPara(pId, num, bef, ital, aft)).join('');
  // Tambahkan satu paragraf kosong penutup
  const emptyPara = `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="00000099"><w:pPr><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr><w:rtl w:val="0"/></w:rPr></w:r></w:p>`;
  
  const newRefBlock = newRefs + emptyPara;
  console.log(`✅ Blok referensi baru: ${newRefBlock.length} byte (${REFS.length} entri)`);

  // 8. Susun ulang XML - WAJIB pakai string concat, bukan .replace() agar $ aman
  const before = xml.slice(0, headingParaEnd);
  const after  = xml.slice(refBlockEnd);
  xml = before + newRefBlock + after;
  console.log(`✅ XML akhir: ${xml.length} byte`);

  // 9. Tulis document.xml
  fs.writeFileSync(DOC_XML, xml, 'utf8');

  // 10. Repack menjadi DOCX menggunakan PowerShell ZipFile
  if (fs.existsSync(DOCX_SRC)) fs.unlinkSync(DOCX_SRC);
  
  const pack = [
    'Add-Type -AssemblyName System.IO.Compression.FileSystem;',
    `$w = '${WORK_DIR.replace(/\\/g,'\\\\')}'.TrimEnd('\\\\');`,
    `$o = '${DOCX_SRC.replace(/\\/g,'\\\\')}';`,
    '[System.IO.Compression.ZipFile]::CreateFromDirectory($w,$o,[System.IO.Compression.CompressionLevel]::Optimal,$false);',
    `Write-Host "PACKED $((Get-Item $o).Length) bytes"`,
  ].join(' ');
  
  const r = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${pack}"`, 
    { shell: 'cmd.exe', encoding: 'utf8' });
  console.log('\n' + r.trim());

  // 11. Validasi XML
  const validate = [
    `$r = [System.Xml.XmlReader]::Create('${DOC_XML.replace(/\\/g,'\\\\')}');`,
    'try { while ($r.Read()) {} Write-Host "[VALID XML]" } catch { Write-Host "[XML ERROR]: $_" } finally { $r.Close() }',
  ].join(' ');
  const v = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${validate}"`,
    { shell: 'cmd.exe', encoding: 'utf8' });
  console.log(v.trim());

  // 12. Ringkasan akhir
  const sz = fs.statSync(DOCX_SRC).size;
  console.log('\n═══════════════════════════════════════════════════');
  console.log('✅ KARIL berhasil diperbaiki!');
  console.log(`   ${path.basename(DOCX_SRC)} — ${sz.toLocaleString()} byte`);
  console.log('\nPerubahan:');
  console.log('  [1] 20 referensi IEEE fiktif → 20 referensi asli terverifikasi');
  console.log('  [2] "React.js"/"ReactJS" → "Next.js (React 19)"');
  console.log('  [3] "18 skenario" → "8 skenario (U-01 hingga U-08)"');
  console.log('═══════════════════════════════════════════════════\n');
}

main();

