const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const scratchDir = 'C:/Users/USER/.gemini/antigravity/brain/1b933be2-6ed6-4178-974b-42ff68a98ec3/scratch';
const srcExtractDir = path.join(scratchDir, 'metpen_lkm3');
const buildDir = path.join(scratchDir, 'build_metpen_lkm3');

const origDocx =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/template_dan_referensi/METPEN_TugasLKM3_411231179_Edisyah Putra Waruwu  Kelompok 4.docx';
const backupDocx =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/template_dan_referensi/METPEN_TugasLKM3_411231179_Edisyah Putra Waruwu  Kelompok 4_backup.docx';
const outLaporanUtamaDocx =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/laporan_utama/METPEN_TugasLKM3_411231179_Edisyah_Putra_Waruwu_Revisi_TA.docx';

if (!fs.existsSync(backupDocx) && fs.existsSync(origDocx)) {
  fs.copyFileSync(origDocx, backupDocx);
}

if (fs.existsSync(buildDir)) {
  fs.rmSync(buildDir, { recursive: true, force: true });
}
fs.cpSync(srcExtractDir, buildDir, { recursive: true });

const docXmlPath = path.join(buildDir, 'word', 'document.xml');
let xml = fs.readFileSync(docXmlPath, 'utf8');

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function replaceByParaId(paraId, replacementXml) {
  const re = new RegExp(
    `<w:p [^>]*w14:paraId="${paraId}"[^>]*>[\\s\\S]*?<\\/w:p>`
  );
  if (!re.test(xml)) {
    throw new Error(`paraId ${paraId} not found!`);
  }
  xml = xml.replace(re, replacementXml);
}

function makeLkmP(paraId, text, opts = {}) {
  const firstLine = opts.indent ? '<w:ind w:firstLine="720"/>' : '';
  const align = `<w:jc w:val="${opts.align || 'both'}"/>`;
  const spacing = `<w:spacing w:after="${opts.after || '120'}" w:before="${opts.before || '0'}" w:line="240" w:lineRule="auto"/>`;
  const bold = opts.bold ? '<w:b w:val="1"/><w:bCs w:val="1"/>' : '';
  const sz = opts.sz ? `<w:sz w:val="${opts.sz}"/><w:szCs w:val="${opts.sz}"/>` : '';
  const color = opts.color ? `<w:color w:val="${opts.color}"/>` : '';
  const idAttr = paraId ? ` w14:paraId="${paraId}"` : '';
  return (
    `<w:p${idAttr}><w:pPr>${spacing}${firstLine}${align}<w:rPr>${bold}${color}${sz}</w:rPr></w:pPr>` +
    `<w:r><w:rPr>${bold}${color}${sz}<w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`
  );
}

function makeNumberedBenefitP(paraId, text, isLast = false) {
  const after = isLast ? '120' : '60';
  return (
    `<w:p w14:paraId="${paraId}">` +
    `<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>` +
    `<w:spacing w:after="${after}" w:before="0" w:line="240" w:lineRule="auto"/>` +
    `<w:ind w:left="351" w:right="0" w:hanging="360"/><w:jc w:val="both"/><w:rPr/></w:pPr>` +
    `<w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`
  );
}

// 1. Rapikan penulisan nama & gelar Dosen di tabel identitas (paraId 00000010)
replaceByParaId(
  '00000010',
  `<w:p w14:paraId="00000010"><w:pPr><w:rPr/></w:pPr><w:r><w:rPr><w:rtl w:val="0"/></w:rPr><w:t xml:space="preserve">Desi Ramayanti, S.Kom., M.T.</w:t></w:r></w:p>`
);

