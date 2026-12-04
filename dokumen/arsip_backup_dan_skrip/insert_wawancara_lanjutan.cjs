'use strict';
/**
 * insert_wawancara_lanjutan.cjs
 * [A] Sisipkan data kuantitatif wawancara lanjutan ke Bab I Latar Belakang
 * [B] Tambahkan Lampiran J: Transkrip Wawancara Lanjutan di akhir dokumen
 */

const fs   = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const os   = require('os');

const DOCX_SRC = path.join(__dirname, 'laporan_utama', 'Laporan_Tugas_Akhir_Kelompok3.docx');
const DOCX_BAK = path.join(__dirname, 'laporan_utama', 'Laporan_Tugas_Akhir_Kelompok3_rev2_backup.docx');
const WORK_DIR = path.join(os.tmpdir(), 'ta_wawancara_work');
const DOC_XML  = path.join(WORK_DIR, 'word', 'document.xml');

// ─── XML encode ─────────────────────────────────────────────────────────────────
function xe(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── Helper: buat paragraf teks biasa (justify, indent firstLine) ─────────────
// paraId: hex 6 karakter, e.g. "F00001"
function mkPara(paraId, text, opts = {}) {
  const { bold = false, center = false, firstLine = true, spaceBefore = 120, spaceAfter = 120 } = opts;
  const jc    = center ? `<w:jc w:val="center"/>` : `<w:jc w:val="both"/>`;
  const ind   = firstLine && !center ? `<w:ind w:firstLine="709"/>` : '';
  const space = `<w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}" w:lineRule="auto"/>`;
  const rPrB  = bold ? `<w:b w:val="1"/><w:bCs w:val="1"/>` : '';
  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="${paraId}"><w:pPr>${space}${ind}${jc}<w:rPr/></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr>${rPrB}<w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(text)}</w:t></w:r></w:p>`;
}

// ─── Helper: buat heading Lampiran ──────────────────────────────────────────────
function mkLampiranHeading(paraId, text) {
  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="${paraId}"><w:pPr><w:pageBreakBefore w:val="1"/><w:spacing w:before="0" w:after="240" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/></w:rPr></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(text)}</w:t></w:r></w:p>`;
}

// ─── Helper: buat heading sub-lampiran (J.1, dst.) ──────────────────────────────
function mkSubHeading(paraId, text) {
  return `<w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w:rsidRPr="00000000" w14:paraId="${paraId}"><w:pPr><w:spacing w:before="240" w:after="120" w:lineRule="auto"/><w:jc w:val="both"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/></w:rPr></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(text)}</w:t></w:r></w:p>`;
}

