import React from 'react';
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
          const mauDaftar = window.confirm(
            `Barcode (${kode}) belum terdaftar!\nMau daftarkan barang ini sekarang?`
          );
          if (mauDaftar) {
            onBarcodeBelumTerdaftar(kode);
          }
        }
      }
    } catch (err) {
      alert('Gagal membuka kamera: ' + err.message);
    }
  };

  return (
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

      <div style={{ borderTop: '2px solid #e5e7eb', paddingTop: 14, marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#6b7280', marginBottom: 4 }}>
          <span>Total Item:</span>
          <span>{totalQty} pcs</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 'bold', marginBottom: 12 }}>
          <span>TOTAL:</span>
          <span style={{ color: '#0f766e' }}>Rp {totalBelanja.toLocaleString('id-ID')}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setKeranjang([])}
            style={{
              padding: 14, background: '#fee2e2', color: '#dc2626',
              fontWeight: 'bold', border: 'none', borderRadius: 8
            }}
          >
            Hapus
          </button>
          <button
            onClick={bukaCheckout}
            style={{
              flex: 1, padding: 14, background: '#111827', color: '#fff',
              fontSize: 16, fontWeight: 'bold', border: 'none', borderRadius: 8
            }}
          >
            LANJUT BAYAR & NOTA →
          </button>
        </div>
      </div>
    </div>
  );
}
