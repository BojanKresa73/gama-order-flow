import { describe, expect, it } from 'vitest';
import { parseEndClientName } from '../../../supabase/functions/_shared/end-client';

describe('Krajnji klijent naloga', () => {
  it('is optional, including existing orders', () => {
    expect(parseEndClientName(undefined)).toBeNull();
    expect(parseEndClientName(null)).toBeNull();
    expect(parseEndClientName('   ')).toBeNull();
  });
  it('keeps the actual customer name, independently from sales representative', () => {
    expect(parseEndClientName('  Henkel Srbija  ')).toBe('Henkel Srbija');
    expect(parseEndClientName('Müller & Sinovi')).toBe('Müller & Sinovi');
  });
  it('rejects wrong types, overly long names and control characters', () => {
    expect(() => parseEndClientName(42)).toThrow();
    expect(() => parseEndClientName('a'.repeat(201))).toThrow();
    expect(() => parseEndClientName('Henkel\nSrbija')).toThrow();
    expect(parseEndClientName('a'.repeat(200))).toHaveLength(200);
  });
});