// 2. BAGIAN A — Fenomena / Latar Belakang (paraId 00000016..0000001E)
replaceByParaId(
  '00000016',
  makeLkmP(
    '00000016',
    'PT Fortuna Nusa Dream (FND Production) merupakan perusahaan penyedia layanan produksi acara (event production), tata cahaya (lighting), tata suara (sound system), panggung (rigging/stage), dan multimedia yang mengelola siklus pemesanan event mulai dari pengajuan pesanan klien, pengecekan inventaris peralatan, penugasan kru lapangan, hingga pembayaran. Sistem informasi manajemen produksi event yang dikembangkan pada perusahaan ini mengadopsi arsitektur tiga lapis (three-tier architecture) yang terdiri atas portal web berbasis React.js/Next.js, aplikasi mobile berbasis React Native (Expo) untuk klien dan kru, layanan RESTful API berbasis Node.js (Express.js), serta sistem manajemen basis data relasional MySQL 8.0 bermesin InnoDB.',
    { indent: true }
  )
);

replaceByParaId(
  '00000017',
  makeLkmP(
    '00000017',
    'Karakteristik utama pengelolaan sumber daya pada industri penyewaan peralatan event adalah sifat ketersediaannya yang bergantung pada dimensi tanggal pelaksanaan acara (date-based availability). Setiap jenis peralatan pada tabel equipment memiliki batas kapasitas stok fisik total (available_stock), namun unit peralatan yang sama dapat disewa berulang kali oleh berbagai klien sepanjang jadwal tanggal pelaksanaan acaranya (event_date) tidak beririsan. Dengan demikian, sisa kuota peralatan pada suatu tanggal target merupakan selisih antara kapasitas fisik total dengan akumulasi kuantitas unit yang telah terpesan pada seluruh event aktif (berstatus pending, survey, deal, atau running; tidak termasuk selesai dan cancel) di tanggal yang sama.',
    { indent: true }
  )
);

replaceByParaId(
  '00000018',
  makeLkmP(
    '00000018',
    'Permasalahan nyata yang muncul pada proses pemesanan berjalan adalah ketiadaan mekanisme penguncian baris basis data yang terintegrasi saat memvalidasi kuota ketersediaan peralatan dan jadwal kru per tanggal. Ketika dua atau lebih permintaan pemesanan (booking request) untuk peralatan dan tanggal acara yang sama diproses secara hampir bersamaan (concurrent requests), validasi naif dengan pola baca-lalu-tulis (check-then-act) menggunakan kueri SELECT biasa tanpa klausa FOR UPDATE menyisakan celah race condition. Pada tingkat isolasi bawaan MySQL InnoDB (REPEATABLE READ), pembacaan SELECT biasa bersifat non-blocking snapshot read sehingga beberapa transaksi paralel dapat sama-sama membaca sisa kuota yang masih mencukupi pada milidetik yang sama sebelum salah satu transaksi sempat melakukan penyimpanan (COMMIT).',
    { indent: true }
  )
);

replaceByParaId(
  '00000019',
  makeLkmP(
    '00000019',
    'Sebagai data pendukung empiris, hasil pengujian simulasi beban konkuren pada varian tanpa penguncian baris (Varian A) terhadap peralatan dengan batas stok fisik 5 unit pada tanggal acara yang sama menunjukkan terjadinya alokasi berlebih (overbooking) sebesar 35,0% (12 pesanan lolos atau 7 unit berlebih) pada N = 20 permintaan paralel, meningkat menjadi 52,0% (31 pesanan lolos atau 26 unit berlebih) pada N = 50, dan mencapai 70,0% (75 pesanan lolos atau 70 unit berlebih) pada N = 100 permintaan paralel. Insiden overbooking ini mengakibatkan bentrok alokasi peralatan dan penjadwalan ganda kru di lapangan, pembengkakan biaya penyewaan darurat dari sub-vendor, hingga menurunnya kredibilitas PT Fortuna Nusa Dream. Oleh karena itu, diperlukan implementasi validasi ketersediaan peralatan berbasis tanggal yang dikombinasikan dengan Database Transaction (BEGIN, COMMIT, ROLLBACK), Pessimistic Locking (SELECT ... FOR UPDATE), serta pengurutan kunci primer menaik (ascending ID sorting) untuk mengeliminasi overbooking dan mencegah circular wait deadlock.',
    { indent: true, after: '40' }
  )
);

// Hapus paragraf duplikat lama di Bagian A (0000001A..0000001E)
replaceByParaId('0000001A', '');
replaceByParaId('0000001B', '');
replaceByParaId('0000001C', '');
replaceByParaId('0000001D', '');
replaceByParaId('0000001E', '');

