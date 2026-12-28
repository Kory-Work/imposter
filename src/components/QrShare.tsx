import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

type QrShareProps = {
  url: string
}

export function QrShare({ url }: QrShareProps) {
  const [result, setResult] = useState<{ url: string; src: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(url, {
      margin: 1,
      width: 480,
      color: { dark: '#111111', light: '#ffffff' },
    })
      .then((dataUrl) => {
        if (!cancelled) setResult({ url, src: dataUrl })
      })
      .catch(() => {
        if (!cancelled) setResult({ url, src: '' })
      })
    return () => {
      cancelled = true
    }
  }, [url])

  const current = result?.url === url ? result : null

  if (current && !current.src) {
    return <div className="qr-wrap qr-fallback">QR unavailable — copy the link instead</div>
  }

  if (!current) {
    return <div className="qr-wrap">Making the QR code…</div>
  }

  return (
    <div className="qr-wrap">
      <img src={current.src} alt="QR code for joining this game" />
    </div>
  )
}
