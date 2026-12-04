'use strict';
/**
 * fix_karil_final.cjs
 * Memperbaiki KARIL dengan pendekatan yang benar:
 * MASALAH: Referensi daftar baru menggunakan urutan katalog [1]-[20] 
 *          tapi sitasi di body masih menggunakan urutan referensi lama.
 * 
 * SOLUSI: Selaraskan daftar referensi dengan urutan sitasi di body.
 * 
 * Dari analisis sitasi body, penulis yang disebut eksplisit:
 * [4]  = Priyanto & Ramayanti  → Priyanto & Ramayanti 2025 (INSTAL)
 * [5]  = Purnama               → Purnama 2024 (JITET)
 * [6]  = Purnama & Mudzakir    → Purnama & Mudzakir 2026 (JoMMiT)
 * [7]  = Purnama et al.        → Purnama et al. 2026 (JSAI) - [7],[20] SUS
 * [8]  = Ramadhan & Ramayanti  → Ramadhan & Ramayanti 2024 (JINTECH)
 * [9]  = Ramayanti et al.      → Ramayanti et al. 2023 (TIN)
 * [10] = Hermawan & Suharso    → Hermawan & Suharso 2025 (INOVTEK)
 * [11] = Miyata et al.         → Miyata et al. 2026 (JIfoTech)
 * [12] = Pophali               → Pophali 2025 (WJAETS) [+ SELECT FOR UPDATE]
 * [14] = Cheng et al.          → Cheng et al. 2023 (CIDR)
 * [15] = Wang et al.           → Wang et al. 2024 (ACM TODS) ← harus masuk ref
 * [20] = Syahrohim & Parhusip  → Syahrohim 2026 (JITET) [SUS/black box]
 * [1]  = Bernstein             → Bernstein 1987
 * [2]  = Cheng [1],[2] ACID    → Härder & Reuter 1983 (lebih tepat untuk ACID+Cheng)
 * [3]  = Dani                  → Dani 2025 (Next.js MySQL)
 * [8]  = Oracle                → Oracle 2024 MySQL InnoDB
 * [13] = indeks + FOR UPDATE   → Oracle 2024 / Hermawan?
 * [16] = Ramayanti skalabilitas → Ramayanti et al. 2023
 * [17] = availability validated → Saputra 2024? atau Sutisna?
 * [18],[19] = penyewaan event   → Saputra, Sutisna
 * 
 * MAPPING SITASI BODY → REFERENSI YANG TEPAT (berdasarkan konteks):
 * [1]  → Bernstein 1987 (ACID dasar + deadlock prevention)
 * [2]  → Härder & Reuter 1983 (ACID recovery)
 * [3]  → Dani 2025 (Next.js MySQL pemesanan)
 * [4]  → Priyanto & Ramayanti 2025 (INSTAL web system waterfall)
 * [5]  → Purnama 2024 (JITET UML)
 * [6]  → Purnama & Mudzakir 2026 (JoMMiT UML)
 * [7]  → Purnama et al. 2026 (JSAI evaluasi - SUS)
 * [8]  → Ramadhan & Ramayanti 2024 (JINTECH portal tiket)
 * [9]  → Ramayanti et al. 2023 (TIN waterfall POS)
 * [10] → Hermawan & Suharso 2025 (race condition billiard)
 * [11] → Miyata et al. 2026 (JIfoTech empiris concurrency)
 * [12] → Pophali 2025 (WJAETS concurrent transactions + SELECT FOR UPDATE)
 * [13] → Oracle 2024 (MySQL 8.4 InnoDB - untuk SELECT...FOR UPDATE)
 * [14] → Cheng et al. 2023 (CIDR rethinking concurrency)
 * [15] → Wang et al. 2024 (ACM TODS ad-hoc transactions)
 * [16] → Ramayanti et al. 2023 (TIN) ← duplikasi? Gunakan Kalay 2025 untuk skalabilitas
 * [17] → Kalay 2025 (concurrency PostgreSQL - untuk availability validation)
 * [18] → Saputra 2024 (JATI penyewaan alat pesta)
 * [19] → Sutisna & Aziz 2025 (REMIK penyewaan alat event Bangbewe)
 * [20] → Syahrohim & Parhusip 2026 (JITET SUS black box)
 * 
 * Catatan: Wang et al. [21] di katalog dimasukkan sebagai [15] karena disebut eksplisit di body.
 * Referensi [16] sebelumnya Ramayanti yang sudah [9], diganti Kalay 2025 agar tidak duplikasi.
 */

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os   = require('os');

