import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import KasirPage from './pages/KasirPage';
import CheckoutPage from './pages/CheckoutPage';
import ProdukPage from './pages/ProdukPage';

export default function App() {
  const [tab, setTab] = useState('kasir');

  const [produkDB, setProdukDB] = useState(() => {
    const saved = localStorage.getItem('ghaly_produk');
    return saved ? JSON.parse(saved) : {
      "8991002109490": { nama: "Fresco Kopi Susu", harga: 1500 }
    };
  });

  const [keranjang, setKeranjang] = useState([]);
  const [kodeBaruDariScan, setKodeBaruDariScan] = useState('');
  const [noNota, setNoNota] = useState('');
  const [waktuNota, setWaktuNota] = useState('');

  useEffect(() => {
    localStorage.setItem('ghaly_produk', JSON.stringify(produkDB));
  }, [produkDB]);

  const totalBelanja = keranjang.reduce((sum, item) => sum + item.harga * item.qty, 0);
  const totalQty = keranjang.reduce((sum, item) => sum + item.qty, 0);

  const bukaCheckout = () => {
    if (keranjang.length === 0) return alert('Keranjang masih kosong!');
    const now = new Date();
    const kodeTrx = 'GM-' + now.getFullYear().toString().slice(-2) +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0') + '-' +
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    const tglStr = now.toLocaleDateString('id-ID', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    setNoNota(kodeTrx);
    setWaktuNota(tglStr);
    setTab('checkout');
  };

  const selesaiTransaksi = () => {
    setKeranjang([]);
    setTab('kasir');
  };

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <Navbar
        tab={tab}
        setTab={setTab}
        jumlahProduk={Object.keys(produkDB).length}
      />

      {tab === 'kasir' && (
        <KasirPage
          produkDB={produkDB}
          keranjang={keranjang}
          setKeranjang={setKeranjang}
          totalQty={totalQty}
          totalBelanja={totalBelanja}
          bukaCheckout={bukaCheckout}
          onBarcodeBelumTerdaftar={(kode) => {
            setKodeBaruDariScan(kode);
            setTab('produk');
          }}
        />
      )}

      {tab === 'checkout' && (
        <CheckoutPage
          keranjang={keranjang}
          totalQty={totalQty}
          totalBelanja={totalBelanja}
          noNota={noNota}
          waktuNota={waktuNota}
          kembaliKeKasir={() => setTab('kasir')}
          selesaiTransaksi={selesaiTransaksi}
        />
      )}

      {tab === 'produk' && (
        <ProdukPage
          produkDB={produkDB}
          setProdukDB={setProdukDB}
          kodeAwal={kodeBaruDariScan}
          clearKodeAwal={() => setKodeBaruDariScan('')}
        />
      )}
    </div>
  );
}
