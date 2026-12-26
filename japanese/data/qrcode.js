// Loads qrcodejs (https://github.com/davidshimjs/qrcodejs) on first use and returns
// its global QRCode constructor. Only pages that show a QR code download it.

const SRC = 'https://cdn.jsdelivr.net/gh/davidshimjs/qrcodejs@gh-pages/qrcode.min.js';

let loading = null;

export function loadQrLib() {
  if (window.QRCode) return Promise.resolve(window.QRCode);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SRC;
      script.async = true;
      script.onload = () => (window.QRCode ? resolve(window.QRCode) : reject(new Error('QRCode missing')));
      script.onerror = () => reject(new Error('Could not load the QR library'));
      document.head.appendChild(script);
    });
    // offline: allow a retry later
    loading.catch(() => { loading = null; });
  }
  return loading;
}
