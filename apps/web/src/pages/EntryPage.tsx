import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { MAX_PHOTOS_PER_UPLOAD, type MomentErrorKey, type PhotoTarget } from 'shared';

import { ConfirmDialog } from '@/components/form/ConfirmDialog';
import { Icon } from '@/components/icons';
import { Photo } from '@/components/Photo';
import { usePhotoViewer } from '@/components/PhotoViewer';
import { GoneView, Screen, STORY_PATH } from '@/components/Screen';
import { StatusView } from '@/components/StatusView';
import { entryInfo } from '@/data/photoInfo';
import type { CoupleData, Photo as StoryPhoto } from '@/data/story';
import { useCoupleData, useCoupleReload } from '@/data/useCoupleData';
import { useSignedUrls } from '@/data/useSignedUrls';
import { deleteMoment, deletePhoto } from '@/data/write';
import { numberLocale } from '@/i18n';
import { usePhotoUploads } from '@/media/usePhotoUploads';
import { AddPhotoButton, PhotoUploadList } from '@/photos/PhotoUploadList';

import { milestoneDeleteBody, useDeleteMilestone } from './MilestoneFormPage';

const MEDIA_BUCKET = 'media';

/**
 * The entry's photos as thumbnails, each opening the viewer, and "Add photos": picking starts
 * the upload at once, and the list stays under the thumbnails until every photo is stored.
 */
