import exifr from 'exifr';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate } from 'shared';

import { FadeIn } from '@/components/bits/FadeIn';
import { Icon } from '@/components/icons';
import { numberLocale } from '@/i18n';

const LONG = 'long';

interface Result {
  name: string;
  /** Null when the photo has no date; undefined when it could not be read. */
  takenAt: Date | null | undefined;
  hasLocation: boolean;
}

/** Reads only the date and whether a location exists; coordinates never leave this function. */
async function check(file: File): Promise<Result> {
  try {
    const tags = (await exifr.parse(file, {
      pick: ['DateTimeOriginal', 'CreateDate', 'GPSLatitude', 'GPSLongitude'],
      gps: true,
    })) as
      | { DateTimeOriginal?: Date; CreateDate?: Date; latitude?: number; longitude?: number }
      | undefined;
    const date = tags?.DateTimeOriginal ?? tags?.CreateDate ?? null;
    return {
      name: file.name,
      takenAt: date instanceof Date && !Number.isNaN(date.getTime()) ? date : null,
      hasLocation: typeof tags?.latitude === 'number' && typeof tags.longitude === 'number',
    };
  } catch {
    return { name: file.name, takenAt: undefined, hasLocation: false };
  }
}

/**
 * A temporary Settings section: shows whether photos picked in this browser still carry
 * their date and location.
 */
export function PhotoCheck() {
  const { t } = useTranslation();
  const [results, setResults] = useState<Result[]>([]);

  async function onPick(files: FileList | null) {
    if (!files) return;
    setResults(await Promise.all([...files].map(check)));
  }

  const yesNo = (value: boolean) => (value ? t('web.photos.present') : t('web.photos.missing'));

  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="font-display text-2xl font-bold text-ink">{t('web.photos.title')}</h2>
      <p className="pill w-fit py-0.5 text-xs">{t('web.settings.photoCheckNote')}</p>
      <p className="text-muted">{t('web.photos.intro')}</p>
      <label className="btn w-fit cursor-pointer">
        <Icon name="image" className="h-5 w-5" />
        {t('web.photos.pick')}
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(event) => void onPick(event.target.files)}
        />
      </label>
      <ul className="flex flex-col gap-3">
        {results.map((result, index) => (
          <FadeIn key={`${result.name}-${index}`} delay={Math.min(index, 6) * 0.04}>
            <li className="rounded-2xl bg-tint/60 p-4">
              <p className="truncate font-semibold text-ink">{result.name}</p>
              {result.takenAt === undefined ? (
                <p className="mt-1 text-sm text-muted">{t('web.photos.failed')}</p>
              ) : (
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  <dt className="text-muted">{t('web.photos.date')}</dt>
                  <dd className="font-medium text-ink">
                    {result.takenAt
                      ? formatDate(result.takenAt, LONG, numberLocale())
                      : t('web.photos.missing')}
                  </dd>
                  <dt className="text-muted">{t('web.photos.location')}</dt>
                  <dd className={`font-medium ${result.hasLocation ? 'text-ink' : 'text-accent'}`}>
                    {yesNo(result.hasLocation)}
                  </dd>
                </dl>
              )}
            </li>
          </FadeIn>
        ))}
      </ul>
    </section>
  );
}
