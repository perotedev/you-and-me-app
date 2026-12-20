import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchDriveQuota = vi.fn();
const fetchDrives = vi.fn();

vi.mock('./drive', () => ({ fetchDriveQuota, fetchDrives, fetchUsage: vi.fn() }));

const { readDriveSpaces, spacesWhileReading } = await import('./useStorage');
const { StorageError } = await import('./storage');

const ana = { connectedBy: 'ana' };
const bia = { connectedBy: 'bia' };
const anaSpace = { limit: 1000, usage: 250 };

beforeEach(() => {
  fetchDriveQuota.mockReset();
  fetchDrives.mockReset();
});

describe('spacesWhileReading', () => {
  const loaded = { drives: [ana], usage: 1, spaces: { ana: anaSpace } };

  it('has no spaces without a Drive', () => {
    expect(spacesWhileReading(loaded, [])).toEqual({});
  });

  it('keeps the last spaces for the same Drives or when the Drives could not be read', () => {
    expect(spacesWhileReading(loaded, [ana])).toBe(loaded.spaces);
    expect(spacesWhileReading(loaded, undefined)).toBe(loaded.spaces);
  });

  it('shows placeholders when a Drive was just connected', () => {
    expect(spacesWhileReading(loaded, [ana, bia])).toBeUndefined();
    expect(spacesWhileReading({ drives: [], usage: 1, spaces: {} }, [bia])).toBeUndefined();
  });

  it('keeps the remaining spaces after a Drive was disconnected', () => {
    const both = { drives: [ana, bia], usage: 1, spaces: { ana: anaSpace, bia: null } };
    expect(spacesWhileReading(both, [ana])).toBe(both.spaces);
  });
});

describe('readDriveSpaces', () => {
  it('reads one Drive', async () => {
    fetchDriveQuota.mockResolvedValue([{ connectedBy: 'ana', ...anaSpace }]);
    expect(await readDriveSpaces('c1', [ana])).toEqual({
      drives: [ana],
      spaces: { ana: anaSpace },
    });
    expect(fetchDrives).not.toHaveBeenCalled();
  });

  it('reads two Drives, one of them unreadable', async () => {
    fetchDriveQuota.mockResolvedValue([
      { connectedBy: 'ana', ...anaSpace },
      { connectedBy: 'bia', failed: true },
    ]);
    expect(await readDriveSpaces('c1', [ana, bia])).toEqual({
      drives: [ana, bia],
      spaces: { ana: anaSpace, bia: null },
    });
  });

  it('reads the Drives again when the server left one out', async () => {
    fetchDriveQuota.mockResolvedValue([{ connectedBy: 'ana', ...anaSpace }]);
    fetchDrives.mockResolvedValue([ana]);
    expect(await readDriveSpaces('c1', [ana, bia])).toEqual({
      drives: [ana],
      spaces: { ana: anaSpace },
    });
    expect(fetchDrives).toHaveBeenCalledWith('c1');
  });

  it('shows no bars when the space cannot be read', async () => {
    fetchDriveQuota.mockRejectedValue(new StorageError('generic'));
    expect(await readDriveSpaces('c1', [ana, bia])).toEqual({ drives: [ana, bia], spaces: {} });
    expect(fetchDrives).not.toHaveBeenCalled();
  });
});
