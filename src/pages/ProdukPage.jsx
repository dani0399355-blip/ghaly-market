import React, { useState, useEffect, useRef } from 'react';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { playBeep } from '../utils/sound';

export default function ProdukPage({ produkDB, setProdukDB, kodeAwal, clearKodeAwal }) {
  const [kode, setKode] = useState('');
  const [nama, setNama] = useState('');
  const [harga, setHarga] = useState('');
  const [tanpaBarcode, setTanpaBarcode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const fileInputRef = useRef(null);

  // Buat kode otomatis unik untuk produk tanpa barcode (NON-XXXX)
  const generateKodeNonBarcode = () => {
    let kandidat = '';
    do {
      const acak = Math.floor(1000 + Math.random() * 9000);
      kandidat = `NON-${acak}`;
    } while (produkDB[kandidat]);
    return kandidat;
  };

  // Jika diarahkan dari tab kasir karena barcode belum terdaftar
  useEffect(() => {
    if (kodeAwal) {
      setTanpaBarcode(false);
      setIsEditing(false);
      setKode(kodeAwal);
      setNama('');
      setHarga('');
      clearKodeAwal();
    }
  }, [kodeAwal, clearKodeAwal]);

  const toggleTanpaBarcode = (checked) => {
    setTanpaBarcode(checked);
    setIsEditing(false);
    if (checked) {
      setKode(generateKodeNonBarcode());
    } else {
      setKode('');
    }
  };

  const scanUntukDaftar = async () => {
    try {
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted') return alert('Izin kamera ditolak.');
      const { barcodes } = await BarcodeScanner.scan();
      if (barcodes && barcodes.length > 0) {
        playBeep();
        const hasil = barcodes[0].rawValue;
        setTanpaBarcode(false);
        setKode(hasil);
        if (produkDB[hasil]) {
          setIsEditing(true);
          setNama(produkDB[hasil].nama);
          setHarga(String(produkDB[hasil].harga));
        } else {
          setIsEditing(false);
          setNama('');
          setHarga('');
        }
      }
    } catch (e) {
      if (!String(e).includes('canceled')) {
        alert('Scan dibatalkan / gagal.');
      }
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setNama('');
    setHarga('');
    if (tanpaBarcode) {
      setKode(generateKodeNonBarcode());
    } else {
      setKode('');
    }
  };

  const simpanProduk = (e) => {
    e.preventDefault();
    const cleanKode = kode.trim();
    if (!cleanKode || !nama.trim() || !harga) {
      return alert('Kode, nama barang, dan harga wajib diisi!');
    }

    setProdukDB((prev) => ({
      ...prev,
      [cleanKode]: { nama: nama.trim(), harga: parseInt(harga, 10) }
    }));

    alert(isEditing ? `Data "${nama.trim()}" berhasil diperbarui!` : `Produk "${nama.trim()}" tersimpan!`);
    resetForm();
  };

  const mulaiEditProduk = (kodeItem, info) => {
    setKode(kodeItem);
    setNama(info.nama);
    setHarga(String(info.harga));
    setTanpaBarcode(kodeItem.startsWith('NON-'));
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hapusProduk = (kodeItem, namaItem) => {
    if (window.confirm(`Hapus produk "${namaItem}" dari database?`)) {
      setProdukDB((prev) => {
        const salinan = { ...prev };
        delete salinan[kodeItem];
        return salinan;
      });
      if (kode === kodeItem) resetForm();
    }
  };

  // BACKUP: Download file JSON & salin ke clipboard sebagai cadangan
  const handleBackupDownload = async () => {
    const jsonStr = JSON.stringify(produkDB, null, 2);
    const tgl = new Date().toISOString().slice(0, 10);
    const fileName = `backup-ghaly-market-${tgl}.json`;

    try {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {}

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(jsonStr);
        alert(`Backup siap!\nFile "${fileName}" diunduh & teks backup otomatis disalin ke Clipboard HP (bisa kamu paste ke WhatsApp/Catatan untuk simpanan).`);
        return;
      } catch (e) {}
    }
    alert(`File backup "${fileName}" berhasil dibuat!`);
  };

  // RESTORE DARI FILE .JSON
  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      prosesRestoreJson(event.target.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // PROSES PENGGABUNGAN DATA RESTORE
  const prosesRestoreJson = (rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return alert('Format data backup tidak valid!');
      }

      const jumlahMasuk = Object.keys(parsed).length;
      if (jumlahMasuk === 0) return alert('File backup kosong.');

      const timpaSemua = window.confirm(
        `Ditemukan ${jumlahMasuk} produk dari file backup.\n\n` +
        `Tekan OK untuk MENGGABUNGKAN dengan data yang ada sekarang.\n` +
        `(Data produk lama tetap aman, produk baru akan ditambahkan).`
      );

      if (timpaSemua) {
        setProdukDB((prev) => ({ ...prev, ...parsed }));
        setRestoreText('');
        setShowBackupPanel(false);
        alert(`Berhasil memulihkan ${jumlahMasuk} produk!`);
      }
    } catch (err) {
      alert('Gagal membaca data backup. Pastikan format JSON benar.');
    }
  };

  const produkFiltered = Object.entries(produkDB).filter(([kodeItem, info]) => {
    const q = searchQuery.toLowerCase();
    return info.nama.toLowerCase().includes(q) || kodeItem.toLowerCase().includes(q);
  });

  return (
    <div style={{ padding: 16, flex: 1, overflowY: 'auto' }}>
      {/* FORM TAMBAH / EDIT PRODUK */}
      <form
        onSubmit={simpanProduk}
        style={{
          background: isEditing ? '#fefce8' : '#f9fafb',
          padding: 14,
          borderRadius: 10,
          marginBottom: 16,
          border: isEditing ? '1.5px solid #eab308' : '1px solid #e5e7eb'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>
            {isEditing ? '✏️ Edit Data Produk' : 'Tambah Produk Baru'}
          </h3>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 6, padding: '4px 8px', fontSize: 12, fontWeight: 'bold' }}
            >
              Batal Edit
            </button>
          )}
        </div>

        {/* PILIHAN BARANG TANPA BARCODE */}
        {!isEditing && (
          <label
            style={{
              display: 'flex', alignItems: 'center', gap: 8, background: '#e0f2fe',
              padding: '8px 10px', borderRadius: 8, marginBottom: 10, fontSize: 13,
              fontWeight: 'bold', color: '#0369a1', cursor: 'pointer'
            }}
          >
            <input
              type="checkbox"
              checked={tanpaBarcode}
              onChange={(e) => toggleTanpaBarcode(e.target.checked)}
              style={{ width: 16, height: 16 }}
            />
            Barang tanpa barcode (gula pasir, beras, curah)
          </label>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            type="text"
            placeholder="Kode Barcode"
            value={kode}
            readOnly={isEditing || tanpaBarcode}
            onChange={(e) => setKode(e.target.value)}
            style={{
              flex: 1, padding: 10, border: '1px solid #d1d5db', borderRadius: 8,
              background: isEditing || tanpaBarcode ? '#e5e7eb' : '#fff',
              color: '#111827', fontWeight: tanpaBarcode ? 'bold' : 'normal'
            }}
          />
          {!isEditing && !tanpaBarcode && (
            <button
              type="button"
              onClick={scanUntukDaftar}
              style={{ padding: '0 14px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 'bold' }}
            >
              📷 Scan
            </button>
          )}
        </div>

        <input
          type="text"
          placeholder="Nama Barang (misal: Gula Pasir 1kg / Indomie)"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', padding: 10, border: '1px solid #d1d5db', borderRadius: 8, marginBottom: 10 }}
        />

        <input
          type="number"
          placeholder="Harga Jual (Rp)"
          value={harga}
          onChange={(e) => setHarga(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', padding: 10, border: '1px solid #d1d5db', borderRadius: 8, marginBottom: 10 }}
        />

        <button
          type="submit"
          style={{
            width: '100%', padding: 12,
            background: isEditing ? '#ca8a04' : '#0f766e',
            color: '#fff', fontWeight: 'bold', border: 'none', borderRadius: 8
          }}
        >
          {isEditing ? 'SIMPAN PERUBAHAN' : 'SIMPAN PRODUK'}
        </button>
      </form>

      {/* TOMBOL BACKUP & RESTORE DATA */}
      <div style={{ marginBottom: 16 }}>
        <button
          type="button"
          onClick={() => setShowBackupPanel(!showBackupPanel)}
          style={{
            width: '100%', padding: 10, background: '#f3f4f6', border: '1px solid #d1d5db',
            borderRadius: 8, fontWeight: 'bold', fontSize: 13, color: '#374151',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}
        >
          <span>💾 Backup & Restore Data Produk</span>
          <span>{showBackupPanel ? '▲' : '▼'}</span>
        </button>

        {showBackupPanel && (
          <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderTop: 'none', borderRadius: '0 0 8px 8px', padding: 12 }}>
            <p style={{ fontSize: 12, color: '#4b5563', margin: '0 0 10px' }}>
              Simpan cadangan daftar produk agar aman saat ganti HP atau reset perangkat.
            </p>

            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                onClick={handleBackupDownload}
                style={{ flex: 1, padding: 10, background: '#0f766e', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12 }}
              >
                ⬇️ Backup / Salin Data
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ flex: 1, padding: 10, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12 }}
              >
                ⬆️ Restore dari File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                style={{ display: 'none' }}
              />
            </div>

            <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 4 }}>
              Atau tempel (paste) teks backup JSON di bawah ini:
            </div>
            <textarea
              rows="3"
              placeholder='Tempel teks backup {"899...": ...} di sini'
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', padding: 8, borderRadius: 6, border: '1px solid #d1d5db', fontSize: 12, marginBottom: 6 }}
            />
            {restoreText.trim() && (
              <button
                type="button"
                onClick={() => prosesRestoreJson(restoreText)}
                style={{ width: '100%', padding: 8, background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12 }}
              >
                Pulihkan dari Teks
              </button>
            )}
          </div>
        )}
      </div>

      {/* CARI & DAFTAR PRODUK TERSIMPAN */}
      <h3 style={{ fontSize: 14, color: '#4b5563', marginBottom: 8 }}>
        Daftar Produk Tersimpan ({Object.keys(produkDB).length})
      </h3>

      <input
        type="text"
        placeholder="🔍 Cari nama atau kode produk..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{
          width: '100%', boxSizing: 'border-box', padding: 10,
          border: '1px solid #d1d5db', borderRadius: 8, marginBottom: 10, fontSize: 13
        }}
      />

      {produkFiltered.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13, marginTop: 20 }}>
          Tidak ada produk yang cocok.
        </p>
      ) : (
        produkFiltered.map(([kodeItem, info]) => (
          <div
            key={kodeItem}
            style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: '1px solid #f3f4f6', gap: 8
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 'bold', fontSize: 14 }}>{info.nama}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>
                {kodeItem.startsWith('NON-') ? `Tanpa Barcode (${kodeItem})` : kodeItem}
              </div>
              <div style={{ fontWeight: 'bold', color: '#0f766e', fontSize: 13, marginTop: 2 }}>
                Rp {info.harga.toLocaleString('id-ID')}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => mulaiEditProduk(kodeItem, info)}
                style={{
                  padding: '6px 10px', background: '#fef3c7', color: '#b45309',
                  border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12
                }}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => hapusProduk(kodeItem, info.nama)}
                style={{
                  padding: '6px 10px', background: '#fee2e2', color: '#dc2626',
                  border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12
                }}
              >
                Hapus
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
