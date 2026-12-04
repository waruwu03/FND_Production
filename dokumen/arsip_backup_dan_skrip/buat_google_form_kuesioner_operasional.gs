/**
 * Google Apps Script: Membuat Google Form Kuesioner Operasional & Aturan Bisnis (28 Pertanyaan - Lampiran J)
 * SEKALIGUS mengisi 1 respons jawaban narasumber (Bapak Victor - PT Fortuna Nusa Dream).
 *
 * Cara menggunakan:
 * 1. Buka https://script.google.com -> klik "New project" (Proyek baru).
 * 2. Hapus isi default, lalu tempel seluruh kode ini.
 * 3. Klik "Save" (Ctrl+S), pilih fungsi "buatKuesionerOperasionalFND", lalu klik "Run".
 * 4. Berikan izin akses Google Forms saat diminta.
 * 5. Buka "Link Edit Form" di Execution log -> tab "Responses" (Jawaban) sudah berisi 1 respons lengkap!
 */
function buatKuesionerOperasionalFND() {
  var form = FormApp.create('Kuesioner Operasional & Aturan Bisnis Penyewaan Peralatan Event — PT Fortuna Nusa Dream');
  form.setDescription(
    'Kuesioner ini disusun untuk mengumpulkan data operasional, alur pemesanan, manajemen stok peralatan, ' +
    'aturan uang muka (DP), pembatalan, serta kebutuhan fungsional sistem manajemen produksi event (FND Production).'
  );
  form.setCollectEmail(false);
  form.setShowLinkToRespondAgain(false);

  // Identitas Narasumber
  form.addSectionHeaderItem().setTitle('Identitas Responden');
  var idNama = form.addTextItem().setTitle('Nama Lengkap Narasumber').setRequired(true);
  var idJabatan = form.addTextItem().setTitle('Jabatan / Peran').setRequired(true);
  var idPerusahaan = form.addTextItem().setTitle('Nama Perusahaan').setRequired(true);

  // Bagian A
  form.addPageBreakItem()
    .setTitle('A. Frekuensi dan Dampak Kekurangan Peralatan')
    .setHelpText('Tujuan: Menguatkan klaim bahwa kekurangan peralatan benar-benar terjadi.');

  var q1 = form.addTextItem()
    .setTitle('1. Dalam 1 tahun terakhir, berapa kali kekurangan peralatan terjadi?')
    .setRequired(true);

  var q2 = form.addParagraphTextItem()
    .setTitle('2. Pada kejadian terakhir, peralatan apa yang kurang dan berapa unit?')
    .setRequired(true);

  var q3 = form.addParagraphTextItem()
    .setTitle('3. Berapa biaya pembelian atau sewa tambahan peralatan tersebut? Apakah biaya ditanggung perusahaan atau dibebankan ke klien?')
    .setRequired(true);

  var q4 = form.addMultipleChoiceItem()
    .setTitle('4. Kekurangan tersebut diketahui kapan?')
    .setChoiceValues(['Saat booking', 'H-berapa sebelum acara', 'Saat pemasangan di lokasi'])
    .showOtherOption(true)
    .setRequired(true);

  var q5 = form.addMultipleChoiceItem()
    .setTitle('5. Apakah pernah ada peralatan yang diganti dengan tipe lain atau jumlahnya dikurangi karena stok tidak cukup?')
    .setChoiceValues(['Diganti dengan tipe lain', 'Jumlahnya dikurangi', 'Keduanya pernah', 'Tidak pernah'])
    .setRequired(true);

  var q6 = form.addMultipleChoiceItem()
    .setTitle('6. Apakah pernah ada pesanan yang ditolak karena peralatan tidak cukup?')
    .setChoiceValues(['Pernah', 'Tidak pernah'])
    .setRequired(true);

  // Bagian B
  form.addPageBreakItem()
    .setTitle('B. Cara Pengecekan Jadwal Saat Ini')
    .setHelpText('Tujuan: Menguatkan klaim bahwa pengecekan manual dan pencatatan terpisah berisiko.');

  var q7 = form.addTextItem()
    .setTitle('7. Jadwal dan stok peralatan saat ini dicatat di mana (Excel, buku, grup chat, aplikasi)?')
    .setRequired(true);

  var q8 = form.addTextItem()
    .setTitle('8. Siapa yang melakukan pengecekan, dan berapa lama waktu yang dibutuhkan untuk setiap pesanan?')
    .setRequired(true);

  var q9 = form.addParagraphTextItem()
    .setTitle('9. Pernahkah terjadi kesalahan hitung atau catatan jadwal yang tidak cocok (misalnya peralatan dikira tersedia padahal sudah terpakai)? Berapa kali?')
    .setRequired(true);

  var q10 = form.addParagraphTextItem()
    .setTitle('10. Bagaimana cara memperhitungkan peralatan yang rusak, dalam perawatan, atau dipinjam di luar event?')
    .setRequired(true);

  var q11 = form.addTextItem()
    .setTitle('11. Apakah ada hari pemasangan dan pembongkaran yang membuat peralatan terpakai lebih dari satu hari (H-1 atau H+1)?')
    .setRequired(true);

  // Bagian C
  form.addPageBreakItem()
    .setTitle('C. Volume dan Kapasitas')
    .setHelpText('Tujuan: Mengetahui seberapa sering kapasitas peralatan mendekati batas.');

  var q12 = form.addTextItem()
    .setTitle('12. Berapa rata-rata jumlah event per bulan, dan bulan atau musim apa yang paling ramai?')
    .setRequired(true);

  var q13 = form.addTextItem()
    .setTitle('13. Seberapa sering dalam satu tanggal terdapat lebih dari satu event (venue kedua dan ketiga)? Mohon contoh angkanya.')
    .setRequired(true);

  var q14 = form.addParagraphTextItem()
    .setTitle('14. Pernahkah dua calon klien menanyakan tanggal yang sama dalam waktu berdekatan? Bagaimana menentukan siapa yang didahulukan?')
    .setRequired(true);

  var q15 = form.addTextItem()
    .setTitle('15. Peralatan apa yang paling sering habis atau paling banyak dicari?')
    .setRequired(true);

  var q16 = form.addTextItem()
    .setTitle('16. Berapa jumlah stok peralatan yang dimiliki saat ini, dan kapan terakhir kali ada penambahan?')
    .setRequired(true);

  // Bagian D
  form.addPageBreakItem()
    .setTitle('D. Aturan Uang Muka (DP) dan Pembatalan')
    .setHelpText('Tujuan: Memastikan logika bisnis di sistem sesuai aturan nyata.');

  var q17 = form.addParagraphTextItem()
    .setTitle('17. Potongan 20% dihitung dari nilai DP atau dari total nilai pesanan? Contoh: total Rp10.000.000, DP 50% = Rp5.000.000, berapa rupiah yang dipotong?')
    .setRequired(true);

  var q18 = form.addMultipleChoiceItem()
    .setTitle('18. Kapan peralatan dianggap terkunci untuk klien?')
    .setChoiceValues(['Saat klien mengisi formulir', 'Saat DP dibayar', 'Saat disetujui admin'])
    .showOtherOption(true)
    .setRequired(true);

  var q19 = form.addParagraphTextItem()
    .setTitle('19. Berapa lama batas waktu pembayaran DP setelah formulir diisi? Jika tidak dibayar, apakah jadwal dilepas?')
    .setRequired(true);

  var q20 = form.addParagraphTextItem()
    .setTitle('20. Apakah ada aturan batas waktu pembatalan (misalnya pembatalan H-7 berbeda dengan H-1)?')
    .setRequired(true);

  var q21 = form.addTextItem()
    .setTitle('21. Berapa kali pembatalan terjadi dalam setahun, dan apa alasan yang paling sering?')
    .setRequired(true);

  var q22 = form.addMultipleChoiceItem()
    .setTitle('22. Saat terjadi pembatalan, apakah peralatan langsung dapat ditawarkan ke klien lain pada tanggal tersebut?')
    .setChoiceValues(['Ya, langsung ditawarkan ke klien lain', 'Tidak'])
    .showOtherOption(true)
    .setRequired(true);

  // Bagian E
  form.addPageBreakItem()
    .setTitle('E. Perubahan Pesanan')
    .setHelpText('Tujuan: Mendukung kebutuhan fitur perubahan pesanan.');

  var q23 = form.addTextItem()
    .setTitle('23. Seberapa sering klien menambah peralatan setelah DP? Peralatan apa yang biasanya ditambah?')
    .setRequired(true);

  var q24 = form.addMultipleChoiceItem()
    .setTitle('24. Pernahkah permintaan tambahan peralatan tidak dapat dipenuhi karena stok habis?')
    .setChoiceValues(['Pernah', 'Tidak pernah'])
    .setRequired(true);

  var q25 = form.addParagraphTextItem()
    .setTitle('25. Apakah klien pernah mengurangi peralatan setelah deal, dan bagaimana perlakuan biayanya?')
    .setRequired(true);

  // Bagian F
  form.addPageBreakItem()
    .setTitle('F. Harapan terhadap Sistem')
    .setHelpText('Tujuan: Menjadi dasar kebutuhan fungsional dan User Acceptance Test (UAT).');

  var q26 = form.addMultipleChoiceItem()
    .setTitle('26. Informasi apa yang paling dibutuhkan saat klien menanyakan tanggal?')
    .setChoiceValues(['Sisa peralatan per jenis', 'Kalender ketersediaan', 'Peringatan stok menipis'])
    .showOtherOption(true)
    .setRequired(true);

  var q27 = form.addMultipleChoiceItem()
    .setTitle('27. Apakah pemilik membutuhkan laporan kekurangan peralatan sebagai dasar keputusan pembelian?')
    .setChoiceValues(['Ya, membutuhkan', 'Tidak membutuhkan'])
    .setRequired(true);

  var q28 = form.addTextItem()
    .setTitle('28. Siapa saja yang akan menggunakan sistem (admin, pemilik, klien) dan melalui perangkat apa?')
    .setRequired(true);

  // Mengisi otomatis 1 respons jawaban Bapak Victor
  var response = form.createResponse();
  response
    .withItemResponse(idNama.createResponse('Bapak Victor'))
    .withItemResponse(idJabatan.createResponse('Pemilik (Owner)'))
    .withItemResponse(idPerusahaan.createResponse('PT Fortuna Nusa Dream'))
    .withItemResponse(q1.createResponse('3 kali'))
    .withItemResponse(q2.createResponse('Fresnel sebanyak 2 pcs, parled 4 pcs'))
    .withItemResponse(q3.createResponse('Fresnel pembelian Rp1.700.000/pcs dan parled Rp700.000/pcs; sewa tambahan fresnel Rp200.000/pcs dan parled Rp100.000/pcs; ditanggung oleh perusahaan'))
    .withItemResponse(q4.createResponse('Saat booking'))
    .withItemResponse(q5.createResponse('Diganti dengan tipe lain'))
    .withItemResponse(q6.createResponse('Pernah'))
    .withItemResponse(q7.createResponse('Excel'))
    .withItemResponse(q8.createResponse('Admin; ± 1 jam per pesanan'))
    .withItemResponse(q9.createResponse('Pernah, 2 kali'))
    .withItemResponse(q10.createResponse('Inventaris berkala setiap 6 bulan'))
    .withItemResponse(q11.createResponse('H-1 (pemasangan dilakukan sehari sebelum acara)'))
    .withItemResponse(q12.createResponse('5–10 event/bulan; puncak akhir tahun mencapai 5–15 event/bulan'))
    .withItemResponse(q13.createResponse('± 8 kali/tahun'))
    .withItemResponse(q14.createResponse('Pernah; prioritas diberikan kepada klien dengan kebutuhan item terbanyak'))
    .withItemResponse(q15.createResponse('Moving head beam'))
    .withItemResponse(q16.createResponse('56 unit; penambahan terakhir pada bulan Agustus'))
    .withItemResponse(q17.createResponse('20% dari nilai DP; contoh: DP Rp5.000.000, potongan Rp1.000.000'))
    .withItemResponse(q18.createResponse('Saat DP dibayar'))
    .withItemResponse(q19.createResponse('Maksimal H-7 sebelum acara; jika tidak dibayar, jadwal dilepas'))
    .withItemResponse(q20.createResponse('H-7: dibatalkan apabila tanggal tersebut sudah tidak available'))
    .withItemResponse(q21.createResponse('5 kali/tahun; alasan utama: tanggal tidak available'))
    .withItemResponse(q22.createResponse('Ya, langsung ditawarkan ke klien lain'))
    .withItemResponse(q23.createResponse('1–5 kali/tahun; peralatan yang ditambah biasanya parled atau fresnel'))
    .withItemResponse(q24.createResponse('Pernah'))
    .withItemResponse(q25.createResponse('Tidak pernah; apabila terjadi, biaya tetap sama atau booking dibatalkan'))
    .withItemResponse(q26.createResponse('Sisa peralatan per jenis'))
    .withItemResponse(q27.createResponse('Ya, membutuhkan'))
    .withItemResponse(q28.createResponse('Admin dan pemilik; melalui perangkat komputer/laptop'))
    .submit();

  Logger.log('=== GOOGLE FORM BERHASIL DIBUAT & 1 RESPONS TERISI OTOMATIS ===');
  Logger.log('Link Edit Form (cek tab Responses): ' + form.getEditUrl());
  Logger.log('Link Isi Form (untuk Responden): ' + form.getPublishedUrl());
}
