import type { AppRoute } from '../types/rewear';

interface AboutViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-medium text-[#5C635A]">
          Tentang ReWear · Give Your Clothes a Second Life
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1C201B] [text-wrap:balance]">
          Menciptakan Ekosistem Preloved yang Transparan, Objektif, dan Sirkular
        </h1>
        <p className="text-base text-[#5C635A] leading-relaxed">
          ReWear adalah platform jual beli fashion dan barang pakai preloved yang mengintegrasikan
          analisis kondisi barang dan sistem rekomendasi harga untuk membantu penjual menentukan harga
          wajar sekaligus memberi kejelasan kondisi bagi pembeli.
        </p>
      </div>

      <div className="space-y-8 bg-white border border-[#E6E4DC] rounded-2xl p-6 sm:p-8">
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-[#1C201B]">
            01. Latar Belakang &amp; Permasalahan Harga Preloved
          </h2>
          <p className="text-sm text-[#3B403A] leading-relaxed">
            Banyak pakaian, sepatu, tas, dan hijab layak pakai menumpuk di lemari karena pemiliknya
            bingung menentukan harga jual yang adil. Jika dipatok terlalu tinggi, barang sulit laku;
            jika terlalu murah, penjual merasa dirugikan. Di sisi lain, calon pembeli kerap ragu
            karena deskripsi kondisi bersifat subjektif.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-[#1C201B]">
            02. Solusi ReWear &amp; Analisis Kondisi Terstruktur
          </h2>
          <p className="text-sm text-[#3B403A] leading-relaxed">
            Sebelum produk ditayangkan, ReWear memandu penjual melengkapi foto dan atribut khusus per
            kategori. Sistem menilai aspek kondisi spesifik sesuai kategori (misalnya sol dan keausan
            untuk sepatu, resleting dan sudut tas untuk tas, atau tarikan benang untuk hijab)
            menjadi skor 0–100.
          </p>
          <p className="text-sm text-[#3B403A] leading-relaxed">
            Berdasarkan skor kondisi, harga beli awal, lama penggunaan, dan kategori barang, mesin
            rekomendasi harga menghitung rentang harga jual dalam Rupiah secara transparan langsung
            di sisi klien tanpa ketergantungan backend server terpisah.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="p-5 rounded-xl bg-[#FBFBF8] border border-[#ECEAE2] space-y-2">
            <h3 className="text-base font-semibold text-[#1C201B]">Manfaat bagi Penjual</h3>
            <ul className="space-y-1.5 text-sm text-[#3B403A]">
              <li>• Penentuan harga lebih cepat dan terstruktur.</li>
              <li>• Formulir dinamis sesuai kategori barang.</li>
              <li>• Katalog langsung tersimpan dan sinkron di Firestore.</li>
              <li>• Manajemen stok, pesan pembeli, dan resi pengiriman terpadu.</li>
            </ul>
          </div>
          <div className="p-5 rounded-xl bg-[#FBFBF8] border border-[#ECEAE2] space-y-2">
            <h3 className="text-base font-semibold text-[#1C201B]">Manfaat bagi Pembeli</h3>
            <ul className="space-y-1.5 text-sm text-[#3B403A]">
              <li>• Rincian kondisi per bagian yang transparan.</li>
              <li>• Perbandingan harga penjual vs rekomendasi sistem.</li>
              <li>• Ulasan pembeli dan tanya jawab langsung ke penjual.</li>
              <li>• Pelacakan status pesanan hingga barang diterima.</li>
            </ul>
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-[#1C201B]">
            03. Kontribusi terhadap Sustainable Fashion &amp; Ekonomi Sirkular
          </h2>
          <p className="text-sm text-[#3B403A] leading-relaxed">
            Setiap barang preloved yang kembali dipakai membantu memperpanjang siklus hidup tekstil
            dan mengurangi limbah mode. Melalui ReWear, ekonomi sirkular menjadi kebiasaan harian yang
            praktis bagi mahasiswa, pekerja muda, dan masyarakat umum.
          </p>
        </section>

        <div className="p-5 rounded-xl bg-[#F4F6F1] border border-[#DCE2D6] space-y-1.5">
          <p className="text-sm font-semibold text-[#1C201B]">
            Arsitektur Serverless Firebase Firestore
          </p>
          <p className="text-xs text-[#3B403A] leading-relaxed">
            Katalog produk, akun pengguna, keranjang, favorit, ulasan, pesan pembeli, dan pesanan
            tersimpan langsung di Firebase Firestore sehingga aplikasi dapat dijalankan dan di-deploy
            100% sebagai frontend Vite statis (seperti di Vercel) tanpa backend server terpisah.
            Pembayaran (QRIS/COD) dan pelacakan nomor resi berjalan dalam mode simulasi interaktif.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="px-6 py-3 rounded-full bg-[#415A3E] text-white text-sm font-medium hover:bg-[#344A31]"
        >
          Jelajahi Produk
        </button>
        <button
          type="button"
          onClick={() => onNavigate('sell')}
          className="px-6 py-3 rounded-full border border-[#D8D5CB] bg-white text-sm font-medium text-[#1C201B] hover:border-[#415A3E]"
        >
          Mulai Jual Barang
        </button>
      </div>
    </div>
  );
}
