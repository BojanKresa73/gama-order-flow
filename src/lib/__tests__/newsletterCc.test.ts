import { describe, expect, it } from 'vitest';
import { parseNewsletterCc } from '../../../supabase/functions/_shared/newsletter-cc';
describe('Newsletter CC', () => {
  it('leaves existing sends without CC unchanged', () => expect(parseNewsletterCc(undefined)).toEqual([]));
  it('accepts requested Zoran copy', () => expect(parseNewsletterCc(['zoran.georgiev@gamaunited.rs'])).toEqual(['zoran.georgiev@gamaunited.rs']));
  it('deduplicates copy recipients', () => expect(parseNewsletterCc(['A@brandbox.rs', 'a@brandbox.rs'])).toEqual(['a@brandbox.rs']));
  it('rejects invalid, injected or excessive recipients', () => {
    for (const value of ['zoran.georgiev@gamaunited.rs', [null], ['a@b.rs\r\nBcc: x@y.rs'], Array(6).fill('a@b.rs')]) expect(() => parseNewsletterCc(value)).toThrow();
  });
});
