import { DemoDataService } from './demo-data.service';
import { hashToken, newToken } from './card-link';

describe('DemoDataService.myCardPhotoUrl', () => {
  const blob = () => new Blob(['x'], { type: 'image/jpeg' });

  async function register(withPhoto: boolean) {
    const data = new DemoDataService();
    const token = newToken();
    const id = crypto.randomUUID();
    const card = { ...(await data.myCard('', '') ?? {}), id, photo_path: withPhoto ? `${id}.jpg` : null } as never;
    await data.submit(card, withPhoto ? blob() : null, await hashToken(token));
    return { data, id, token };
  }

  it('returns a url for the holder of the personal link', async () => {
    const { data, id, token } = await register(true);
    expect(await data.myCardPhotoUrl(id, token)).toMatch(/^blob:/);
  });

  it('returns null for a wrong token', async () => {
    const { data, id } = await register(true);
    expect(await data.myCardPhotoUrl(id, newToken())).toBeNull();
  });

  it('returns null when the card has no photo', async () => {
    const { data, id, token } = await register(false);
    expect(await data.myCardPhotoUrl(id, token)).toBeNull();
  });
});
