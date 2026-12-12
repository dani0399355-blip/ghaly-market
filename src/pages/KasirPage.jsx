import React, { useState } from 'react';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import { playBeep } from '../utils/sound';

export default function KasirPage({
  produkDB,
  keranjang,
  setKeranjang,
  totalQty,
  totalBelanja,
  bukaCheckout,
  onBarcodeBelumTerdaftar
}) {
  const [kodeManual, setKodeManual] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [lastScannedKode, setLastScannedKode] = useState(null);
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [searchProduk, setSearchProduk] = useState('');

  // Tambah item ke keranjang (default 1)
  const tambahKeKeranjang = (kode, dariScan = false) => {
    const cleanKode = kode.trim();
    if (!cleanKode) return;

    const barang = produkDB[cleanKode];
    if (!barang) {
      if (window.confirm(`Kode "${cleanKode}" belum terdaftar.\nDaftarkan barang ini sekarang?`)) {
        onBarcodeBelumTerdaftar(cleanKode);
      }
      return;
    }

    setKeranjang((prev) => {
      const ada = prev.find((item) => item.kode === cleanKode);
      if (ada) {
        return prev.map((item) =>
          item.kode === cleanKode ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [{ kode: cleanKode, nama: barang.nama, harga: barang.harga, qty: 1 }, ...prev];
    });

    if (dariScan) {
      setLastScannedKode(cleanKode);
    }
  };

  // Ubah qty langsung ke angka tertentu
  const setQtyItem = (kode, newQty) => {
    const qtyNum = parseInt(newQty, 10);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setKeranjang((prev) => prev.filter((item) => item.kode !== kode));
      if (lastScannedKode === kode) setLastScannedKode(null);
      return;
    }
    setKeranjang((prev) =>
      prev.map((item) => (item.kode === kode ? { ...item, qty: qtyNum } : item))
    );
  };

  // Tambah / kurang qty (-1 / +1)
  const ubahQty = (kode, delta) => {
    setKeranjang((prev) =>
      prev
        .map((item) =>
          item.kode === kode ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => {
          if (item.qty <= 0 && item.kode === lastScannedKode) {
            setLastScannedKode(null);
          }
          return item.qty > 0;
        })
    );
  };

  // Hapus 1 baris barang dari keranjang
  const hapusDariKeranjang = (kode) => {
    setKeranjang((prev) => prev.filter((item) => item.kode !== kode));
    if (lastScannedKode === kode) setLastScannedKode(null);
  };

  // Scan Kamera ML Kit
  const mulaiScanKamera = async () => {
    try {
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted') {
        alert('Izin kamera ditolak. Aktifkan izin kamera di pengaturan HP.');
        return;
      }

      setIsScanning(true);
      const { barcodes } = await BarcodeScanner.scan();
      setIsScanning(false);

      if (barcodes && barcodes.length > 0) {
        const hasilKode = barcodes[0].rawValue;
        playBeep();
        tambahKeKeranjang(hasilKode, true);
      }
    } catch (err) {
      setIsScanning(false);
      if (!String(err).includes('canceled')) {
        alert('Gagal membuka kamera: ' + err.message);
      }
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    tambahKeKeranjang(kodeManual, true);
    setKodeManual('');
  };

  // Ambil data item yang baru saja di-scan untuk banner cepat
  const lastScannedItem = lastScannedKode
    ? keranjang.find((item) => item.kode === lastScannedKode)
    : null;

  // Filter daftar produk untuk modal pilih barang manual
  const daftarProdukFiltered = Object.entries(produkDB).filter(([kode, info]) => {
    const q = searchProduk.toLowerCase();
    return info.nama.toLowerCase().includes(q) || kode.toLowerCase().includes(q);
  });

  return (
    <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* TOMBOL UTAMA: SCAN KAMERA & PILIH MANUAL */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <button
          onClick={mulaiScanKamera}
          disabled={isScanning}
          style={{
            flex: 2, padding: '15px 10px', background: '#0f766e', color: '#fff',
            fontSize: 15, fontWeight: 'bold', border: 'none', borderRadius: 10, cursor: 'pointer'
          }}
        >
          {isScanning ? 'Membuka Kamera...' : '📷 SCAN BARCODE'}
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchProduk('');
            setShowPickerModal(true);
          }}
          style={{
            flex: 1, padding: '15px 8px', background: '#0369a1', color: '#fff',
            fontSize: 13, fontWeight: 'bold', border: 'none', borderRadius: 10, cursor: 'pointer'
          }}
        >
          + Pilih Barang
        </button>
      </div>

      {/* BANNER OPSIONAL JUMLAH (MUNCUL OTOMATIS HABIS SCAN) */}
      {lastScannedItem && (
        <div
          style={{
            background: '#ecfdf5', border: '1.5px solid #10b981', borderRadius: 10,
            padding: '10px 12px', marginBottom: 12
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <div style={{ fontSize: 13, color: '#065f46' }}>
              Baru di-scan: <b>{lastScannedItem.nama}</b>
            </div>
            <button
              type="button"
              onClick={() => setLastScannedKode(null)}
              style={{ background: 'none', border: 'none', color: '#6b7280', fontWeight: 'bold', fontSize: 16 }}
            >
              ×
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#047857', fontWeight: 'bold' }}>Jumlah:</span>
            {[1, 2, 3, 5, 10].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setQtyItem(lastScannedItem.kode, num)}
                style={{
                  padding: '5px 10px', borderRadius: 6, border: '1px solid #10b981',
                  fontWeight: 'bold', fontSize: 13,
                  background: lastScannedItem.qty === num ? '#059669' : '#fff',
                  color: lastScannedItem.qty === num ? '#fff' : '#065f46'
                }}
              >
                {num}
              </button>
            ))}
            <input
              type="number"
              min="1"
              value={lastScannedItem.qty}
              onChange={(e) => setQtyItem(lastScannedItem.kode, e.target.value)}
              style={{
                width: 56, padding: '5px 6px', borderRadius: 6, border: '1px solid #10b981',
                textAlign: 'center', fontWeight: 'bold', fontSize: 13
              }}
            />
          </div>
        </div>
      )}

      {/* INPUT KODE MANUAL */}
      <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input
          type="text"
          placeholder="Atau ketik kode barcode..."
          value={kodeManual}
          onChange={(e) => setKodeManual(e.target.value)}
          style={{ flex: 1, padding: 10, border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14 }}
        />
        <button
          type="submit"
          style={{ padding: '0 14px', background: '#374151', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 'bold' }}
        >
          Tambah
        </button>
      </form>

      {/* DAFTAR KERANJANG */}
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ fontSize: 14, color: '#4b5563', margin: 0 }}>
            Keranjang Belanja ({totalQty} item)
          </h3>
          {keranjang.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Kosongkan semua barang di keranjang?')) {
                  setKeranjang([]);
                  setLastScannedKode(null);
                }
              }}
              style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 12, fontWeight: 'bold' }}
            >
              Kosongkan
            </button>
          )}
        </div>

        {keranjang.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: 40, fontSize: 14 }}>
            Belum ada barang di-scan atau dipilih.
          </p>
        ) : (
          keranjang.map((item) => (
            <div
              key={item.kode}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 0', borderBottom: '1px solid #f3f4f6', gap: 8
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', fontSize: 15 }}>{item.nama}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  Rp {item.harga.toLocaleString('id-ID')} x {item.qty} ={' '}
                  <b style={{ color: '#111827' }}>Rp {(item.harga * item.qty).toLocaleString('id-ID')}</b>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => ubahQty(item.kode, -1)}
                  style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid #d1d5db', background: '#f9fafb', fontWeight: 'bold' }}
                >
                  -
                </button>
                <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 'bold', fontSize: 14 }}>
                  {item.qty}
                </span>
                <button
                  type="button"
                  onClick={() => ubahQty(item.kode, 1)}
                  style={{ width: 30, height: 30, borderRadius: 6, border: '1px solid #d1d5db', background: '#f9fafb', fontWeight: 'bold' }}
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => hapusDariKeranjang(item.kode)}
                  title="Hapus barang"
                  style={{
                    width: 30, height: 30, borderRadius: 6, border: 'none',
                    background: '#fee2e2', color: '#dc2626', fontWeight: 'bold', marginLeft: 2
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* RINGKASAN & LANJUT BAYAR */}
      <div style={{ background: '#f3f4f6', padding: 14, borderRadius: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
          <span>TOTAL</span>
          <span style={{ color: '#0f766e' }}>Rp {totalBelanja.toLocaleString('id-ID')}</span>
        </div>

        <button
          onClick={bukaCheckout}
          style={{
            width: '100%', padding: 14, background: '#111827', color: '#fff',
            fontSize: 16, fontWeight: 'bold', border: 'none', borderRadius: 8
          }}
        >
          LANJUT BAYAR & NOTA →
        </button>
      </div>

      {/* MODAL PILIH BARANG MANUAL (UNTUK GULA PASIR / BARANG TANPA BARCODE) */}
      {showPickerModal && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50
          }}
        >
          <div
            style={{
              background: '#fff', width: '100%', maxWidth: 440, maxHeight: '82vh',
              borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Pilih Produk Terdaftar</h3>
              <button
                type="button"
                onClick={() => setShowPickerModal(false)}
                style={{ background: '#f3f4f6', border: 'none', borderRadius: 6, padding: '4px 10px', fontWeight: 'bold', fontSize: 16 }}
              >
                ×
              </button>
            </div>

            <input
              type="text"
              placeholder="Cari nama barang (misal: gula, beras)..."
              value={searchProduk}
              onChange={(e) => setSearchProduk(e.target.value)}
              autoFocus
              style={{
                width: '100%', boxSizing: 'border-box', padding: 11,
                border: '1.5px solid #0369a1', borderRadius: 8, marginBottom: 10, fontSize: 14
              }}
            />

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {daftarProdukFiltered.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: 13, marginTop: 20 }}>
                  Produk tidak ditemukan. Daftarkan dulu di tab PRODUK.
                </p>
              ) : (
                daftarProdukFiltered.map(([kode, info]) => (
                  <div
                    key={kode}
                    onClick={() => {
                      tambahKeKeranjang(kode, false);
                      setShowPickerModal(false);
                    }}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '12px 8px', borderBottom: '1px solid #f3f4f6', cursor: 'pointer'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: 14 }}>{info.nama}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        {kode.startsWith('NON-') ? 'Tanpa Barcode' : kode}
                      </div>
                    </div>
                    <div style={{ fontWeight: 'bold', color: '#0f766e', fontSize: 14 }}>
                      + Rp {info.harga.toLocaleString('id-ID')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
