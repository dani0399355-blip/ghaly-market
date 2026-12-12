import React, { useState } from 'react';
import { scanAndSelectBlePrinter, printNotaThermal } from '../utils/printer';

export default function CheckoutPage({
  keranjang,
  totalQty,
  totalBelanja,
  noNota,
  waktuNota,
  kembaliKeKasir,
  selesaiTransaksi
}) {
  const [uangBayar, setUangBayar] = useState('');
  const [selectedPrinter, setSelectedPrinter] = useState(() => {
    const saved = localStorage.getItem('ghaly_ble_printer');
    return saved ? JSON.parse(saved) : null;
  });
  const [isScanningBT, setIsScanningBT] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const nominalBayar = parseInt(uangBayar || '0', 10);
  const kembalian = nominalBayar - totalBelanja;

  const cariPrinter = async () => {
    setIsScanningBT(true);
    try {
      const printer = await scanAndSelectBlePrinter();
      setSelectedPrinter(printer);
      localStorage.setItem('ghaly_ble_printer', JSON.stringify(printer));
      alert(`Printer terhubung: ${printer.name}`);
    } catch (err) {
      if (!String(err.message).toLowerCase().includes('cancel')) {
        alert('Gagal mencari Bluetooth: ' + (err.message || JSON.stringify(err)));
      }
    } finally {
      setIsScanningBT(false);
    }
  };

  const handlePrint = async () => {
    if (!selectedPrinter) return alert('Tekan "Cari Printer" untuk memilih printer Bluetooth terlebih dahulu!');
    if (nominalBayar < totalBelanja) return alert('Uang pembeli masih kurang dari total belanja!');

    setIsPrinting(true);
    try {
      await printNotaThermal({
        deviceId: selectedPrinter.deviceId,
        noNota,
        waktuNota,
        keranjang,
        totalQty,
        totalBelanja,
        nominalBayar,
        kembalian
      });
      alert('Struk berhasil dicetak!');
    } catch (err) {
      alert('Gagal mencetak: ' + (err.message || JSON.stringify(err)) + '\nPastikan printer POS-H58 menyala & lokasi/Bluetooth HP aktif.');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div style={{ padding: 16, flex: 1, overflowY: 'auto' }}>
      {/* TOMBOL KEMBALI KE KERANJANG */}
      <button
        type="button"
        onClick={kembaliKeKasir}
        style={{
          background: 'none', border: 'none', color: '#0f766e', fontWeight: 'bold',
          fontSize: 14, padding: '0 0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center'
        }}
      >
        ← Kembali ke Keranjang
      </button>

      {/* PREVIEW NOTA DETAIL */}
      <div style={{ background: '#f9fafb', border: '1px dashed #9ca3af', borderRadius: 8, padding: 14, marginBottom: 16, fontFamily: 'monospace' }}>
        <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: 16 }}>GHALY MARKET</div>
        <div style={{ textAlign: 'center', fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Detail Nota Pembelian</div>
        <div style={{ fontSize: 12, borderTop: '1px dashed #d1d5db', borderBottom: '1px dashed #d1d5db', padding: '6px 0', marginBottom: 8 }}>
          <div>No. Nota : {noNota}</div>
          <div>Waktu    : {waktuNota}</div>
        </div>

        {keranjang.map((item) => (
          <div key={item.kode} style={{ marginBottom: 6, fontSize: 13 }}>
            <div style={{ fontWeight: 'bold' }}>{item.nama}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#374151' }}>
              <span>{item.qty} x Rp {item.harga.toLocaleString('id-ID')}</span>
              <span>Rp {(item.qty * item.harga).toLocaleString('id-ID')}</span>
            </div>
          </div>
        ))}

        <div style={{ borderTop: '1px dashed #d1d5db', paddingTop: 8, marginTop: 8, fontSize: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>TOTAL ({totalQty} item)</span>
            <span>Rp {totalBelanja.toLocaleString('id-ID')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span>UANG PEMBELI</span>
            <span>Rp {nominalBayar.toLocaleString('id-ID')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontWeight: 'bold', color: kembalian >= 0 ? '#0f766e' : '#dc2626' }}>
            <span>KEMBALIAN</span>
            <span>
              {nominalBayar === 0
                ? 'Rp 0'
                : kembalian >= 0
                ? `Rp ${kembalian.toLocaleString('id-ID')}`
                : `Kurang Rp ${Math.abs(kembalian).toLocaleString('id-ID')}`}
            </span>
          </div>
        </div>
      </div>

      {/* INPUT PEMBAYARAN */}
      <div style={{ marginBottom: 18 }}>
        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: 6, fontSize: 14 }}>
          Uang Tunai Pembeli (Rp):
        </label>
        <input
          type="number"
          placeholder="Masukkan nominal uang pembeli..."
          value={uangBayar}
          onChange={(e) => setUangBayar(e.target.value)}
          style={{
            width: '100%', boxSizing: 'border-box', padding: 14, fontSize: 18,
            fontWeight: 'bold', border: '2px solid #0f766e', borderRadius: 8, marginBottom: 8
          }}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button type="button" onClick={() => setUangBayar(String(totalBelanja))} style={{ padding: '8px 10px', background: '#ccfbf1', color: '#0f766e', border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12 }}>
            Uang Pas
          </button>
          {[10000, 20000, 50000, 100000].map((nom) => (
            <button
              key={nom}
              type="button"
              onClick={() => setUangBayar(String(nom))}
              style={{ padding: '8px 10px', background: '#f3f4f6', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 12, fontWeight: 'bold' }}
            >
              {nom.toLocaleString('id-ID')}
            </button>
          ))}
        </div>
      </div>

      {/* PENGATURAN & CARI PRINTER BLUETOOTH */}
      <div style={{ background: '#f3f4f6', padding: 12, borderRadius: 8, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Printer Terpilih:</div>
            <div style={{ fontWeight: 'bold', fontSize: 14 }}>
              {selectedPrinter ? `🖨️ ${selectedPrinter.name}` : 'Belum ada printer dipilih'}
            </div>
          </div>
          <button
            type="button"
            onClick={cariPrinter}
            disabled={isScanningBT}
            style={{ padding: '10px 14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 'bold', fontSize: 12 }}
          >
            {isScanningBT ? 'Mencari...' : '🔍 Cari Printer'}
          </button>
        </div>
      </div>

      {/* TOMBOL PRINT & SELESAI */}
      <button
        onClick={handlePrint}
        disabled={isPrinting}
        style={{
          width: '100%', padding: 16, background: '#0f766e', color: '#fff',
          fontSize: 16, fontWeight: 'bold', border: 'none', borderRadius: 8, marginBottom: 10
        }}
      >
        {isPrinting ? 'MENCETAK STRUK...' : '🖨️ PRINT NOTA (BLUETOOTH 58mm)'}
      </button>

      <button
        onClick={selesaiTransaksi}
        style={{
          width: '100%', padding: 14, background: '#111827', color: '#fff',
          fontSize: 15, fontWeight: 'bold', border: 'none', borderRadius: 8
        }}
      >
        ✓ SELESAI & TRANSAKSI BARU
      </button>
    </div>
  );
}