// ─── Helper: buat baris tabel 2 kolom (No | Pertanyaan | Jawaban) ───────────────
function mkTableRow(paraId, col1, col2, col3, isHeader = false) {
  const bold = isHeader ? '<w:b w:val="1"/><w:bCs w:val="1"/>' : '';
  const shd  = isHeader ? '<w:shd w:fill="1e3a5f" w:val="clear"/>' : '';
  const clr  = isHeader ? '<w:color w:val="FFFFFF"/>' : '';
  function cell(pid, txt, w) {
    return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shd}</w:tcPr><w:p w:rsidR="00000000" w:rsidDel="00000000" w:rsidP="00000000" w:rsidRDefault="00000000" w14:paraId="${pid}"><w:pPr><w:spacing w:before="60" w:after="60" w:lineRule="auto"/><w:rPr>${bold}</w:rPr></w:pPr><w:r w:rsidDel="00000000" w:rsidR="00000000" w:rsidRPr="00000000"><w:rPr>${bold}${clr}<w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${xe(txt)}</w:t></w:r></w:p></w:tc>`;
  }
  // Lebar kolom: No=600, Pertanyaan=4000, Jawaban=3200 (total ~7800 twips)
  return `<w:tr w:rsidR="00000000">${cell(paraId+'a', col1, 600)}${cell(paraId+'b', col2, 4000)}${cell(paraId+'c', col3, 3200)}</w:tr>`;
}

// ─── Data wawancara 28 T&J ──────────────────────────────────────────────────────
const WAWANCARA_DATA = [
  // [seksi, pertanyaan, jawaban]
  // A. Frekuensi dan Dampak Kekurangan Peralatan
  ['A', 'Dalam 1 tahun terakhir, berapa kali kekurangan peralatan terjadi?', '3 kali'],
  ['A', 'Pada kejadian terakhir, peralatan apa yang kurang dan berapa unit?', 'Fresnel sebanyak 2 pcs, parled 4 pcs'],
  ['A', 'Berapa biaya pembelian atau sewa tambahan peralatan tersebut? Apakah biaya ditanggung perusahaan atau dibebankan ke klien?', 'Fresnel pembelian Rp1.700.000/pcs dan parled Rp700.000/pcs; sewa tambahan fresnel Rp200.000/pcs dan parled Rp100.000/pcs; ditanggung oleh perusahaan'],
  ['A', 'Kekurangan tersebut diketahui kapan: saat booking, H-berapa sebelum acara, atau saat pemasangan di lokasi?', 'Saat booking'],
  ['A', 'Apakah pernah ada peralatan yang diganti dengan tipe lain atau jumlahnya dikurangi karena stok tidak cukup?', 'Diganti dengan tipe lain'],
  ['A', 'Apakah pernah ada pesanan yang ditolak karena peralatan tidak cukup?', 'Pernah'],
  // B. Cara Pengecekan Jadwal Saat Ini
  ['B', 'Jadwal dan stok peralatan saat ini dicatat di mana (Excel, buku, grup chat, aplikasi)?', 'Excel'],
  ['B', 'Siapa yang melakukan pengecekan, dan berapa lama waktu yang dibutuhkan untuk setiap pesanan?', 'Admin; ± 1 jam per pesanan'],
  ['B', 'Pernahkah terjadi kesalahan hitung atau catatan jadwal yang tidak cocok (misalnya peralatan dikira tersedia padahal sudah terpakai)? Berapa kali?', 'Pernah, 2 kali'],
  ['B', 'Bagaimana cara memperhitungkan peralatan yang rusak, dalam perawatan, atau dipinjam di luar event?', 'Inventaris berkala setiap 6 bulan'],
  ['B', 'Apakah ada hari pemasangan dan pembongkaran yang membuat peralatan terpakai lebih dari satu hari (H-1 atau H+1)?', 'H-1 (pemasangan dilakukan sehari sebelum acara)'],
  // C. Volume dan Kapasitas
  ['C', 'Berapa rata-rata jumlah event per bulan, dan bulan atau musim apa yang paling ramai?', '5–10 event/bulan; puncak akhir tahun mencapai 5–15 event/bulan'],
  ['C', 'Seberapa sering dalam satu tanggal terdapat lebih dari satu event (venue kedua dan ketiga)? Mohon contoh angkanya.', '±8 kali/tahun'],
  ['C', 'Pernahkah dua calon klien menanyakan tanggal yang sama dalam waktu berdekatan? Bagaimana menentukan siapa yang didahulukan?', 'Pernah; prioritas diberikan kepada klien dengan kebutuhan item terbanyak'],
  ['C', 'Peralatan apa yang paling sering habis atau paling banyak dicari?', 'Moving head beam'],
  ['C', 'Berapa jumlah stok peralatan yang dimiliki saat ini, dan kapan terakhir kali ada penambahan?', '56 unit; penambahan terakhir pada bulan Agustus'],
  // D. Aturan Uang Muka (DP) dan Pembatalan
  ['D', 'Potongan 20% dihitung dari nilai DP atau dari total nilai pesanan? Contoh: total Rp10.000.000, DP 50% = Rp5.000.000, berapa rupiah yang dipotong?', '20% dari nilai DP; contoh: DP Rp5.000.000, potongan Rp1.000.000'],
  ['D', 'Kapan peralatan dianggap terkunci untuk klien: saat klien mengisi formulir, saat DP dibayar, atau saat disetujui admin?', 'Saat DP terbayarkan'],
  ['D', 'Berapa lama batas waktu pembayaran DP setelah formulir diisi? Jika tidak dibayar, apakah jadwal dilepas?', 'Maksimal H-7 sebelum acara; jika tidak dibayar, jadwal dilepas'],
  ['D', 'Apakah ada aturan batas waktu pembatalan (misalnya pembatalan H-7 berbeda dengan H-1)?', 'H-7: dibatalkan apabila tanggal tersebut sudah tidak available'],
  ['D', 'Berapa kali pembatalan terjadi dalam setahun, dan apa alasan yang paling sering?', '5 kali/tahun; alasan utama: tanggal tidak available'],
  ['D', 'Saat terjadi pembatalan, apakah peralatan langsung dapat ditawarkan ke klien lain pada tanggal tersebut?', 'Ya, langsung ditawarkan ke klien lain'],
  // E. Perubahan Pesanan
  ['E', 'Seberapa sering klien menambah peralatan setelah DP? Peralatan apa yang biasanya ditambah?', '1–5 kali/tahun; peralatan yang ditambah biasanya parled atau fresnel'],
  ['E', 'Pernahkah permintaan tambahan peralatan tidak dapat dipenuhi karena stok habis?', 'Pernah'],
  ['E', 'Apakah klien pernah mengurangi peralatan setelah deal, dan bagaimana perlakuan biayanya?', 'Tidak pernah; apabila terjadi, biaya tetap sama atau booking dibatalkan'],
  // F. Harapan terhadap Sistem
  ['F', 'Informasi apa yang paling dibutuhkan saat klien menanyakan tanggal: sisa peralatan per jenis, kalender ketersediaan, atau peringatan stok menipis?', 'Sisa peralatan per jenis'],
  ['F', 'Apakah pemilik membutuhkan laporan kekurangan peralatan sebagai dasar keputusan pembelian?', 'Ya, dibutuhkan'],
  ['F', 'Siapa saja yang akan menggunakan sistem (admin, pemilik, klien) dan melalui perangkat apa?', 'Admin dan pemilik; melalui perangkat komputer/laptop'],
];

const SEKSI_JUDUL = {
  'A': 'J.1 Frekuensi dan Dampak Kekurangan Peralatan',
  'B': 'J.2 Cara Pengecekan Jadwal Saat Ini',
  'C': 'J.3 Volume dan Kapasitas',
  'D': 'J.4 Aturan Uang Muka (DP) dan Pembatalan',
  'E': 'J.5 Perubahan Pesanan',
  'F': 'J.6 Harapan terhadap Sistem',
};

const SEKSI_TUJUAN = {
  'A': 'Menguatkan klaim bahwa kekurangan peralatan benar-benar terjadi.',
  'B': 'Menguatkan klaim bahwa pengecekan manual dan pencatatan terpisah berisiko.',
  'C': 'Mengetahui seberapa sering kapasitas peralatan mendekati batas.',
  'D': 'Memastikan logika bisnis di sistem sesuai aturan nyata.',
  'E': 'Mendukung kebutuhan fitur perubahan pesanan.',
  'F': 'Menjadi dasar kebutuhan fungsional dan User Acceptance Test (UAT).',
};

// ─── MAIN ───────────────────────────────────────────────────────────────────────
function main() {
  console.log('=== INSERT WAWANCARA LANJUTAN [A+B] ===\n');

  // Backup
  if (!fs.existsSync(DOCX_BAK)) {
    fs.copyFileSync(DOCX_SRC, DOCX_BAK);
    console.log('✅ Backup dibuat:', path.basename(DOCX_BAK));
  } else {
    console.log('ℹ️  Backup sudah ada');
  }

  // Baca XML (work dir sudah diekstrak sebelumnya)
  let xml = fs.readFileSync(DOC_XML, 'utf8');
  console.log(`Ukuran XML: ${xml.length} byte\n`);

  // ─── [A] SISIPKAN KE LATAR BELAKANG ─────────────────────────────────────────
  // Titik sisipan: tepat sebelum "1.2 Identifikasi Masalah"
  // Cari </w:p> terakhir sebelum heading "1.2"
  // Anchor yang aman: "penelitian ini menerapkan dan menguji validasi" (kalimat penutup latar belakang)
  
  const ANCHOR_LATAR = 'penelitian ini menerapkan dan menguji validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking pada siklus pemesanan event';
  const anchorIdx = xml.indexOf(ANCHOR_LATAR);
  if (anchorIdx < 0) {
    console.error('❌ Anchor latar belakang tidak ditemukan');
    process.exit(1);
  }
  // Cari akhir paragraf ini (</w:p>) 
  const paraEnd = xml.indexOf('</w:p>', anchorIdx) + '</w:p>'.length;
  console.log(`✅ Anchor latar belakang ditemukan di posisi ${anchorIdx}, akhir paragraf: ${paraEnd}`);

  // Paragraf sisipan [A]: data wawancara lanjutan ke Bab I
  const insertA = [
    mkPara('F0A001',
      'Wawancara lanjutan dengan Bapak Victor selaku pemilik PT Fortuna Nusa Dream pada 4 November 2026 ' +
      'memperkuat bukti empiris kebutuhan sistem ini (Lampiran J). Dari sisi frekuensi kekurangan peralatan, ' +
      'narasumber mengonfirmasi bahwa dalam satu tahun terakhir kekurangan peralatan terjadi tiga kali, ' +
      'dengan kejadian terakhir melibatkan fresnel sebanyak 2 unit dan parled sebanyak 4 unit. ' +
      'Biaya untuk mengatasi kekurangan tersebut ditanggung sepenuhnya oleh perusahaan, ' +
      'dengan nilai pembelian mendadak mencapai Rp1.700.000 per unit fresnel dan Rp700.000 per unit parled, ' +
      'atau alternatif sewa tambahan Rp200.000 dan Rp100.000 per unit. ' +
      'Signifikannya, kekurangan ini terdeteksi saat proses booking, bukan saat pemasangan, ' +
      'yang menunjukkan bahwa titik kritis validasi ketersediaan memang berada pada tahap pemesanan.',
      { firstLine: true }
    ),
    mkPara('F0A002',
      'Dari sisi proses pengelolaan, pengecekan jadwal dan stok peralatan saat ini dilakukan secara manual ' +
      'menggunakan Excel oleh admin, dengan waktu rata-rata satu jam per pesanan. Narasumber juga mengonfirmasi ' +
      'bahwa kesalahan hitung atau ketidakcocokan catatan jadwal pernah terjadi dua kali, mengindikasikan ' +
      'bahwa proses manual rentan terhadap kesalahan manusia (human error). Peralatan tidak memiliki sistem ' +
      'inventaris real-time; pembaruan stok hanya dilakukan setiap enam bulan, sehingga status peralatan ' +
      'yang rusak atau dalam perawatan tidak langsung tercermin dalam catatan pemesanan.',
      { firstLine: true }
    ),
    mkPara('F0A003',
      'Dari sisi kapasitas dan logika bisnis, perusahaan menangani rata-rata 5–10 event per bulan ' +
      'dengan puncak 15 event pada akhir tahun. Stok peralatan yang tersedia saat ini berjumlah 56 unit, ' +
      'dengan moving head beam sebagai jenis yang paling sering habis. Peralatan dianggap terkunci untuk ' +
      'klien sejak DP terbayarkan, dengan batas waktu pembayaran DP maksimal H-7 sebelum acara. ' +
      'Pemasangan dilakukan H-1, sehingga peralatan efektif terpakai selama dua hari per event. ' +
      'Data-data ini digunakan sebagai parameter konfigurasi data uji dan skenario User Acceptance Test ' +
      'dalam penelitian ini.',
      { firstLine: true }
    ),
  ].join('');

  // Sisipkan ke XML [A]
  const beforeA = xml.slice(0, paraEnd);
  const afterA  = xml.slice(paraEnd);
  xml = beforeA + insertA + afterA;
  console.log(`✅ [A] Paragraf wawancara lanjutan disisipkan ke Latar Belakang (${insertA.length} byte)`);

  // ─── [B] TAMBAHKAN LAMPIRAN J ────────────────────────────────────────────────
  // Titik sisipan: tepat sebelum <w:sectPr terakhir (akhir body)
  const lastSectPrIdx = xml.lastIndexOf('<w:sectPr');
  if (lastSectPrIdx < 0) { console.error('❌ sectPr terakhir tidak ditemukan'); process.exit(1); }
  console.log(`\n✅ Posisi sisipan Lampiran J: ${lastSectPrIdx}`);

  // Build Lampiran J content
  let lampiranJ = '';

  // Heading utama
  lampiranJ += mkLampiranHeading('F0B001', 'LAMPIRAN J WAWANCARA LANJUTAN');

  // Intro
  lampiranJ += mkSubHeading('F0B002', 'J.1 Informasi Wawancara');
  lampiranJ += mkPara('F0B003',
    'Wawancara lanjutan dilaksanakan pada 4 November 2026 bersama Bapak Victor selaku pemilik ' +
    'PT Fortuna Nusa Dream. Wawancara dilakukan secara langsung di kantor perusahaan untuk memperdalam ' +
    'temuan wawancara pertama (26 Oktober 2026, Lampiran B) dan memvalidasi asumsi logika bisnis ' +
    'yang diimplementasikan dalam sistem. Wawancara mencakup enam topik: ' +
    '(A) frekuensi dan dampak kekurangan peralatan, (B) cara pengecekan jadwal saat ini, ' +
    '(C) volume dan kapasitas, (D) aturan uang muka dan pembatalan, ' +
    '(E) perubahan pesanan, dan (F) harapan terhadap sistem.',
    { firstLine: true }
  );

  // Tabel per seksi
  let noGlobal = 1;
  let currentSeksi = '';
  for (const [seksi, pertanyaan, jawaban] of WAWANCARA_DATA) {
    if (seksi !== currentSeksi) {
      currentSeksi = seksi;
      const subIdx = String(noGlobal).padStart(2,'0');
      lampiranJ += mkSubHeading(`F0B${subIdx}S`, SEKSI_JUDUL[seksi]);
      lampiranJ += mkPara(`F0B${subIdx}T`, `Tujuan: ${SEKSI_TUJUAN[seksi]}`, { firstLine: false, spaceBefore: 60, spaceAfter: 60 });
      // Header tabel
      lampiranJ += `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="7800" w:type="dxa"/><w:tblLook w:val="04A0"/></w:tblPr><w:tblGrid><w:gridCol w:w="600"/><w:gridCol w:w="4000"/><w:gridCol w:w="3200"/></w:tblGrid>`;
      lampiranJ += mkTableRow(`F0B${subIdx}H`, 'No.', 'Pertanyaan', 'Jawaban Narasumber', true);
    }
    const rowId = `F0C${String(noGlobal).padStart(3,'0')}`;
    lampiranJ += mkTableRow(rowId, String(noGlobal), pertanyaan, jawaban, false);
    // Tutup tabel jika seksi berganti atau ini elemen terakhir
    const nextSeksi = WAWANCARA_DATA[noGlobal] ? WAWANCARA_DATA[noGlobal][0] : null;
    if (nextSeksi !== currentSeksi) {
      lampiranJ += `</w:tbl>`;
      lampiranJ += mkPara(`F0C${String(noGlobal).padStart(3,'0')}X`, '', { spaceBefore: 60, spaceAfter: 60, firstLine: false });
    }
    noGlobal++;
  }

  console.log(`✅ [B] Lampiran J dibuat (${lampiranJ.length} byte, ${WAWANCARA_DATA.length} T&J)`);

  // Sisipkan Lampiran J sebelum sectPr terakhir
  const beforeB = xml.slice(0, lastSectPrIdx);
  const afterB  = xml.slice(lastSectPrIdx);
  xml = beforeB + lampiranJ + afterB;
  console.log(`✅ XML final: ${xml.length} byte`);

  // Simpan
  fs.writeFileSync(DOC_XML, xml, 'utf8');

  // Repack
  if (fs.existsSync(DOCX_SRC)) fs.unlinkSync(DOCX_SRC);
  const wdEsc  = WORK_DIR.replace(/\\/g, '\\\\');
  const srcEsc = DOCX_SRC.replace(/\\/g, '\\\\');
  execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${wdEsc}','${srcEsc}')"`,
    { shell: 'cmd.exe' });
  const finalSz = fs.statSync(DOCX_SRC).size;
  console.log(`\nPACKED ${finalSz.toLocaleString()} bytes`);

  // Validasi XML
  const validate = `$r=[System.Xml.XmlReader]::Create('${DOC_XML.replace(/\\/g,'\\\\')}'); try{while($r.Read()){}Write-Host '[VALID XML]'}catch{Write-Host "[ERROR]: $_"}finally{$r.Close()}`;
  const v = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${validate}"`, { shell: 'cmd.exe', encoding: 'utf8' });
  console.log(v.trim());

  console.log('\n═══════════════════════════════════════════════════');
  console.log('✅ SELESAI — Wawancara lanjutan berhasil diintegrasikan');
  console.log('\n[A] Latar Belakang Bab I:');
  console.log('    + 3 paragraf data kuantitatif (frekuensi, proses, kapasitas & logika bisnis)');
  console.log('    + Referensi "(Lampiran J)" pada akhir kalimat pembuka');
  console.log('\n[B] Lampiran J — Transkrip Wawancara Lanjutan:');
  console.log('    + Heading "LAMPIRAN J WAWANCARA LANJUTAN"');
  console.log('    + 6 sub-bagian (J.1–J.6) masing-masing dengan tabel T&J');
  console.log(`    + ${WAWANCARA_DATA.length} pasang pertanyaan-jawaban terstruktur`);
  console.log('═══════════════════════════════════════════════════\n');
}

main();

