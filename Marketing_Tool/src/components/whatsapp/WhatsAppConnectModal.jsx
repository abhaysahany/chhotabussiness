import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  MessageCircle,
  QrCode,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';
import { apiRequest } from '../../services/api';

// Set to false later when the live WhatsApp QR gateway is ready to be enabled.
const WHATSAPP_QR_COMING_SOON = true;

export default function WhatsAppConnectModal({ open, onClose, onConnected }) {
  const [status, setStatus] = useState('loading'); // loading | disconnected | qr_ready | connected | gateway_offline
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const res = await apiRequest('/whatsapp-gateway/status');
      setStatus(res.status || 'disconnected');
      setQrDataUrl(res.qr_data_url || '');
      setPhone(res.phone || '');
      setName(res.name || '');
      setError('');

      if (res.status === 'connected') {
        onConnected?.(res);
      }
      return res;
    } catch (err) {
      setError(err.message || 'Failed to check WhatsApp status.');
      return null;
    }
  }, [onConnected]);

  const startQrSession = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/whatsapp-gateway/connect', { method: 'POST' });
      setStatus(res.status || 'connecting');
      setQrDataUrl(res.qr_data_url || '');
      setPhone(res.phone || '');
      setName(res.name || '');
      if (res.status === 'connected') {
        onConnected?.(res);
      }
    } catch (err) {
      setStatus('gateway_offline');
      setError(err.message || 'WhatsApp Gateway server is offline.');
    } finally {
      setBusy(false);
    }
  }, [onConnected]);

  useEffect(() => {
    if (!open || WHATSAPP_QR_COMING_SOON) return undefined;

    let active = true;
    (async () => {
      const current = await checkStatus();
      if (!active) return;
      if (current && current.gateway_online && current.status === 'disconnected') {
        await startQrSession();
      }
    })();

    const timer = setInterval(() => {
      checkStatus();
    }, 3000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, checkStatus, startQrSession]);

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect your linked WhatsApp account?')) return;
    setBusy(true);
    try {
      await apiRequest('/whatsapp-gateway/logout', { method: 'POST' });
      setStatus('disconnected');
      setQrDataUrl('');
      setPhone('');
      setName('');
      onConnected?.({ status: 'disconnected', phone: '' });
    } catch (err) {
      setError(err.message || 'Could not disconnect.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="modal-backdrop" style={{ zIndex: 1100 }} onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 460, width: '94vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: '#dcfce7',
                color: '#15803d',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QrCode size={16} />
            </span>
            <h3 style={{ margin: 0, fontSize: 16 }}>Connect Your WhatsApp</h3>
          </div>
          <button type="button" className="header-icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ textAlign: 'center', padding: '18px 22px' }}>
          {WHATSAPP_QR_COMING_SOON ? (
            <div style={{ padding: '14px 4px 8px' }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: '#eef2ff',
                  color: '#4f46e5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <Clock size={26} />
              </div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: '#fef3c7',
                  color: '#92400e',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                Coming Soon
              </div>
              <h4 style={{ margin: '0 0 8px', fontSize: 16.5, fontWeight: 700, color: '#0f172a' }}>
                WhatsApp QR Connect is Coming Soon
              </h4>
              <p style={{ margin: '0 0 18px', fontSize: 13, color: '#475569', lineHeight: 1.55 }}>
                We are currently upgrading direct WhatsApp QR scanning and automated messaging. This feature will be available soon — meanwhile, you can continue using <strong>Send WhatsApp</strong> directly on your contacts.
              </p>
              <button type="button" className="btn btn-primary" onClick={onClose} style={{ minWidth: 120 }}>
                Got It
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="alert-error" style={{ marginBottom: 14, textAlign: 'left' }}>
                  {error}
                </div>
              )}

              {status === 'connected' ? (
            <div style={{ padding: '10px 0' }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                }}
              >
                <CheckCircle2 size={28} />
              </div>
              <h4 style={{ margin: '0 0 4px', fontSize: 16, color: '#111827' }}>
                WhatsApp Connected
              </h4>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: '#475569' }}>
                {name ? `${name} • ` : ''}+{phone}
              </p>
              <p style={{ margin: '0 0 16px', fontSize: 12.5, color: '#64748b' }}>
                Now you can send WhatsApp messages &amp; images directly from Contacts and Template Library without leaving this website.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ color: '#dc2626', borderColor: '#fecaca' }}
                  onClick={handleDisconnect}
                  disabled={busy}
                >
                  <LogOut size={14} />
                  <span>Disconnect</span>
                </button>
                <button type="button" className="btn btn-primary" onClick={onClose}>
                  <span>Done</span>
                </button>
              </div>
            </div>
          ) : status === 'gateway_offline' ? (
            <div style={{ padding: '12px 4px 8px', textAlign: 'center' }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#fef3c7',
                  color: '#b45309',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                }}
              >
                <Clock size={24} />
              </div>
              <h4 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Coming Soon
              </h4>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#475569', lineHeight: 1.55 }}>
                Direct WhatsApp QR connection is currently unavailable and will be launched soon.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
              </div>
            </div>
          ) : (
            <div>
              {qrDataUrl ? (
                <div
                  style={{
                    display: 'inline-block',
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--border-color)',
                    background: '#fff',
                    marginBottom: 14,
                  }}
                >
                  <img
                    src={qrDataUrl}
                    alt="WhatsApp QR Code"
                    style={{ width: 220, height: 220, display: 'block' }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    width: 220,
                    height: 220,
                    margin: '0 auto 14px',
                    borderRadius: 12,
                    border: '1px dashed var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    color: '#64748b',
                    fontSize: 13,
                  }}
                >
                  <RefreshCw size={22} className="spin" />
                  <span>{busy ? 'Generating QR Code...' : 'Waiting for QR Code...'}</span>
                </div>
              )}

              <div
                style={{
                  textAlign: 'left',
                  background: '#f8fafc',
                  borderRadius: 8,
                  padding: '10px 14px',
                  fontSize: 12.5,
                  color: '#334155',
                  lineHeight: 1.6,
                  marginBottom: 12,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Smartphone size={14} />
                  <span>How to scan:</span>
                </div>
                1. Open <strong>WhatsApp</strong> on your phone.<br />
                2. Tap <strong>Menu (⋮) / Settings → Linked Devices</strong>.<br />
                3. Tap <strong>Link a Device</strong> and scan this QR code.
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MessageCircle size={13} />
                  <span>Auto-checking every 3s...</span>
                </span>
                <button type="button" className="btn btn-outline" onClick={startQrSession} disabled={busy}>
                  <RefreshCw size={13} />
                  <span>Refresh QR</span>
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
