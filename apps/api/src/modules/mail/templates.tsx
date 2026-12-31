import type { CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

interface Props {
  subject: string;
  body: string;
}

const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const GLASS = ['#45dcec', '#2a9be0', '#6f7cf0', '#b9a3ea', '#ff8f6b', '#ffc44d'];

/** The button says what the link does. */
const BUTTONS: [string, string][] = [
  ['/reset-password', 'Choose your password'],
  ['/verify-email', 'Confirm your email'],
  ['/forgot-password', 'Reset your password'],
];

const css = `
  @media (max-width: 620px) {
    .pad { padding-left: 24px !important; padding-right: 24px !important; }
    .title { font-size: 26px !important; line-height: 32px !important; }
    .btn { display: block !important; }
  }
`;

const text: CSSProperties = { fontFamily: font, margin: 0 };

function Table({
  children,
  width = '100%',
  style,
}: {
  children: React.ReactNode;
  width?: string;
  style?: CSSProperties;
}) {
  return (
    <table
      role="presentation"
      width={width}
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={style}
    >
      <tbody>{children}</tbody>
    </table>
  );
}

/**
 * One layout for every message, built from tables with inline styles so that mail clients,
 * Outlook included, draw it alike. The first link becomes the button. React escapes all text.
 */
export function NoticeEmail({ subject, body }: Props) {
  const lines = body.split('\n').filter(Boolean);
  const link = lines.map((l) => /https?:\/\/\S+/.exec(l)?.[0]).find(Boolean);
  const paragraphs = lines.map((l) => (link ? l.replace(link, '').trim() : l)).filter(Boolean);
  const label = BUTTONS.find(([path]) => link?.includes(path))?.[1] ?? 'Open ChurchConnect';
  const secret = link?.includes('token=');
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <title>{subject}</title>
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body style={{ margin: 0, padding: 0, backgroundColor: '#eceef4' }}>
        {/* The line shown beside the subject in the inbox. */}
        <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden', opacity: 0 }}>
          {paragraphs[0]}
        </div>
        <Table style={{ backgroundColor: '#eceef4' }}>
          <tr>
            <td align="center" style={{ padding: '32px 12px' }}>
              <Table style={{ maxWidth: '600px' }}>
                <tr>
                  <td
                    className="pad"

                    style={{
                      backgroundColor: '#0b0d1c',
                      padding: '28px 48px',
                      borderRadius: '20px 20px 0 0',
                    }}
                  >
                    <p
                      style={{
                        ...text,
                        color: '#ffffff',
                        fontSize: '21px',
                        fontWeight: 700,
                        letterSpacing: '-0.4px',
                      }}
                    >
                      Church<span style={{ color: '#45dcec' }}>Connect</span>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    {/* A strip of stained glass, in plain cells because mail clients drop images. */}
                    <Table>
                      <tr>
                        {GLASS.map((color) => (
                          <td
                            key={color}

                            height={6}
                            style={{
                              backgroundColor: color,
                              height: '6px',
                              fontSize: 0,
                              lineHeight: 0,
                            }}
                          >
                            {'\u00a0'}
                          </td>
                        ))}
                      </tr>
                    </Table>
                  </td>
                </tr>
                <tr>
                  <td
                    className="pad"

                    style={{
                      backgroundColor: '#ffffff',
                      padding: '44px 48px',
                      borderRadius: '0 0 20px 20px',
                    }}
                  >
                    <h1
                      className="title"
                      style={{
                        ...text,
                        color: '#0c0e14',
                        fontSize: '32px',
                        lineHeight: '38px',
                        letterSpacing: '-0.8px',
                        marginBottom: '20px',
                      }}
                    >
                      {subject}
                    </h1>
                    {paragraphs.map((line, i) => (
                      <p
                        key={i}
                        style={{
                          ...text,
                          color: '#454b5a',
                          fontSize: '16px',
                          lineHeight: '26px',
                          marginBottom: '14px',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {line}
                      </p>
                    ))}
                    {link && (
                      <>
                        <Table width="auto" style={{ margin: '28px 0' }}>
                          <tr>
                            <td
                              align="center"

                              style={{ backgroundColor: '#343ab5', borderRadius: '999px' }}
                            >
                              <a
                                className="btn"
                                href={link}
                                style={{
                                  display: 'inline-block',
                                  padding: '16px 34px',
                                  fontFamily: font,
                                  fontSize: '16px',
                                  fontWeight: 600,
                                  color: '#ffffff',
                                  textDecoration: 'none',
                                }}
                              >
                                {label}
                              </a>
                            </td>
                          </tr>
                        </Table>
                        <Table>
                          <tr>
                            <td
                              style={{
                                backgroundColor: '#f5f6fa',
                                padding: '16px 18px',
                                borderRadius: '12px',
                              }}
                            >
                              <p
                                style={{
                                  ...text,
                                  color: '#575d6b',
                                  fontSize: '13px',
                                  lineHeight: '20px',
                                }}
                              >
                                Button not working? Copy this link into your browser:
                              </p>
                              <p
                                style={{
                                  ...text,
                                  fontSize: '13px',
                                  lineHeight: '20px',
                                  wordBreak: 'break-all',
                                }}
                              >
                                <a href={link} style={{ color: '#343ab5' }}>
                                  {link}
                                </a>
                              </p>
                            </td>
                          </tr>
                        </Table>
                      </>
                    )}
                    {secret && (
                      <p
                        style={{
                          ...text,
                          color: '#575d6b',
                          fontSize: '13px',
                          lineHeight: '20px',
                          marginTop: '20px',
                        }}
                      >
                        This link works once and is meant only for you. Please do not forward it.
                      </p>
                    )}
                  </td>
                </tr>
                <tr>
                  <td align="center" style={{ padding: '24px' }}>
                    <p style={{ ...text, color: '#5a6072', fontSize: '12px', lineHeight: '18px' }}>
                      Sent by ChurchConnect, church management software for parishes.
                    </p>
                  </td>
                </tr>
              </Table>
            </td>
          </tr>
        </Table>
      </body>
    </html>
  );
}

export const renderEmail = (subject: string, body: string) =>
  `<!DOCTYPE html>${renderToStaticMarkup(<NoticeEmail subject={subject} body={body} />)}`;
