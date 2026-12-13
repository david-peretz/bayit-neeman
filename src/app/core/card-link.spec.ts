import { describe, expect, it } from 'vitest';
import { buildCardLink, hashToken, newToken, parseCardLink, replacementPhotoPath } from './card-link';

const ID = '11111111-2222-4333-8444-555555555555';

describe('card link', () => {
  it('creates long, URL-safe, unique tokens', () => {
    const a = newToken();
    const b = newToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });

  it('hashes with SHA-256 as lowercase hex, matching the database function', async () => {
    // אותו ערך שמחזירה encode(sha256(convert_to('abc','UTF8')),'hex') ב-Postgres
    expect(await hashToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('round-trips a link through build and parse', () => {
    const token = newToken();
    const link = buildCardLink('https://example.org', ID, token);
    expect(link).toBe(`https://example.org/my-card#${ID}.${token}`);
    expect(parseCardLink(link.split('#')[1])).toEqual({ id: ID, token });
  });

  it('rejects malformed fragments', () => {
    expect(parseCardLink(null)).toBeNull();
    expect(parseCardLink('')).toBeNull();
    expect(parseCardLink(ID)).toBeNull();
    expect(parseCardLink(`${ID}.short`)).toBeNull();
    expect(parseCardLink(`not-a-uuid.${newToken()}`)).toBeNull();
    expect(parseCardLink(`${ID}.${newToken()}<script>`)).toBeNull();
  });

  it('names a replacement photo so that the database accepts it for this card only', () => {
    const path = replacementPhotoPath(ID);
    expect(path).toMatch(new RegExp(`^${ID}-[0-9a-f]{8}\\.jpg$`));
    expect(replacementPhotoPath(ID)).not.toBe(path);
  });
});
