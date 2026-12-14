import { describe, expect, it } from 'vitest';

import { AVATAR_MAX_BYTES, AVATAR_SIZE, avatarPath } from './avatar';

describe('avatarPath', () => {
  it('puts the photo in the owner folder with a .jpg name', () => {
    expect(
      avatarPath('a0000000-0000-0000-0000-00000000000a', '11111111-1111-4111-8111-111111111111'),
    ).toBe('a0000000-0000-0000-0000-00000000000a/11111111-1111-4111-8111-111111111111.jpg');
  });

  it('matches the database check on avatar_path', () => {
    const id = 'a0000000-0000-0000-0000-00000000000a';
    const pattern = new RegExp(
      `^${id}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.jpg$`,
    );
    expect(avatarPath(id, crypto.randomUUID())).toMatch(pattern);
  });
});

describe('avatar limits', () => {
  it('keeps a 512 px photo well under the bucket limit', () => {
    expect(AVATAR_SIZE).toBe(512);
    expect(AVATAR_MAX_BYTES).toBe(1024 * 1024);
  });
});
