import { useEffect, useRef } from 'react';

export default function ScannerView({ onScanResult, onBack }) {
  const videoRef = useRef(null);

  useEffect(() => {
    let stream = null;

    const startCamera = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Error accessing camera: ", err);
          // Note: Toast not available here, alert is acceptable for critical camera errors
          console.warn("Tidak bisa mengakses kamera. Pastikan Anda telah memberikan izin.");
          onBack();
        }
      }
    };

    startCamera();

    // Simulate a scan happening at a random time between 2 and 8 seconds
    const scanTime = 2000 + Math.random() * 6000;

    const scanTimer = setTimeout(() => {
      clearTimeout(timeoutTimer); // Scan happened, so clear the timeout timer
      const isSuccess = Math.random() > 0.2; // 80% success rate
      onScanResult(isSuccess ? 'success' : 'failure');
    }, scanTime);

    // If nothing is scanned within 10 seconds, timeout
    const timeoutTimer = setTimeout(() => {
      clearTimeout(scanTimer); // Timeout happened, so clear the scan timer
      onScanResult('timeout');
    }, 10000);

    return () => {
      clearTimeout(scanTimer);
      clearTimeout(timeoutTimer);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [onScanResult, onBack]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-50 p-4">
      <div className="relative w-full max-w-md h-auto bg-black rounded-lg overflow-hidden shadow-2xl">
        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover"></video>

        <div className="absolute inset-0 bg-black bg-opacity-40"></div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4">
          <div className="w-60 h-60 border-4 border-white rounded-lg relative">
            <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-indigo-500 rounded-tl-lg"></div>
            <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-indigo-500 rounded-tr-lg"></div>
            <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-indigo-500 rounded-bl-lg"></div>
            <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-indigo-500 rounded-br-lg"></div>
          </div>
          <p className="mt-6 text-lg font-semibold text-center drop-shadow-lg">
            Arahkan kamera ke QR Code pelanggan
          </p>
          <p className="mt-2 text-sm text-gray-300 animate-pulse">Memindai...</p>
        </div>
        <button
          onClick={onBack}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-800 bg-opacity-70 text-white font-bold py-2 px-6 rounded-md"
        >
          Batal
        </button>
      </div>
    </div>
  );
}
