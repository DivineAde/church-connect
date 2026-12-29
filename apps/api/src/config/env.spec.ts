import { validateEnv } from './env';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  FRONTEND_URL: 'http://localhost:3000',
  API_PUBLIC_URL: 'http://localhost:4000',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  CSRF_SECRET: 'b'.repeat(32),
};

describe('validateEnv', () => {
  it('applies defaults', () => {
    expect(validateEnv(valid).PORT).toBe(4000);
  });
  it('names a missing variable', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: undefined })).toThrow('DATABASE_URL');
  });
  it('rejects a frontend origin with a trailing slash, which would break CORS', () => {
    expect(() => validateEnv({ ...valid, FRONTEND_URL: 'http://localhost:3000/' })).toThrow();
  });
  it('refuses insecure cookies in production', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow('COOKIE_SECURE');
  });
});
