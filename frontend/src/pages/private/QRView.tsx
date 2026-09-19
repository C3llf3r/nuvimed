import { useEffect, useState, useRef } from 'react';
import { QrCode, Download, Share2, RefreshCw, Loader2, Check } from '../../components/icons';
import { QRCodeCanvas } from 'qrcode.react';
import api from '../../services/api';
import type { QRData } from '../../types';

export default function QRView() {
  const [qrData, setQrData] = useState<QRData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRegenModal, setShowRegenModal] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const fetchQR = async () => {
    try {
      const { data } = await api.get<QRData>('/api/v1/qr/current');
      setQrData(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQR();
  }, []);

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nuvimed-qr.png';
    a.click();
  };

  const handleShare = async () => {
    if (!qrData?.public_url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mi codigo QR NuviMed',
          text: 'Escanea este codigo para ver mi perfil medico de emergencia',
          url: qrData.public_url,
        });
      } catch {
        // user cancelled
      }
    } else {
      await navigator.clipboard.writeText(qrData.public_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRegen = async () => {
    setRegenerating(true);
    try {
      await api.post('/api/v1/qr/regenerate');
      await fetchQR();
      setShowRegenModal(false);
    } catch {
      // ignore
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <QrCode className="w-5 h-5 text-primary" />
        <h2 className="h-md text-gray-900">Mi Codigo QR</h2>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6 text-center">
        <div ref={qrRef} className="flex justify-center mb-4">
          {qrData?.public_url ? (
            <QRCodeCanvas value={qrData.public_url} size={220} level="H" />
          ) : (
            <div className="w-[220px] h-[220px] bg-gray-100 rounded-md flex items-center justify-center">
              <QrCode className="w-12 h-12 text-gray-300" />
            </div>
          )}
        </div>

        {qrData?.public_url && (
          <p className="text-xs text-gray-500 break-all mb-4 bg-gray-50 p-2 rounded-lg">
            {qrData.public_url}
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleDownload}
            disabled={!qrData}
            className="flex-1 py-3 bg-primary text-[#171717] rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Descargar PNG
          </button>
          <button
            onClick={handleShare}
            disabled={!qrData}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-success" />
                Copiado
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                Compartir
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-4">
        <h3 className="font-semibold text-gray-900 text-sm mb-2">Instrucciones de uso</h3>
        <ol className="text-xs text-gray-600 space-y-2 list-decimal list-inside">
          <li>Descarga o imprime el codigo QR.</li>
          <li>Colocalo en tu pulsera NuviMed.</li>
          <li>Comparte el enlace con tus contactos de emergencia.</li>
          <li>Mantien tu perfil medico actualizado.</li>
        </ol>
      </div>

      {qrData && (
        <div className="bg-white rounded-lg shadow-sm p-4">
          <div className="flex justify-between text-xs text-gray-500 mb-3">
            <span>Creado: {new Date(qrData.created_at).toLocaleDateString()}</span>
            <span>Descargas: {qrData.download_count}</span>
          </div>
          <button
            onClick={() => setShowRegenModal(true)}
            className="w-full py-2.5 border border-gray-300 text-gray-600 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Regenerar QR
          </button>
        </div>
      )}

      {showRegenModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full text-center">
            <RefreshCw className="w-10 h-10 text-orange-500 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-900 mb-2">Regenerar Codigo QR</h3>
            <p className="text-sm text-gray-500 mb-6">
              Al regenerar el QR, el codigo anterior dejara de funcionar. Las pulseras existentes necesitaran el nuevo codigo.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowRegenModal(false)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium text-sm hover:bg-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleRegen}
                disabled={regenerating}
                className="flex-1 py-2.5 bg-danger text-white-pure rounded-md font-medium text-sm hover:bg-danger-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {regenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Regenerar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
