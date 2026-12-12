'use client';

// Buttons for a landing page in the app: View, PDF, Copy link, QR code.

import { useState } from 'react';
import { useT } from '../LangProvider';

export default function LinkButtons({ slug, status }) {
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(null); // { url, image } while the QR window is open
  const t = useT();
  const path = `/p/${slug}`;

  async function copy() {
    const url = window.location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      prompt(t('Copy this link:'), url);
    }
  }

  // The QR code is made in the browser (free "qrcode" package, no outside service)
  async function openQr() {
    const url = window.location.origin + path;
    const QRCode = (await import('qrcode')).default;
    const image = await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M' });
    setQr({ url, image });
  }

  return (
    <>
      <a className="button" href={`${path}?preview=1`} target="_blank" rel="noreferrer">{t('View')}</a>
      <a className="button" href={`${path}?preview=1&print=1`} target="_blank" rel="noreferrer">PDF</a>
      <button
        type="button"
        onClick={copy}
        title={status === 'published' ? t('Copy the link for partners') : t('Publish the page first, or partners will not be able to open it')}
      >
        {copied ? t('Copied!') : t('Copy link')}
      </button>
      <button type="button" onClick={openQr}>{t('QR code')}</button>

      {qr && (
        <div className="qr-overlay" onClick={() => setQr(null)}>
          <div className="qr-box" role="dialog" aria-label={t('QR code')} onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr.image} alt={t('QR code')} className="qr-img" />
            <p className="qr-url">{qr.url}</p>
            {status !== 'published' && (
              <p className="qr-warn">{t('This page is not published yet. People who scan the code cannot open it until you publish it.')}</p>
            )}
            <div className="qr-actions">
              <a className="button primary" href={qr.image} download={`qr-${slug}.png`}>{t('Download PNG')}</a>
              <button type="button" onClick={() => setQr(null)}>{t('Close')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
