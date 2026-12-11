import { BluetoothSerial } from '@e-is/capacitor-bluetooth-serial';

// Cari perangkat Bluetooth yang menyala / sudah paired
export const scanBluetoothDevices = async () => {
  await BluetoothSerial.enable();
  const paired = await BluetoothSerial.list();
  const unpaired = await BluetoothSerial.discoverUnpaired();

  const semua = [...(paired.devices || []), ...(unpaired.devices || [])];
  return Array.from(
    new Map(semua.map((d) => [d.address || d.id, d])).values()
  );
};

// Format teks kiri-kanan pas 32 karakter (kertas 58mm)
const formatBaris = (kiri, kanan) => {
  const maxLen = 32;
  const sisa = maxLen - kiri.length - kanan.length;
  if (sisa <= 0) return `${kiri} ${kanan}\n`;
  return kiri + ' '.repeat(sisa) + kanan + '\n';
};

// Cetak nota ESC/POS ke POS-H58
export const printNotaThermal = async ({
  printerAddress,
  noNota,
  waktuNota,
  keranjang,
  totalQty,
  totalBelanja,
  nominalBayar,
  kembalian
}) => {
  await BluetoothSerial.connect({ address: printerAddress });

  const ESC = '\x1B';
  const GS = '\x1D';
  const initPrinter = ESC + '@';
  const alignCenter = ESC + 'a' + '\x01';
  const alignLeft = ESC + 'a' + '\x00';
  const boldOn = ESC + 'E' + '\x01';
  const boldOff = ESC + 'E' + '\x00';
  const doubleHeight = GS + '!' + '\x01';
  const normalSize = GS + '!' + '\x00';

  let struk = initPrinter;
  struk += alignCenter + boldOn + doubleHeight + 'GHALY MARKET\n' + normalSize + boldOff;
  struk += 'Struk Pembayaran Kasir\n';
  struk += '--------------------------------\n';
  struk += alignLeft;
  struk += `No  : ${noNota}\n`;
  struk += `Tgl : ${waktuNota}\n`;
  struk += '--------------------------------\n';

  keranjang.forEach((item) => {
    struk += `${item.nama}\n`;
    const kiri = `${item.qty} x ${item.harga.toLocaleString('id-ID')}`;
    const kanan = (item.qty * item.harga).toLocaleString('id-ID');
    struk += formatBaris(kiri, kanan);
  });

  struk += '--------------------------------\n';
  struk += formatBaris(`Total (${totalQty} item)`, `Rp ${totalBelanja.toLocaleString('id-ID')}`);
  struk += formatBaris('Tunai', `Rp ${nominalBayar.toLocaleString('id-ID')}`);
  struk += boldOn;
  struk += formatBaris('Kembali', `Rp ${kembalian.toLocaleString('id-ID')}`);
  struk += boldOff;
  struk += '--------------------------------\n';
  struk += alignCenter;
  struk += 'Terima Kasih Telah Berbelanja\n';
  struk += 'Barang yg dibeli tdk dpt ditukar\n\n\n\n';

  await BluetoothSerial.write({ data: struk });

  setTimeout(async () => {
    try {
      await BluetoothSerial.disconnect();
    } catch (e) {}
  }, 1500);
};
