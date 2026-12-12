import React from 'react';

export default function Navbar({ tab, setTab, jumlahProduk }) {
  return (
    <>
      <header style={{ background: '#0f766e', color: '#fff', padding: '16px', textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 1 }}>GHALY MARKET</h1>
        <p style={{ margin: '4px 0 0', fontSize: 12, opacity: 0.85 }}>Kasir Scan & Struk Bluetooth</p>
      </header>

      <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb' }}>
        <button
          onClick={() => setTab('kasir')}
          style={{
            flex: 1, padding: 14, border: 'none', fontWeight: 'bold', fontSize: 14,
            background: (tab === 'kasir' || tab === 'checkout') ? '#ccfbf1' : '#fff',
            color: (tab === 'kasir' || tab === 'checkout') ? '#0f766e' : '#6b7280'
          }}
        >
          TRANSAKSI
        </button>
        <button
          onClick={() => setTab('produk')}
          style={{
            flex: 1, padding: 14, border: 'none', fontWeight: 'bold', fontSize: 14,
            background: tab === 'produk' ? '#ccfbf1' : '#fff',
            color: tab === 'produk' ? '#0f766e' : '#6b7280'
          }}
        >
          PRODUK ({jumlahProduk})
        </button>
      </div>
    </>
  );
}
