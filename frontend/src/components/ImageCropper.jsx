import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

// Square crop with drag to move and a zoom slider. Returns a JPEG File through onApply.
const BOX = 280
const OUT = 800

const ImageCropper = ({ file, onApply, onCancel }) => {
    const { t } = useTranslation()
    const [src, setSrc] = useState('')
    const [nat, setNat] = useState({ w: 0, h: 0 })
    const [zoom, setZoom] = useState(1)
    const [pos, setPos] = useState({ x: 0, y: 0 }) // image centre offset from box centre, in box px
    const drag = useRef(null)

    useEffect(() => {
        const url = URL.createObjectURL(file)
        setSrc(url)
        const img = new Image()
        img.onload = () => { setNat({ w: img.naturalWidth, h: img.naturalHeight }); setZoom(1); setPos({ x: 0, y: 0 }) }
        img.src = url
        return () => URL.revokeObjectURL(url)
    }, [file])

    const base = nat.w ? Math.max(BOX / nat.w, BOX / nat.h) : 1 // scale that just covers the box
    const scale = base * zoom
    const dw = nat.w * scale
    const dh = nat.h * scale

    const clamp = (p, z = zoom) => {
        const s = base * z
        const maxX = Math.max(0, (nat.w * s - BOX) / 2)
        const maxY = Math.max(0, (nat.h * s - BOX) / 2)
        return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) }
    }

    const onDown = (e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, y: e.clientY, p: pos }
    }
    const onMove = (e) => {
        if (!drag.current) return
        setPos(clamp({ x: drag.current.p.x + e.clientX - drag.current.x, y: drag.current.p.y + e.clientY - drag.current.y }))
    }
    const onUp = () => { drag.current = null }

    const onZoom = (z) => { setZoom(z); setPos((p) => clamp(p, z)) }

    const apply = () => {
        const img = new Image()
        img.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = OUT
            canvas.height = OUT
            const ctx = canvas.getContext('2d')
            const k = OUT / BOX
            ctx.fillStyle = '#fff'
            ctx.fillRect(0, 0, OUT, OUT)
            ctx.drawImage(img, (BOX / 2 + pos.x - dw / 2) * k, (BOX / 2 + pos.y - dh / 2) * k, dw * k, dh * k)
            canvas.toBlob((blob) => {
                if (!blob) return
                const name = (file.name || 'photo').replace(/\.[^.]+$/, '') + '-cropped.jpg'
                onApply(new File([blob], name, { type: 'image/jpeg' }))
            }, 'image/jpeg', 0.92)
        }
        img.src = src
    }

    return (
        <div className='fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4' role='dialog' aria-modal='true'>
            <div className='bg-white rounded-lg shadow-xl p-5 w-full max-w-sm text-gray-700'>
                <p className='font-medium text-base mb-1'>{t('crop.title')}</p>
                <p className='text-xs text-gray-500 mb-3'>{t('crop.hint')}</p>
                <div
                    data-testid='crop-box'
                    className='relative mx-auto overflow-hidden bg-gray-100 touch-none cursor-grab active:cursor-grabbing select-none'
                    style={{ width: BOX, height: BOX }}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                >
                    {src && nat.w > 0 && (
                        <img
                            src={src}
                            alt=''
                            draggable={false}
                            style={{ position: 'absolute', maxWidth: 'none', width: dw, height: dh, left: BOX / 2 + pos.x - dw / 2, top: BOX / 2 + pos.y - dh / 2 }}
                        />
                    )}
                    {/* circle guide: the area outside it is dimmed */}
                    <div className='absolute inset-0 pointer-events-none rounded-full' style={{ boxShadow: '0 0 0 400px rgba(0,0,0,0.45)', border: '2px solid #fff' }} />
                </div>
                <div className='flex items-center gap-3 mt-4'>
                    <span className='text-xs'>{t('crop.zoom')}</span>
                    <input data-testid='crop-zoom' type='range' min='1' max='4' step='0.01' value={zoom} onChange={(e) => onZoom(parseFloat(e.target.value))} className='flex-1' />
                </div>
                <div className='flex justify-end gap-2 mt-5'>
                    <button type='button' onClick={onCancel} className='px-4 py-2 text-sm border rounded-full cursor-pointer'>{t('crop.cancel')}</button>
                    <button type='button' data-testid='crop-apply' onClick={apply} className='px-5 py-2 text-sm bg-primary text-white rounded-full cursor-pointer'>{t('crop.apply')}</button>
                </div>
            </div>
        </div>
    )
}

export default ImageCropper
