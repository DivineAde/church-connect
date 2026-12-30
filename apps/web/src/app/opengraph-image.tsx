import { ImageResponse } from 'next/og';

export const alt = 'ChurchConnect, church management software';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        padding: 90,
        background: '#ffffff',
        color: '#0c0e14',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 48 }}>
        <svg width="72" height="72" viewBox="0 0 32 32">
          <path d="M16.1 9.9a8 8 0 1 0 0 12.2" fill="none" stroke="#0c0e14" strokeWidth="4" />
          <path d="M28.1 9.9a8 8 0 1 0 0 12.2" fill="none" stroke="#1e8fe0" strokeWidth="4" />
        </svg>
        <div style={{ display: 'flex', marginLeft: 20 }}>ChurchConnect</div>
      </div>
      <div style={{ display: 'flex', fontSize: 80, marginTop: 40 }}>
        One home for your whole parish
      </div>
    </div>,
    size,
  );
}
