import { describe, expect, it } from 'vitest';

import { deleteAccountRequestSchema, matchesConfirmWord } from './schemas';

describe('deleteAccountRequestSchema', () => {
  it('accepts an explicit confirmation', () => {
    expect(deleteAccountRequestSchema.safeParse({ confirm: true }).success).toBe(true);
  });

  it.each([{}, { confirm: false }, { confirm: 'true' }, null, { confirm: true, userId: 'x' }])(
    'rejects %j',
    (body) => {
      expect(deleteAccountRequestSchema.safeParse(body).success).toBe(false);
    },
  );
});

describe('matchesConfirmWord', () => {
  it.each([
    ['EXCLUIR', 'EXCLUIR'],
    [' delete ', 'DELETE'],
    ['Eliminar', 'ELIMINAR'],
  ])('accepts %j for %s', (input, word) => {
    expect(matchesConfirmWord(input, word)).toBe(true);
  });

  it.each([
    ['', 'EXCLUIR'],
    ['   ', 'EXCLUIR'],
    ['excluir conta', 'EXCLUIR'],
    ['DELETE', 'EXCLUIR'],
    ['anything', ''],
  ])('rejects %j for %j', (input, word) => {
    expect(matchesConfirmWord(input, word)).toBe(false);
  });
});
