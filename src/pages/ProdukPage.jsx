import React, { useState, useEffect } from 'react';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { playBeep } from '../utils/sound';

export default function ProdukPage({ produkDB, setProdukDB, kodeAwal, clearKodeAwal }) {
  const [kodeInput, setKodeInput] = useState('');
  const [namaInput, setNamaInput] = useState('');
  const [hargaInput, setHargaInput] = useState('');

  useEffect(() => {
    if (kodeAwal) {
      setKodeInput(kodeAwal);
      clearKodeAwal();
    }
  }, [kodeAwal, clearKodeAwal]);

  const handleScanDaftar = async () => {
    try {
      const { barcodes } = await BarcodeScanner.scan();
      if (barcodes.length > 0) {
        playBeep();
        setKodeInput(barcodes[0].rawValue);
      }
    } catch (err) {
      alert('Gagal scan: ' + err.message);
    }
  };

  const simpanProduk = (e) => {
    e.preventDefault();
    if (!kodeInput || !namaInput || !hargaInput) return alert('Isi semua data!');
    setProdukDB({
      ...produkDB,
      [kodeInput]: { nama: namaInput, harga: parseInt(hargaInput, 10) }
    });
    setKodeInput('');
    setNamaInput('');
    setHargaInput('');
    alert('Produk berhasil disimpan!');
  };

  return (
    <div style={{ padding: 16, flex: 1 }}>
      <form onSubmit={simpanProduk} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="Kode Barcode"
            value={kodeInput}
            onChange={(e) => setKodeInput(e.target.value)}
            style={{ flex: 1, padding: 12, border: '1px solid #d1d5db', borderRadius: 8 }}
          />
          <button
            type="button"
            onClick={handleScanDaftar}
            style={{ padding: '0 16px', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 'bold' }}
          >
            Scan
          </button>
        </div>
        <input
          type="text"
          placeholder="Nama Barang (misal: Sabun Mandi)"
          value={namaInput}
          onChange={(e) => setNamaInput(e.target.value)}
          style={{ padding: 12, border: '1px solid #d1d5db', borderRadius: 8 }}
        />
        <input
          type="number"
          placeholder="Harga (misal: 5000)"
          value={hargaInput}
          onChange={(e) => setHargaInput(e.target.value)}
          style={{ padding: 12, border: '1px solid #d1d5db', borderRadius: 8 }}
        />
        <button
          type="submit"
          style={{ padding: 14, background: '#111827', color: '#fff', fontWeight: 'bold', border: 'none', borderRadius: 8 }}
        >
          SIMPAN BARANG
        </button>
      </form>

      <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Barang Tersimpan:</h3>
      {Object.entries(produkDB).map(([kode, info]) => (
        <div key={kode} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
          <div>
            <div style={{ fontWeight: 'bold' }}>{info.nama}</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>{kode}</div>
          </div>
          <div style={{ fontWeight: 'bold', color: '#0f766e' }}>
            Rp {info.harga.toLocaleString('id-ID')}
          </div>
        </div>
      ))}
    </div>
  );
}