// 3. BAGIAN B — Identifikasi Masalah (The What: 00000023, The Why: 00000025 & 00000026)
replaceByParaId(
  '00000023',
  makeLkmP(
    '00000023',
    'Terdapat kesenjangan (gap) antara kondisi sistem pemesanan peralatan event saat ini dan kondisi ideal yang diharapkan di PT Fortuna Nusa Dream. Pada kondisi tanpa pengendalian konkurensi tingkat baris, proses validasi ketersediaan peralatan dan kru berbasis tanggal tidak mampu mengisolasi transaksi yang datang secara bersamaan, sehingga memicu race condition dan overbooking hingga 35,0%–70,0% pada pengujian beban 20–100 permintaan paralel. Padahal, kondisi ideal yang diharapkan adalah sistem mampu menjamin konsistensi alokasi sumber daya secara mutlak dengan tingkat overbooking 0,0% (0 unit berlebih) dan 0 insiden deadlock meskipun menerima banyak permintaan pemesanan serentak pada tanggal acara yang sama.'
  )
);

replaceByParaId(
  '00000025',
  makeLkmP(
    '00000025',
    'Permasalahan tersebut terjadi karena validasi ketersediaan pada lapisan aplikasi (application-level check-then-act) yang hanya mengandalkan kueri pembacaan biasa tidak mengunci baris induk peralatan (equipment) dan kru (crew) selama perhitungan agregasi SUM(quantity) berlangsung. Akibatnya, terdapat jeda waktu kritis antara pembacaan sisa stok dan eksekusi INSERT/UPDATE di mana transaksi paralel lain dapat menyela dan membaca kondisi stok yang belum diperbarui. Selain itu, pada pemesanan yang memuat banyak item peralatan sekaligus, penguncian baris tanpa urutan ID yang konsisten berisiko menimbulkan kondisi tunggu melingkar (circular wait deadlock) antar-transaksi.'
  )
);

replaceByParaId(
  '00000026',
  makeLkmP(
    '00000026',
    'Dengan demikian, fokus penelitian ini bukan sekadar membangun aplikasi informasi pemesanan event, melainkan merancang dan mengimplementasikan mekanisme validasi ketersediaan peralatan berbasis tanggal yang diintegrasikan secara atomik dengan Database Transaction (BEGIN, COMMIT, ROLLBACK), Pessimistic Locking (SELECT ... FOR UPDATE), serta pengurutan kunci primer secara menaik (ascending ID sorting) pada MySQL InnoDB guna menjamin sifat ACID, mencegah overbooking, dan menjaga konsistensi data siklus pemesanan event di PT Fortuna Nusa Dream.',
    { after: '40' }
  )
);

// 4. BAGIAN C — Kriteria FINER (00000032, 00000036, 00000039, 0000003A, 0000003E, 00000042)
replaceByParaId(
  '00000032',
  makeLkmP(
    '00000032',
    'Sangat layak karena sistem dikembangkan menggunakan teknologi yang dikuasai (React.js/Next.js, Node.js/Express.js, React Native/Expo, dan MySQL 8.0 InnoDB). Data katalog peralatan, kru, jadwal event PT Fortuna Nusa Dream, serta skrip uji beban paralel (N = 2, 5, 20, 50, 100) tersedia lengkap untuk pengujian empiris.',
    { sz: '18', after: '40' }
  )
);

replaceByParaId(
  '00000036',
  makeLkmP(
    '00000036',
    'Topik sangat menarik di bidang Software Engineering karena memadukan pengembangan sistem reservasi multi-platform dengan pemecahan masalah nyata pengendalian konkurensi basis data (race condition, pessimistic row-level locking, dan pencegahan deadlock) pada alokasi aset berbasis tanggal.',
    { sz: '18', after: '40' }
  )
);

