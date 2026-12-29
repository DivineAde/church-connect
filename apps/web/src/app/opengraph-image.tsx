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
        background: '#0d1b2e',
        color: '#fff',
      }}
    >
      <div style={{ display: 'flex', fontSize: 44, color: '#ffc44d' }}>ChurchConnect</div>
      <div style={{ display: 'flex', fontSize: 76, marginTop: 24 }}>
        Church management software for parishes and members
      </div>
    </div>,
    size,
  );
}
