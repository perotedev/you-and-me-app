import { describe, expect, it } from 'vitest';

import {
  driveConnectRequestSchema,
  driveQuotaResponseSchema,
  mediaIdsRequestSchema,
  signMediaLink,
  signToken,
  verifyMediaLink,
  verifyToken,
} from './schemas';

const SECRET = 'a-test-secret-that-is-long-enough-123';
const NOW = 1_800_000_000;
const ID = '3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b';

describe('driveConnectRequestSchema', () => {
  it.each(['start', 'disconnect', 'quota'])('accepts %s', (action) => {
    expect(driveConnectRequestSchema.safeParse({ action }).success).toBe(true);
  });
  it.each([{}, { action: 'connect' }, { action: 'start', coupleId: ID }])('rejects %j', (body) => {
    expect(driveConnectRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('mediaIdsRequestSchema', () => {
  it('accepts uuids', () => {
    expect(mediaIdsRequestSchema.safeParse({ mediaIds: [ID] }).success).toBe(true);
  });
  it.each([{ mediaIds: [] }, { mediaIds: ['x'] }, {}])('rejects %j', (body) => {
    expect(mediaIdsRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('signed tokens', () => {
  it('round-trips a payload before it expires', async () => {
    const token = await signToken({ exp: NOW + 60, couple: ID }, SECRET);
    expect(await verifyToken(token, SECRET, NOW)).toEqual({ exp: NOW + 60, couple: ID });
  });

  it('refuses an expired token', async () => {
    const token = await signToken({ exp: NOW - 1 }, SECRET);
    expect(await verifyToken(token, SECRET, NOW)).toBeNull();
  });

  it('refuses another secret', async () => {
    const token = await signToken({ exp: NOW + 60 }, SECRET);
    expect(await verifyToken(token, 'another-secret-that-is-long-enough-1', NOW)).toBeNull();
  });

  it('refuses a changed payload', async () => {
    const token = await signToken({ exp: NOW + 60, couple: ID }, SECRET);
    const [, signature] = token.split('.');
    const forged = btoa(JSON.stringify({ exp: NOW + 60, couple: 'other' })).replace(/=+$/, '');
    expect(await verifyToken(`${forged}.${signature}`, SECRET, NOW)).toBeNull();
  });

  it.each(['', 'abc', 'a.b.c', '!!.??'])('refuses malformed %j', async (token) => {
    expect(await verifyToken(token, SECRET, NOW)).toBeNull();
  });
});

describe('media links', () => {
  it('accepts a fresh link for the same photo', async () => {
    const signature = await signMediaLink(ID, NOW + 60, SECRET);
    expect(await verifyMediaLink(ID, NOW + 60, signature, SECRET, NOW)).toBe(true);
  });

  it('refuses another photo, a changed expiry or an expired link', async () => {
    const signature = await signMediaLink(ID, NOW + 60, SECRET);
    expect(
      await verifyMediaLink(
        '4f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b',
        NOW + 60,
        signature,
        SECRET,
        NOW,
      ),
    ).toBe(false);
    expect(await verifyMediaLink(ID, NOW + 120, signature, SECRET, NOW)).toBe(false);
    expect(await verifyMediaLink(ID, NOW + 60, signature, SECRET, NOW + 61)).toBe(false);
  });
});

describe('driveQuotaResponseSchema', () => {
  const ana = 'a0000000-0000-0000-0000-00000000000a';
  const bia = 'b0000000-0000-4000-8000-00000000000b';
  it.each([
    { drives: [] },
    { drives: [{ connectedBy: ana, limit: 16_106_127_360, usage: 3_435_973_837 }] },
    { drives: [{ connectedBy: ana, limit: null, usage: 0 }] },
    {
      drives: [
        { connectedBy: ana, limit: 100, usage: 10 },
        { connectedBy: bia, failed: true },
      ],
    },
  ])('accepts %j', (body) => {
    expect(driveQuotaResponseSchema.safeParse(body).success).toBe(true);
  });
  it.each([
    {},
    { connected: false },
    { drives: [{ connectedBy: ana, usage: 10 }] },
    { drives: [{ connectedBy: ana, limit: -1, usage: 10 }] },
    { drives: [{ connectedBy: ana, limit: 100, usage: 1.5 }] },
    { drives: [{ connectedBy: ana, limit: 100, usage: -3 }] },
    { drives: [{ connectedBy: 'ana', limit: 100, usage: 3 }] },
    { drives: [{ connectedBy: ana, failed: false }] },
    { drives: [{ connectedBy: ana, failed: true, usage: 3 }] },
    { drives: [{ connectedBy: ana, limit: 1, usage: 1, token: 'x' }] },
  ])('rejects %j', (body) => {
    expect(driveQuotaResponseSchema.safeParse(body).success).toBe(false);
  });
});
