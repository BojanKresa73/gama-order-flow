/** Optional visible copy recipients, requested explicitly by the superuser. */
export function parseNewsletterCc(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 5) throw new Error('Neispravni CC primaoci');
  const emails = value.map((email) => {
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      throw new Error('Neispravna CC adresa');
    }
    return email.toLowerCase();
  });
  return [...new Set(emails)];
}
