import type SMTPTransport from 'nodemailer/lib/smtp-transport';

export interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  password: string;
}

export function smtpOptions({ host, port, user, password }: SmtpSettings): SMTPTransport.Options {
  const implicitTls = port === 465;
  return {
    host,
    port,
    secure: implicitTls,
    // On other ports the connection must upgrade before the password is sent.
    requireTLS: !implicitTls,
    auth: { user, pass: password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  };
}