replaceByParaId(
  '0000003A',
  makeLkmP(
    '0000003A',
    'Kebaruan relatif terletak pada integrasi formula agregasi ketersediaan peralatan berbasis tanggal dengan Database Transaction, Pessimistic Locking (SELECT ... FOR UPDATE), dan ascending ID sorting pada pemesanan multi-item di PT Fortuna Nusa Dream, disertai evaluasi komparatif Varian A (tanpa kunci) vs Varian B (terkunci).',
    { sz: '18', after: '40' }
  )
);

replaceByParaId(
  '0000003E',
  makeLkmP(
    '0000003E',
    'Penelitian mematuhi etika penelitian karena berfokus pada mekanisme transaksi operasional, katalog peralatan, dan jadwal event dengan persetujuan studi kasus PT Fortuna Nusa Dream, serta melindungi privasi akun melalui autentikasi JWT dan Google OAuth 2.0.',
    { sz: '18', after: '40' }
  )
);

replaceByParaId(
  '00000042',
  makeLkmP(
    '00000042',
    'Sangat relevan dengan kebutuhan nyata PT Fortuna Nusa Dream karena mampu menekan tingkat overbooking dari 35,0%–70,0% menjadi 0,0% dengan 0 deadlock, menjaga waktu respons 18,5–132,4 ms, serta meraih skor kebergunaan SUS 84,5 (Excellent).',
    { sz: '18', after: '40' }
  )
);

// 5. BAGIAN D — Rumusan Masalah / Pertanyaan Penelitian (00000047, 00000049, 0000004B)
replaceByParaId(
  '00000047',
  makeLkmP(
    '00000047',
    'Bagaimana merancang dan mengimplementasikan mekanisme validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan event di PT Fortuna Nusa Dream agar perhitungan sisa kuota akurat sesuai status jadwal acara yang aktif?',
    { after: '40' }
  )
);

replaceByParaId(
  '00000049',
  makeLkmP(
    '00000049',
    'Bagaimana menerapkan Database Transaction (BEGIN, COMMIT, ROLLBACK) dan Pessimistic Locking (SELECT ... FOR UPDATE) beserta pengurutan kunci primer secara menaik (ascending ID sorting) pada MySQL InnoDB untuk mencegah race condition, overbooking, dan circular wait deadlock saat terjadi pemesanan paralel?',
    { after: '40' }
  )
);

replaceByParaId(
  '0000004B',
  makeLkmP(
    '0000004B',
    'Bagaimana hasil evaluasi fungsional (Black-Box Testing), perbandingan kinerja konkurensi antara varian tanpa penguncian dan varian dengan pessimistic locking pada berbagai tingkat beban paralel (N = 2, 5, 20, 50, dan 100), serta tingkat kebergunaan (System Usability Scale) sistem yang dibangun?',
    { after: '40' }
  )
);

// 6. BAGIAN E — Tujuan Penelitian (00000050, 00000052, 00000054)
replaceByParaId(
  '00000050',
  makeLkmP(
    '00000050',
    'Merancang dan mengimplementasikan mekanisme validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan event di PT Fortuna Nusa Dream menggunakan arsitektur tiga lapis berbasis React.js, Express.js, dan MySQL 8.0 (InnoDB).',
    { after: '40' }
  )
);

replaceByParaId(
  '00000052',
  makeLkmP(
    '00000052',
    'Menerapkan pengendalian konkurensi melalui Database Transaction (BEGIN, COMMIT, ROLLBACK), Pessimistic Locking (SELECT ... FOR UPDATE), dan pengurutan kunci primer secara menaik (ascending ID sorting) guna menjamin atomisitas transaksi serta mengeliminasi overbooking dan deadlock.',
    { after: '40' }
  )
);

replaceByParaId(
  '00000054',
  makeLkmP(
    '00000054',
    'Menguji dan mengevaluasi keandalan sistem melalui pengujian fungsional Black-Box (18 skenario uji), eksperimen perbandingan beban konkuren (N = 2, 5, 20, 50, dan 100 permintaan paralel pada batas stok fisik 5 unit), serta pengukuran tingkat kebergunaan menggunakan System Usability Scale (SUS).',
    { after: '40' }
  )
);