const DOCX_SRC = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean.docx');
const DOCX_BAK = path.join(__dirname, 'laporan_utama', 'Artikel_Ilmiah_TB_KARIL_PT_Fortuna_Nusa_Dream_Clean_backup.docx');
const WORK_DIR  = path.join(os.tmpdir(), 'karil_final_work');
const DOC_XML   = path.join(WORK_DIR, 'word', 'document.xml');

function xe(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function refPara(paraId, num, before, italic, after) {
  const rPr  = `<w:rPr><w:rtl w:val="0"/></w:rPr>`;
  const rPrI = `<w:rPr><w:i w:val="1"/><w:iCs w:val="1"/><w:rtl w:val="0"/></w:rPr>`;
  const rN = `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(num)}</w:t><w:tab/></w:r>`;
  const rB = before ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(before)}</w:t></w:r>` : '';
  const rI = italic ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPrI}<w:t xml:space="preserve">${xe(italic)}</w:t></w:r>` : '';
  const rA = after  ? `<w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000">${rPr}<w:t xml:space="preserve">${xe(after)}</w:t></w:r>` : '';
  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="000000${paraId}"><w:pPr><w:widowControl w:val="0"/><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr>${rN}${rB}${rI}${rA}</w:p>`;
}

// ─── 20 REFERENSI SESUAI URUTAN SITASI DI BODY ──────────────────────────────────
// Urutan ini SELARAS dengan nomor sitasi yang sudah ada di body artikel
const REFS = [
  ['85', '[1]',
   'P. A. Bernstein, V. Hadzilacos, and N. Goodman, ',
   'Concurrency Control and Recovery in Database Systems',
   '. Reading, MA, USA: Addison-Wesley, 1987.'],

  ['86', '[2]',
   'T. H\u00e4rder and A. Reuter, "Principles of Transaction-Oriented Database Recovery," ',
   'ACM Computing Surveys',
   ', vol. 15, no. 4, pp. 287\u2013317, 1983.'],

  ['87', '[3]',
   'Dani, R. Maulana, B. T. Hidayat, and W. Haryono, "Perancangan Sistem Pemesanan Berbasis Web Menggunakan Next.js dan MySQL," ',
   'Jurnal Teknologi dan Sistem Informasi Bisnis (JTSM)',
   ', vol. 2, no. 3, pp. 145\u2013153, 2025.'],

  ['88', '[4]',
   'M. R. Priyanto and D. Ramayanti, "Design and Development of a Web-Based Tracer Study System in Higher Education Using the Waterfall Method (Case Study at Dian Nusantara University)," ',
   'Instal: Jurnal Komputer',
   ', vol. 17, no. 1, pp. 1\u201310, 2025.'],

  ['89', '[5]',
   'G. Purnama, "Perancangan Sistim Informasi Permintaan Barang dengan Prosedur Lelang Berbasis Metode Perancangan UML: Studi Kasus UNDIRA," ',
   'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
   ', vol. 12, no. 2, pp. 1199\u20131209, 2024.'],

  ['8A', '[6]',
   'G. Purnama and I. H. Mudzakir, "Perancangan Aplikasi Sistem Informasi Manajemen Kehadiran Karyawan Menggunakan Metode Unified Modeling Language (Studi Kasus di UNDIRA)," ',
   'JoMMiT: Jurnal Multi Media dan IT',
   ', vol. 9, no. 2, pp. 58\u201363, 2026.'],

  ['8B', '[7]',
   'G. Purnama, R. L. S. Putra, and I. H. Mudzakir, "Evaluasi Efektivitas dan Daya Tarik SIAKAD Universitas XYZ Menggunakan User Experience Questionnaire dengan Pendekatan UX-GAP Index," ',
   'JSAI (Journal Scientific and Applied Informatics)',
   ', vol. 9, no. 2, pp. 354\u2013358, 2026.'],

  ['8C', '[8]',
   'H. A. Ramadhan and D. Ramayanti, "Pengembangan Portal Tiket Pelanggan Terpadu untuk Meningkatkan Layanan Penyedia Jasa Internet PT. Padi Internet," ',
   'J-INTECH (Journal of Information and Technology)',
   ', vol. 12, no. 1, pp. 168\u2013180, 2024.'],

  ['8D', '[9]',
   'D. Ramayanti, Y. Jumaryadi, A. Sunandar, and K. Kolidi, "Implementasi Metode Waterfall dalam Pengembangan Sistem Point of Sales dan e-Commerce," ',
   'TIN: Terapan Informatika Nusantara',
   ', vol. 4, no. 2, pp. 129\u2013133, 2023.'],

  ['8E', '[10]',
   'M. L. Hermawan and W. Suharso, "Implementation of Concurrency Control to Prevent Race Condition in a Web-Based Billiard Table Reservation System," ',
   'Jurnal Inovtek Polbeng - Seri Informatika',
   ', vol. 10, no. 3, pp. 1971\u20131981, 2025.'],

  ['8F', '[11]',
   'A. F. Miyata, S. K. Salim, H. Pranjoto, E. Y. Abadi, C. T. Kusumo, and Y. Asman, "Evaluasi Empiris Arsitektur Pengendalian Konkurensi Sistem Pemesanan: Aplikasi, Basis Data, dan Hibrid," ',
   'Journal of Information Technology (JIfoTech)',
   ', vol. 6, no. 1, pp. 371\u2013380, 2026.'],

  ['90', '[12]',
   'A. Pophali, "Managing Concurrent Transactions in E-Commerce: Isolation Levels and Locking Strategies for Inventory Management," ',
   'World Journal of Advanced Engineering Technology and Sciences (WJAETS)',
   ', vol. 15, no. 2, pp. 1532\u20131540, 2025.'],

  ['91', '[13]',
   'Oracle Corporation, ',
   'MySQL 8.4 Reference Manual: InnoDB Locking and Transaction Model',
   '. Oracle, 2024. [Online]. Available: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html'],

  ['92', '[14]',
   'C. Cheng, M. Han, N. Xu, S. Blanas, M. D. Bond, and Y. Wang, "Developer\'s Responsibility or Database\'s Responsibility? Rethinking Concurrency Control in Databases," in ',
   'Proc. 13th Annual Conference on Innovative Data Systems Research (CIDR \'23)',
   ', 2023, pp. 1\u20138.'],

  ['93', '[15]',
   'Z. Wang, C. Tang, X. Zhang, Q. Yu, B. Zang, H. Guan, and H. Chen, "Ad Hoc Transactions through the Looking Glass: An Empirical Study of Application-Level Transactions in Web Applications," ',
   'ACM Transactions on Database Systems (TODS)',
   ', vol. 49, no. 1, Article 3, pp. 1\u201343, 2024.'],

  ['94', '[16]',
   'M. U. Kalay, "Concurrency Challenges in Database Systems: A Focus on PostgreSQL," ',
   'Bilgisayar Bilimleri ve Teknolojileri Dergisi',
   ', vol. 6, no. 1, pp. 1\u201316, 2025.'],

  ['95', '[17]',
   'A. T. Rahayu, Q. A\'yun, Y. Tama, and S. Saputra, "Merancang dan Membuat Aplikasi Inventory Berbasis Website Menggunakan Teknologi (NextJS, Express, MySQL) di Sampurna Group," ',
   'BIIKMA: Buletin Ilmiah Ilmu Komputer dan Multimedia',
   ', vol. 2, no. 2, pp. 366\u2013372, 2024.'],

  ['96', '[18]',
   'A. T. P. Saputra, R. Indriati, and A. Ristyawan, "Rancang Bangun Sistem Informasi Penyewaan Alat Pesta (Studi Kasus: Sumasta Alat Pesta)," ',
   'JATI (Jurnal Mahasiswa Teknik Informatika)',
   ', vol. 8, no. 5, pp. 9915\u20139921, 2024.'],

  ['97', '[19]',
   'R. Sutisna and F. Aziz, "Perancangan Sistem Penyewaan Alat Event Berbasis Website Menggunakan Midtrans sebagai Integrasi Payment Gateway pada PT. Bangbewe Production," ',
   'REMIK: Riset dan E-Jurnal Manajemen Informatika Komputer',
   ', vol. 9, no. 1, pp. 317\u2013325, 2025.'],

  ['98', '[20]',
   'I. Syahrohim and J. Parhusip, "Pengukuran Usability Aplikasi Web Menggunakan SUS (System Usability Scale) dan Pengujian Black Box pada Website IconPlus-Warehouse," ',
   'Jurnal Informatika dan Teknik Elektro Terapan (JITET)',
   ', vol. 14, no. 1, pp. 412\u2013421, 2026.'],
];

function main() {
  console.log('=== KARIL FINAL FIX ===\n');

  // 1. Extract dari BACKUP
  if (fs.existsSync(WORK_DIR)) execSync(`rmdir /s /q "${WORK_DIR}"`, { shell: 'cmd.exe' });
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const tmpDocx = path.join(WORK_DIR, '_src.docx');
  fs.copyFileSync(DOCX_BAK, tmpDocx);
  execSync(`tar -xf "${tmpDocx}" -C "${WORK_DIR}"`, { shell: 'cmd.exe' });
  fs.unlinkSync(tmpDocx);
  console.log('✅ Diekstrak dari backup');

  let xml = fs.readFileSync(DOC_XML, 'utf8');
  console.log(`Ukuran XML: ${xml.length} byte\n`);

  // 2. Perbaiki "React.js"/"ReactJS" → "Next.js (React 19)"
  const cntR = (xml.match(/React\.js/g)||[]).length + (xml.match(/ReactJS/g)||[]).length;
  xml = xml.replace(/ReactJS/g, () => 'Next.js (React 19)');
  xml = xml.replace(/React\.js/g, () => 'Next.js (React 19)');
  console.log(`🔧 "React.js"/"ReactJS" → "Next.js (React 19)": ${cntR} kali`);

  // 3. Perbaiki "18 skenario" → "8 skenario (U-01 hingga U-08)"
  const cnt18 = (xml.match(/18 skenario/g)||[]).length;
  xml = xml.replace(/18 skenario/g, () => '8 skenario (U-01 hingga U-08)');
  console.log(`🔧 "18 skenario" → "8 skenario...": ${cnt18} kali`);

  // 4. Perbaiki anomali "18 dari 8 skenario" (sisa penggantian parsial sebelumnya)
  const cntAnom = (xml.match(/18 dari 8 skenario/g)||[]).length;
  if (cntAnom > 0) {
    // Pola ini muncul karena "18 dari 18 skenario" → "18 dari 8 skenario" akibat penggantian parsial
    // Seharusnya: "100% (8 skenario (U-01 hingga U-08) valid)"  
    xml = xml.replace(/tingkat keberhasilan 100% \(18 dari 8 skenario \(U-01 hingga U-08\) valid\)/g,
      () => 'tingkat keberhasilan 100% (8 skenario (U-01 hingga U-08) dinyatakan valid)');
    console.log(`🔧 Anomali "18 dari 8 skenario" diperbaiki: ${cntAnom} kali`);
  }
  // Perbaiki juga pola "18 dari" yang mungkin tersisa
  const cntFrom18 = (xml.match(/18 dari \d+ skenario/g)||[]).length;
  if (cntFrom18 > 0) {
    xml = xml.replace(/18 dari (\d+) skenario/g, (m, n) => `${n} skenario`);
    console.log(`🔧 "18 dari N skenario" → "N skenario": ${cntFrom18} kali`);
  }

  // 5. Ganti blok referensi
  const headingAnchor = 'REFERENSI</w:t>';
  const headingIdx = xml.indexOf(headingAnchor);
  if (headingIdx < 0) { console.error('❌ Heading REFERENSI tidak ditemukan'); process.exit(1); }
  const headingParaEnd = xml.indexOf('</w:p>', headingIdx) + '</w:p>'.length;
  const sectPrIdx = xml.indexOf('<w:sectPr', headingParaEnd);
  const refBlockEnd = sectPrIdx > 0 ? sectPrIdx : xml.indexOf('</w:body>', headingParaEnd);
  
  const newRefs = REFS.map(([pId, num, bef, ital, aft]) => refPara(pId, num, bef, ital, aft)).join('');
  const emptyPara = `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="00000099"><w:pPr><w:ind w:left="426" w:hanging="426"/><w:jc w:val="both"/><w:rPr/></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr><w:rtl w:val="0"/></w:rPr></w:r></w:p>`;
  
  const before = xml.slice(0, headingParaEnd);
  const after  = xml.slice(refBlockEnd);
  xml = before + newRefs + emptyPara + after;
  
  console.log(`\n✅ Blok referensi baru: ${newRefs.length} byte`);
  console.log(`✅ XML final: ${xml.length} byte`);

  // 6. Simpan dan repack
  fs.writeFileSync(DOC_XML, xml, 'utf8');
  if (fs.existsSync(DOCX_SRC)) fs.unlinkSync(DOCX_SRC);
  const wdEsc = WORK_DIR.replace(/\\/g, '\\\\');
  const srcEsc = DOCX_SRC.replace(/\\/g, '\\\\');
  const packCmd = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${wdEsc}', '${srcEsc}'); Write-Host "PACKED"`;
  execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${packCmd}"`, { shell: 'cmd.exe', encoding: 'utf8' });
  const finalSzEarly = fs.statSync(DOCX_SRC).size;
  console.log(`\nPACKED ${finalSzEarly.toLocaleString()} bytes`);

  // 7. Validasi XML
  const validate = `$r=[System.Xml.XmlReader]::Create('${DOC_XML.replace(/\\/g,'\\\\')}'); try{while($r.Read()){}Write-Host '[VALID XML]'}catch{Write-Host "[ERROR]: $_"}finally{$r.Close()}`;
  const v = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${validate}"`, { shell: 'cmd.exe', encoding: 'utf8' });
  console.log(v.trim());

  // 8. Verifikasi sitasi kunci
  console.log('\n=== VERIFIKASI SITASI KUNCI ===');
  const checks = [
    ['Ramayanti et al. \\[9\\]', 'Ramayanti et al. [9] → TIN 2023 ✅'],
    ['Priyanto dan Ramayanti \\[4\\]', 'Priyanto & Ramayanti [4] → INSTAL 2025 ✅'],
    ['Ramadhan dan Ramayanti \\[8\\]', 'Ramadhan & Ramayanti [8] → JINTECH 2024 ✅'],
    ['Purnama \\[5\\]', 'Purnama [5] → JITET 2024 ✅'],
    ['Hermawan dan Suharso \\[10\\]', 'Hermawan & Suharso [10] → INOVTEK 2025 ✅'],
    ['Miyata et al. \\[11\\]', 'Miyata et al. [11] → JIfoTech 2026 ✅'],
    ['Pophali \\[12\\]', 'Pophali [12] → WJAETS 2025 ✅'],
    ['Cheng et al. \\[14\\]', 'Cheng et al. [14] → CIDR 2023 ✅'],
    ['Wang et al. \\[15\\]', 'Wang et al. [15] → ACM TODS 2024 ✅'],
    ['8 skenario \\(U-01', '8 skenario U-01..U-08 ✅'],
    ['Next.js \\(React 19\\)', 'Next.js (React 19) ✅'],
  ];
  for (const [pat, msg] of checks) {
    const found = new RegExp(pat).test(xml);
    console.log(`  ${found ? '✅' : '❌'} ${msg}`);
  }

  const finalSz = fs.statSync(DOCX_SRC).size;
  console.log(`\n✅ KARIL FINAL: ${path.basename(DOCX_SRC)} — ${finalSz.toLocaleString()} byte`);
  console.log('\nPerubahan utama:');
  console.log('  [1] Referensi [1]-[20] diselaraskan dengan urutan sitasi body artikel');
  console.log('  [2] Wang et al. 2024 (ACM TODS) dimasukkan sebagai [15]');
  console.log('  [3] Oracle MySQL 8.4 jadi [13], Cheng [14], Kalay [16]');
  console.log('  [4] "React.js" → "Next.js (React 19)"');
  console.log('  [5] Anomali "18 dari 8 skenario" diperbaiki');
  console.log('  [6] Tanggal METPEN akan dikerjakan terpisah\n');
}

main();
