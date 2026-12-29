/** An optional note, never an invoice recipient or a guessed filename. */
export function parseEndClientName(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value !== 'string') throw new Error('Krajnji klijent mora biti tekst');
  const text = value.trim();
  if (text.length > 200 || /[\x00-\x1f\x7f]/.test(text)) {
    throw new Error('Krajnji klijent: najviše 200 znakova, bez kontrolnih znakova');
  }
  return text || null;
}