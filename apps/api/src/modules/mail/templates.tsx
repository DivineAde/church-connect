import { renderToStaticMarkup } from 'react-dom/server';

interface Props {
  subject: string;
  body: string;
}

const font = { fontFamily: 'Arial, sans-serif' };

/**
 * One layout for every message, with inline styles for mail clients. A link on its own line
 * becomes the button. React escapes all text.
 */
export function NoticeEmail({ subject, body }: Props) {
  const lines = body.split('\n').filter(Boolean);
  const link = lines.map((l) => /https?:\/\/\S+/.exec(l)?.[0]).find(Boolean);
  const text = lines.map((l) => (link ? l.replace(link, '').trim() : l)).filter(Boolean);
  return (
    <html lang="en">
      <body style={{ backgroundColor: '#eef2f9', margin: 0, padding: '24px', ...font }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            padding: '32px',
            maxWidth: '520px',
            margin: '0 auto',
          }}
        >
          <h1 style={{ color: '#0d57a8', fontSize: '22px' }}>{subject}</h1>
          {text.map((line, i) => (
            <p key={i} style={{ fontSize: '16px', lineHeight: '24px' }}>
              {line}
            </p>
          ))}
          {link && (
            <p>
              <a
                href={link}
                style={{
                  display: 'inline-block',
                  backgroundColor: '#0d57a8',
                  color: '#ffffff',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                }}
              >
                Open ChurchConnect
              </a>
            </p>
          )}
          <p style={{ color: '#5a6478', fontSize: '13px' }}>Sent by ChurchConnect.</p>
        </div>
      </body>
    </html>
  );
}

export const renderEmail = (subject: string, body: string) =>
  `<!DOCTYPE html>${renderToStaticMarkup(<NoticeEmail subject={subject} body={body} />)}`;
