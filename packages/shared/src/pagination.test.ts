import { describe, expect, it } from 'vitest';
import { pageMeta } from './pagination';

describe('pageMeta', () => {
  it('rounds the page count up', () => {
    expect(pageMeta(1, 20, 101).totalPages).toBe(6);
  });
  it('has no pages when there are no records', () => {
    expect(pageMeta(1, 20, 0).totalPages).toBe(0);
  });
});
