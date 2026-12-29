import { smtpOptions } from './smtp';

const settings = { host: 'smtp-relay.brevo.com', user: 'u', password: 'p' };

describe('smtpOptions', () => {
  it('never sends the password unencrypted', () => {
    expect(smtpOptions({ ...settings, port: 2525 })).toMatchObject({
      secure: false,
      requireTLS: true,
    });
    expect(smtpOptions({ ...settings, port: 465 })).toMatchObject({ secure: true });
  });
});
