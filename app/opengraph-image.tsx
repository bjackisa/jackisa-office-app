import { readFileSync } from 'fs'
import { ImageResponse } from 'next/og'

export const alt = 'Jackisa Office — The business operating system'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const mark = `data:image/png;base64,${readFileSync(process.cwd() + '/public/jackisa-mark.png').toString('base64')}`

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#070b14',
          color: '#f8fafc',
          padding: '64px 72px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            backgroundImage:
              'radial-gradient(circle at 12% 0%, rgba(37,99,235,.55), transparent 48%), radial-gradient(circle at 95% 20%, rgba(45,212,191,.25), transparent 42%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: 16, background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.18)', padding: 8 }}>
            <img src={mark} alt="" width={40} height={40} style={{ objectFit: 'contain' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, letterSpacing: -0.5 }}>Jackisa Office</div>
            <div style={{ display: 'flex', fontSize: 12, letterSpacing: 4, color: 'rgba(255,255,255,.4)' }}>BUSINESS OS</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
          <div style={{ display: 'flex', fontSize: 82, lineHeight: 0.95, letterSpacing: -4, fontWeight: 700 }}>The business</div>
          <div style={{ display: 'flex', fontSize: 82, lineHeight: 0.95, letterSpacing: -4, fontWeight: 400, fontStyle: 'italic', color: '#99f6e4' }}>operating system.</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', borderTop: '1px solid rgba(255,255,255,.12)', paddingTop: 22 }}>
          <div style={{ display: 'flex', fontSize: 18, color: 'rgba(255,255,255,.45)' }}>Accounting · People · Payments · Control</div>
          <div style={{ display: 'flex', fontSize: 14, color: 'rgba(255,255,255,.35)' }}>office.jackisa.com</div>
        </div>
      </div>
    ),
    size
  )
}
