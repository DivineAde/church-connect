import { clientIp } from './client-ip';

const secret = 's'.repeat(32);
const req = (given?: string) => ({
  ip: '10.0.0.1',
  headers: { 'x-client-ip': '102.89.1.1', ...(given && { 'x-proxy-secret': given }) },
});

describe('clientIp', () => {
  it('believes the visitor address only from the proxy', () => {
    expect(clientIp(req(secret), secret)).toBe('102.89.1.1');
    expect(clientIp(req(), secret)).toBe('10.0.0.1');
    expect(clientIp(req('x'.repeat(32)), secret)).toBe('10.0.0.1');
    expect(clientIp(req(secret), undefined)).toBe('10.0.0.1');
  });
});
