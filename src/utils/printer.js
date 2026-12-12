import { BleClient } from '@capacitor-community/bluetooth-le';

// UUID layanan standar printer thermal BLE (sesuai printerPln.html)
const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e555'
];

// Cari & pilih printer Bluetooth lewat dialog pemindai perangkat BLE
export const scanAndSelectBlePrinter = async () => {
  await BleClient.initialize();
  const device = await BleClient.requestDevice({
    optionalServices: PRINTER_SERVICES
  });
  return {
    name: device.name || 'Printer Thermal 58mm',
    deviceId: device.deviceId
  };
};

// Format teks kiri-kanan pas 32 karakter (kertas 58mm)
const formatBaris = (kiri, kanan) => {
  const maxLen = 32;
  const sisa = maxLen - kiri.length - kanan.length;
  if (sisa <= 0) return `${kiri} ${kanan}\n`;
  return kiri + ' '.repeat(sisa) + kanan + '\n';
};

// Cetak nota ESC/POS ke POS-H58 via BLE
export const printNotaThermal = async ({
  deviceId,
  noNota,
  waktuNota,
  keranjang,
  totalQty,
  totalBelanja,
  nominalBayar,
  kembalian
}) => {
  await BleClient.initialize();
  await BleClient.connect(deviceId);

  // Cari service & characteristic yang bisa menerima tulisan (write)
  const services = await BleClient.getServices(deviceId);
  let targetService = null;
  let targetChar = null;

  for (const s of services) {
    for (const c of s.characteristics) {
      if (c.properties.write || c.properties.writeWithoutResponse) {
        targetService = s.uuid;
        targetChar = c.uuid;
        break;
      }
    }
    if (targetChar) break;
  }

  if (!targetService || !targetChar) {
    await BleClient.disconnect(deviceId);
    throw new Error('Karakteristik cetak tidak ditemukan pada printer ini.');
  }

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

  // Kirim per potongan 100 byte (sesuai logika chunk di printerPln.html)
  const encoded = new TextEncoder().encode(struk);
  const chunkSize = 100;

  for (let i = 0; i < encoded.length; i += chunkSize) {
    const slice = encoded.slice(i, i + chunkSize);
    const dataView = new DataView(slice.buffer);
    await BleClient.write(deviceId, targetService, targetChar, dataView);
  }

  setTimeout(async () => {
    try {
      await BleClient.disconnect(deviceId);
    } catch (e) {}
  }, 1200);
};
