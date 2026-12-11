import React, { useState, useEffect } from 'react';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';

export default function App() {
  // Tab aktif: 'kasir' atau 'produk'
  const [tab, setTab] = useState('kasir');

  // Database produk disimpan di LocalStorage HP
  const [produkDB, setProdukDB] = useState(() => {
    const saved = localStorage.getItem('ghaly_produk');
    return saved ? JSON.parse(saved) : {
      "8991002101234": { nama: "Contoh Kecap 1 Renceng", harga: 6000 }
    };
  });

  // Keranjang belanja saat ini
  const [keranjang, setKeranjang] = useState([]);

  // Form tambah produk
  const [kodeInput, setKodeInput] = useState('');
  const [namaInput, setNamaInput] = useState('');
  const [hargaInput, setHargaInput] = useState('');

  // Simpan database tiap ada perubahan
  useEffect(() => {
    localStorage.setItem('ghaly_produk', JSON.stringify(produkDB));
  }, [produkDB]);

  // Fungsi bunyi Bip sederhana pakai Web Audio API
  const playBeep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {}
  };

  // Scan untuk Kasir (Hitung Belanjaan)
  const handleScanKasir = async () => {
    try {
      const { barcodes } = await BarcodeScanner.scan();
      if (barcodes.length > 0) {
        const kode = barcodes[0].rawValue;
        const item = produkDB[kode];

        if (item) {
          playBeep();
          setKeranjang((prev) => {
            const ada = prev.find((p) => p.kode === kode);
            if (ada) {
              return prev.map((p) =>
                p.kode === kode ? { ...p, qty: p.qty + 1 } : p
              );
            }
            return [...prev, { kode, nama: item.nama, harga: item.harga, qty: 1 }];
          });
        } else {
          // Jika barang belum terdaftar, tawarkan langsung daftar
          const mauDaftar = window.confirm(
            `Barcode (${kode}) belum terdaftar!\nMau daftarkan barang ini sekarang?`
          );
          if (mauDaftar) {
            setKodeInput(kode);
            setTab('produk');
          }
        }
      }
    } catch (err) {
      alert('Gagal membuka kamera: ' + err.message);
    }
  };

  // Scan Barcode saat mau mendaftarkan produk baru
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

  // Simpan Produk ke Database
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

  // Hitung Total Belanja
  const totalBelanja = keranjang.reduce((sum, item) => sum + item.harga * item.qty, 0);

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      
      {/* HEADER POLOSAN GHALY MARKET */}
      <header style={{ background: '#0f766e', color: '#fff', padding: '18px 16px', textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 1 }}>GHALY MARKET</h1>
        <p style={{ margin: '4px 0 0', fontSize: 12, opacity: 0.85 }}>Kasir Scan Mandiri</p>
      </header>

      {/* NAVIGASI TAB */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb' }}>
        <button
          onClick={() => setTab('kasir')}
          style={{
            flex: 1, padding: 14, border: 'none', fontWeight: 'bold',
            background: tab === 'kasir' ? '#ccfbf1' : '#fff',
            color: tab === 'kasir' ? '#0f766e' : '#6b7280'
          }}
        >
          SCAN KASIR
        </button>
        <button
          onClick={() => setTab('produk')}
          style={{
            flex: 1, padding: 14, border: 'none', fontWeight: 'bold',
            background: tab === 'produk' ? '#ccfbf1' : '#fff',
            color: tab === 'produk' ? '#0f766e' : '#6b7280'
          }}
        >
          DAFTAR PRODUK ({Object.keys(produkDB).length})
        </button>
      </div>

      {/* HALAMAN 1: KASIR SCAN */}
      {tab === 'kasir' && (
        <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column' }}>
          <button
            onClick={handleScanKasir}
            style={{
              width: '100%', padding: 18, background: '#0f766e', color: '#fff',
              fontSize: 18, fontWeight: 'bold', border: 'none', borderRadius: 10, marginBottom: 16
            }}
          >
            📷 SCAN BARANG
          </button>

          {/* List Keranjang */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {keranjang.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: 40 }}>
                Belum ada barang di-scan. Tekan tombol di atas untuk mulai.
              </p>
            ) : (
              keranjang.map((item) => (
                <div key={item.kode} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{item.nama}</div>
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                      Rp {item.harga.toLocaleString('id-ID')} x {item.qty}
                    </div>
                  </div>
                  <div style={{ fontWeight: 'bold', alignSelf: 'center' }}>
                    Rp {(item.harga * item.qty).toLocaleString('id-ID')}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Total & Tombol Reset */}
          <div style={{ borderTop: '2px solid #e5e7eb', paddingTop: 14, marginTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 'bold', marginBottom: 12 }}>
              <span>TOTAL:</span>
              <span style={{ color: '#0f766e' }}>Rp {totalBelanja.toLocaleString('id-ID')}</span>
            </div>
            <button
              onClick={() => setKeranjang([])}
              style={{
                width: '100%', padding: 14, background: '#dc2626', color: '#fff',
                fontWeight: 'bold', border: 'none', borderRadius: 8
              }}
            >
              SELESAI / RESET HITUNGAN
            </button>
          </div>
        </div>
      )}

      {/* HALAMAN 2: TAMBAH & DAFTAR PRODUK */}
      {tab === 'produk' && (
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
      )}
    </div>
  );
}
