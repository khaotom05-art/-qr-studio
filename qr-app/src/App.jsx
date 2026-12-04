import { useState, useRef, useEffect } from 'react'
import QRCode from 'qrcode'
import './App.css'

function isValidUrl(text) {
  try {
    const u = new URL(text)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

function App() {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [showCaption, setShowCaption] = useState(true)
  const [fontSize, setFontSize] = useState(36)
  const [qrColor, setQrColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [size, setSize] = useState(1024)
  const [format, setFormat] = useState('png-white')
  const [message, setMessage] = useState('')
  const [generatedUrl, setGeneratedUrl] = useState('')
  const previewRef = useRef(null)

  // วาดภาพ QR ลงบน canvas (ใช้ทั้งพรีวิวและดาวน์โหลด)
  async function drawToCanvas(canvas, outSize, transparent) {
    const qrCanvas = document.createElement('canvas')
    await QRCode.toCanvas(qrCanvas, generatedUrl, {
      errorCorrectionLevel: 'M',
      margin: 0,
      width: Math.round(outSize * 0.8),
      color: { dark: qrColor, light: '#00000000' },
    })

    const pad = Math.round(outSize * 0.1)
    const scale = outSize / 1024
    const textSize = Math.round(fontSize * scale * 1.2)
    const hasText = showCaption && caption.trim() !== ''
    const textAreaH = hasText ? Math.round(textSize * 2) : 0

    canvas.width = outSize
    canvas.height = outSize + textAreaH
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (!transparent) {
      ctx.fillStyle = bgColor
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }

    ctx.drawImage(qrCanvas, pad, pad)

    if (hasText) {
      ctx.fillStyle = qrColor
      ctx.font = `600 ${textSize}px "Noto Sans Thai", "Sarabun", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(caption, outSize / 2, outSize + textAreaH / 2 - pad / 4)
    }
  }

  // อัปเดตพรีวิวแบบ Real-time
  useEffect(() => {
    if (generatedUrl && previewRef.current) {
      drawToCanvas(previewRef.current, 600, format === 'png-transparent')
    }
  }, [generatedUrl, caption, showCaption, fontSize, qrColor, bgColor, format])

  function handleGenerate() {
    const trimmed = url.trim()
    if (!isValidUrl(trimmed)) {
      setMessage('❌ ลิงก์ไม่ถูกต้อง กรุณาวางลิงก์ที่ขึ้นต้นด้วย http:// หรือ https://')
      return
    }
    setGeneratedUrl(trimmed)
    setMessage('✅ สร้าง QR Code สำเร็จ')
  }

  async function handleDownload() {
    if (!generatedUrl) return
    const canvas = document.createElement('canvas')
    const transparent = format === 'png-transparent'
    await drawToCanvas(canvas, size, transparent)

    const isJpg = format === 'jpg'
    const mime = isJpg ? 'image/jpeg' : 'image/png'
    const ext = isJpg ? 'jpg' : 'png'
    const name = (title.trim() || 'qr-code').replace(/[\\/:*?"<>|]/g, '_')

    canvas.toBlob(
      (blob) => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `${name}.${ext}`
        a.click()
        URL.revokeObjectURL(a.href)
        setMessage('✅ ดาวน์โหลดแล้ว')
      },
      mime,
      0.95
    )
  }

  return (
    <div className="app">
      <h1>QR Studio</h1>

      <div className="preview">
        {generatedUrl ? (
          <canvas ref={previewRef} />
        ) : (
          <p className="placeholder">QR Code จะแสดงที่นี่</p>
        )}
      </div>

      {message && <p className="message">{message}</p>}

      <label>ลิงก์ (URL)</label>
      <input
        type="url"
        placeholder="https://maps.app.goo.gl/..."
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />

      <label>ชื่อรายการ (ใช้ตั้งชื่อไฟล์)</label>
      <input
        type="text"
        placeholder="เช่น วัดพระแก้ว"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <label>ข้อความใต้ QR Code</label>
      <input
        type="text"
        placeholder="เช่น วัดพระแก้ว"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
      />

      <div className="row">
        <label className="check">
          <input
            type="checkbox"
            checked={showCaption}
            onChange={(e) => setShowCaption(e.target.checked)}
          />
          แสดงข้อความ
        </label>
      </div>

      <label>ขนาดตัวอักษร: {fontSize}</label>
      <input
        type="range"
        min="20"
        max="80"
        value={fontSize}
        onChange={(e) => setFontSize(Number(e.target.value))}
      />

      <div className="row">
        <div>
          <label>สี QR Code</label>
          <input type="color" value={qrColor} onChange={(e) => setQrColor(e.target.value)} />
        </div>
        <div>
          <label>สีพื้นหลัง</label>
          <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
        </div>
      </div>

      <button className="primary" onClick={handleGenerate}>
        Generate QR Code
      </button>

      <label>ชนิดไฟล์</label>
      <select value={format} onChange={(e) => setFormat(e.target.value)}>
        <option value="png-transparent">PNG พื้นหลังโปร่งใส</option>
        <option value="png-white">PNG พื้นหลังสี</option>
        <option value="jpg">JPG</option>
      </select>

      <label>ขนาดรูป</label>
      <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
        <option value={512}>512 × 512 px</option>
        <option value={1024}>1024 × 1024 px</option>
        <option value={2048}>2048 × 2048 px</option>
        <option value={4096}>4096 × 4096 px</option>
      </select>

      <button className="primary" onClick={handleDownload} disabled={!generatedUrl}>
        Download
      </button>
    </div>
  )
}

export default App