// 7. BAGIAN F — Manfaat Penelitian (Teoretis: 00000059, Praktis: 0000005A..0000005E)
replaceByParaId(
  '00000059',
  makeLkmP(
    '00000059',
    'Memberikan kontribusi ilmiah pada bidang Rekayasa Perangkat Lunak (Software Engineering) dan pengelolaan basis data relasional mengenai implementasi algoritma validasi ketersediaan sumber daya berbasis tanggal yang diintegrasikan dengan Database Transaction (ACID), Pessimistic Locking (SELECT ... FOR UPDATE), serta pencegahan deadlock melalui pengurutan kunci primer menaik (ascending ID sorting) dalam mengatasi race condition pada sistem reservasi multi-item berkonkurensi tinggi.',
    { after: '60' }
  )
);

replaceByParaId(
  '0000005A',
  makeNumberedBenefitP(
    '0000005A',
    'Bagi PT Fortuna Nusa Dream: Mengeliminasi risiko bentrok jadwal dan overbooking peralatan (menjadi 0,0%) serta penugasan ganda kru pada tanggal acara yang sama.'
  )
);

replaceByParaId(
  '0000005B',
  makeNumberedBenefitP(
    '0000005B',
    'Bagi Administrator & Operasional: Mempermudah pengelolaan siklus status event (pending, survey, deal, running, selesai, cancel), pengembalian stok otomatis, dan pelacakan log audit transaksi (booking_logs).'
  )
);

replaceByParaId(
  '0000005C',
  makeNumberedBenefitP(
    '0000005C',
    'Bagi Klien & Kru Lapangan: Menyediakan transparansi sisa kuota peralatan per tanggal acara secara real-time serta kemudahan pemantauan jadwal dan check-in kru melalui web dan mobile.'
  )
);

replaceByParaId(
  '0000005D',
  makeNumberedBenefitP(
    '0000005D',
    'Bagi Pengembang Sistem: Menjadi acuan praktis penerapan transaksi atomik dan pessimistic locking pada Node.js Express dan MySQL InnoDB yang bebas deadlock hingga 100 request paralel.'
  )
);

replaceByParaId(
  '0000005E',
  makeNumberedBenefitP(
    '0000005E',
    'Bagi Akademisi & Peneliti Selanjutnya: Menjadi referensi empiris pengujian sistem reservasi berbasis metode Waterfall, Black-Box, uji beban konkurensi, dan evaluasi SUS (skor 84,5).',
    true
  )
);

// 8. BAGIAN G — Draf Judul Topik Penelitian (00000062)
replaceByParaId(
  '00000062',
  `<w:p w14:paraId="00000062"><w:pPr><w:spacing w:after="60" w:before="60" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:color w:val="1e3a5f"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:pPr>` +
    `<w:r><w:rPr><w:b w:val="1"/><w:bCs w:val="1"/><w:color w:val="1e3a5f"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:rtl w:val="0"/></w:rPr>` +
    `<w:t xml:space="preserve">Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)</w:t></w:r></w:p>`
);

fs.writeFileSync(docXmlPath, xml, 'utf8');

// Validate XML tag stack before packaging
const stack = [];
const tagRe = /<(\/?)([a-zA-Z0-9]+:[a-zA-Z0-9]+)([^>]*?)(\/?)>/g;
let m;
let xmlErr = 0;
while ((m = tagRe.exec(xml)) !== null) {
  const [, close, tag, , selfClose] = m;
  if (selfClose === '/') continue;
  if (close === '/') {
    const top = stack.pop();
    if (top !== tag) {
      console.error('XML MISMATCH:', top, 'vs', tag);
      xmlErr++;
      break;
    }
  } else {
    stack.push(tag);
  }
}
console.log('XML Stack Errors:', xmlErr, 'Remaining stack:', stack.length);
if (xmlErr > 0 || stack.length > 0) {
  process.exit(1);
}

// Package into both origDocx and outLaporanUtamaDocx
for (const targetPath of [origDocx, outLaporanUtamaDocx]) {
  if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
  execSync(
    `powershell -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${buildDir}', '${targetPath}')"`
  );
  console.log('Successfully built:', targetPath, 'Size:', fs.statSync(targetPath).size, 'bytes');
}