function Thumbnails({
  photos,
  data,
  target,
}: {
  photos: StoryPhoto[];
  data: CoupleData;
  target: PhotoTarget;
}) {
  const { t } = useTranslation();
  const uploads = usePhotoUploads();
  const preparing = uploads.items.some((item) => item.status === 'preparing');

  async function send() {
    await uploads.upload(target);
    await reload();
    // Stored photos now show as thumbnails; only the ones still to send stay listed.
    uploads.removeDone();
  }

  async function onPick(files: File[]) {
    if ((await uploads.pick(files, MAX_PHOTOS_PER_UPLOAD)) > 0) await send();
  }

  const { reload } = useCoupleReload();
  const viewer = usePhotoViewer(data, {
    linkEntries: false,
    onDelete: async (photo) => {
      const ok = await deletePhoto(photo.id);
      if (ok) await reload();
      return ok;
    },
  });
  const thumbs = useSignedUrls(
    MEDIA_BUCKET,
    photos.map((photo) => photo.thumbKey),
  );
  return (
    <section className="flex flex-col gap-3">
      {viewer.element}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold text-ink">
          {t('moments.detail.photos')}
        </h2>
        <AddPhotoButton
          disabled={uploads.busy || preparing}
          onPick={(files) => void onPick(files)}
        />
      </div>
      {photos.length === 0 && uploads.items.length === 0 ? (
        <p className="text-muted">{t('moments.detail.noPhotos')}</p>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5">
          {photos.map((photo, index) => {
            const url = thumbs.urls.get(photo.thumbKey);
            return (
              <li key={photo.id}>
                <button
                  type="button"
                  onClick={() => viewer.open(photos, index)}
                  aria-label={t('web.viewer.position', { index: index + 1, total: photos.length })}
                  className="block aspect-square w-full overflow-hidden rounded-xl"
                >
                  <Photo
                    src={url}
                    failed={thumbs.ready && !url}
                    className="h-full w-full rounded-xl"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {preparing ? <p className="text-sm text-muted">{t('media.preparing')}</p> : null}
      <PhotoUploadList
        items={uploads.items}
        onRemove={uploads.busy ? undefined : uploads.remove}
        onRetry={() => void send()}
      />
    </section>
  );
}

function Details({
  info,
  place,
}: {
  info: { when: string; chapter: string; description: string | null };
  place?: string | null;
}) {
  return (
    <div className="card flex flex-col gap-2 p-5">
      <p className="font-semibold text-ink">{info.when}</p>
      <p className="text-sm text-muted">{info.chapter}</p>
      {place ? (
        <p className="flex items-center gap-1.5 text-ink">
          <Icon name="pin" className="h-5 w-5 shrink-0 text-accent" />
          {place}
        </p>
      ) : null}
      {info.description ? (
        <p className="mt-2 whitespace-pre-line text-ink">{info.description}</p>
      ) : null}
    </div>
  );
}

function Actions({
  editTo,
  deleteLabel,
  onDelete,
}: {
  editTo: string;
  deleteLabel: string;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Link to={editTo} className="btn-soft py-2.5">
        <Icon name="edit" className="h-5 w-5" />
        {t('moments.detail.edit')}
      </Link>
      <button
        type="button"
        onClick={onDelete}
        aria-label={deleteLabel}
        className="flex h-11 w-11 items-center justify-center rounded-full text-accent hover:bg-tint"
      >
        <Icon name="trash" />
      </button>
    </>
  );
}

/** `/moments/:id`: the moment, its photos, Edit and Delete. */
export function MomentPage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const state = useCoupleData();
  const navigate = useNavigate();
  const { reload } = useCoupleReload();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MomentErrorKey | null>(null);

  if (state.status !== 'ready') {
    return (
      <Screen title="">
        <StatusView state={state} />
      </Screen>
    );
  }
  const moment = state.data.moments.find((entry) => entry.id === id);
  const info = moment && entryInfo({ kind: 'moment', id }, state.data, t, numberLocale());
  if (!moment || !info) {
    return (
      <Screen title="">
        <GoneView message={t('moments.notFound')} />
      </Screen>
    );
  }

  async function remove() {
    if (!moment) return;
    setBusy(true);
    setError(null);
    const result = await deleteMoment(moment);
    if (result) {
      setBusy(false);
      setError(result);
      return;
    }
    await reload(() => void navigate(STORY_PATH, { replace: true }));
  }

  const count = moment.photos.length;
  return (
    <Screen
      title={moment.title}
      actions={
        <Actions
          editTo={`/moments/${moment.id}/edit`}
          deleteLabel={t('moments.detail.delete')}
          onDelete={() => setConfirming(true)}
        />
      }
    >
      <Details info={info} place={moment.place} />
      <Thumbnails photos={moment.photos} data={state.data} target={{ momentId: moment.id }} />
      {confirming ? (
        <ConfirmDialog
          title={t('moments.detail.deleteTitle')}
          body={
            count > 0
              ? t('moments.detail.deleteBody', { count })
              : t('story.milestoneForm.deleteBody')
          }
          confirmLabel={busy ? t('web.entry.deleting') : t('moments.detail.confirmDelete')}
          cancelLabel={t('moments.detail.cancel')}
          busy={busy}
          error={error && t(error)}
          onConfirm={() => void remove()}
          onCancel={() => {
            setConfirming(false);
            setError(null);
          }}
        />
      ) : null}
    </Screen>
  );
}

/** `/milestones/:id`: the milestone, its note and photos, Edit and Delete. */
export function MilestonePage() {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const state = useCoupleData();
  const milestone =
    state.status === 'ready' ? state.data.milestones.find((entry) => entry.id === id) : undefined;
  const deletion = useDeleteMilestone(milestone);
  const [confirming, setConfirming] = useState(false);

  if (state.status !== 'ready') {
    return (
      <Screen title="">
        <StatusView state={state} />
      </Screen>
    );
  }
  const info = milestone && entryInfo({ kind: 'milestone', id }, state.data, t, numberLocale());
  if (!milestone || !info) {
    return (
      <Screen title="">
        <GoneView message={t('web.entry.milestoneNotFound')} />
      </Screen>
    );
  }

  return (
    <Screen
      title={info.title}
      actions={
        <Actions
          editTo={`/milestones/${milestone.id}/edit`}
          deleteLabel={t('story.milestoneForm.delete')}
          onDelete={() => setConfirming(true)}
        />
      }
    >
      <Details info={info} />
      <Thumbnails
        photos={milestone.photos}
        data={state.data}
        target={{ milestoneId: milestone.id }}
      />
      {confirming ? (
        <ConfirmDialog
          title={t('story.milestoneForm.deleteTitle')}
          body={milestoneDeleteBody(t, milestone.photos.length)}
          confirmLabel={deletion.busy ? t('web.entry.deleting') : t('story.form.confirmDelete')}
          cancelLabel={t('story.form.cancel')}
          busy={deletion.busy}
          error={deletion.error && t(deletion.error)}
          onConfirm={() => void deletion.remove()}
          onCancel={() => {
            setConfirming(false);
            deletion.clearError();
          }}
        />
      ) : null}
    </Screen>
  );
}
