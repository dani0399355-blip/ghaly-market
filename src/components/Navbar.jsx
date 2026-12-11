import React from 'react';

export default function Navbar({ tab, setTab, bukaCheckout, jumlahProduk }) {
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
            flex: 1, padding: 13, border: 'none', fontWeight: 'bold', fontSize: 13,
            background: tab === 'kasir' ? '#ccfbf1' : '#fff',
            color: tab === 'kasir' ? '#0f766e' : '#6b7280'
          }}
        >
          1. SCAN KASIR
        </button>
        <button
          onClick={bukaCheckout}
          style={{
            flex: 1, padding: 13, border: 'none', fontWeight: 'bold', fontSize: 13,
            background: tab === 'checkout' ? '#ccfbf1' : '#fff',
            color: tab === 'checkout' ? '#0f766e' : '#6b7280'
          }}
        >
          2. NOTA & PRINT
        </button>
        <button
          onClick={() => setTab('produk')}
          style={{
            flex: 1, padding: 13, border: 'none', fontWeight: 'bold', fontSize: 13,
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
