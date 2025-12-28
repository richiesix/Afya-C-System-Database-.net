import React, { useState, useEffect, useRef } from 'react';

interface BarcodeScannerProps {
  onBarcodeDetected: (barcode: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onBarcodeDetected, onClose, isOpen }) => {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);


  useEffect(() => {
    if (isOpen && scanning) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isOpen, scanning]);

  const startScanner = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setError(null);
      }
    } catch (err) {
      setError('Camera access denied. Please allow camera access to scan barcodes.');
      console.error('Camera access error:', err);
    }
  };

  const stopScanner = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleManualInput = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const barcode = formData.get('barcode') as string;
    if (barcode.trim()) {
      onBarcodeDetected(barcode.trim());
      onClose();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Handle hardware barcode scanner input (usually ends with Enter)
    if (e.key === 'Enter' && e.currentTarget.value.trim()) {
      onBarcodeDetected(e.currentTarget.value.trim());
      e.currentTarget.value = '';
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Barcode Scanner</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
            {error}
          </div>
        )}

        {/* Camera Scanner */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-sm font-medium">Camera Scanner</h3>
            <button
              onClick={() => setScanning(!scanning)}
              className={`px-3 py-1 rounded text-sm ${
                scanning 
                  ? 'bg-red-600 text-white' 
                  : 'bg-blue-600 text-white'
              }`}
            >
              {scanning ? 'Stop' : 'Start'} Camera
            </button>
          </div>
          
          {scanning && (
            <div className="relative border-2 border-gray-300 rounded-lg overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-48 object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="border-2 border-blue-500 w-48 h-32 rounded-lg"></div>
              </div>
            </div>
          )}
        </div>

        {/* Manual Input */}
        <div className="mb-4">
          <h3 className="text-sm font-medium mb-2">Manual Input</h3>
          <form onSubmit={handleManualInput}>
            <div className="flex gap-2">
              <input
                type="text"
                name="barcode"
                placeholder="Enter barcode manually"
                onKeyPress={handleKeyPress}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Scan
              </button>
            </div>
          </form>
        </div>

        {/* Hardware Scanner Instructions */}
        <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-md">
          <p className="font-medium mb-1">Hardware Barcode Scanner:</p>
          <p>Connect your barcode scanner and scan directly into the input field above. 
             The scanner will automatically submit when it detects a barcode.</p>
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner; 