import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

type QrShareProps = {
  url: string
}

export function QrShare({ url }: QrShareProps) {
  const [src, setSrc] = useState<string>('')

  useEffect(() => {
    let cancelled = false
    QRCode.toDataURL(url, {
      margin: 1,
      width: 480,
      color: { dark: '#14081f', light: '#ffffff' },
    }).then((dataUrl) => {
      if (!cancelled) setSrc(dataUrl)
    })
    return () => {
      cancelled = true
    }
  }, [url])

  if (!src) {
    return <div className="qr-wrap">Mixing QR sauce…</div>
  }

  return (
    <div className="qr-wrap">
      <img src={src} alt="QR code for joining this game" />
    </div>
  )
}
