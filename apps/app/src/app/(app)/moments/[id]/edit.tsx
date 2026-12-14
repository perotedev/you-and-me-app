import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import type { MomentErrorKey } from 'shared';

import { CenteredScreen } from '@/components/CenteredScreen';
import { Button, ErrorText } from '@/components/form';
import {
  fetchMoment,
  MOMENT,
  MomentFields,
  updateMoment,
  useMomentForm,
  type Moment,
} from '@/moments';
import { useTheme } from '@/theme';

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | { status: 'ready'; moment: Moment };

function toLoadState(moment: Moment | null | undefined): LoadState {
  if (moment) return { status: 'ready', moment };
  return { status: moment === null ? 'missing' : 'error' };
}

export default function EditMomentScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState(toLoadState(await fetchMoment(id)));
  }, [id]);

  useEffect(() => {
    let active = true;
    void fetchMoment(id).then((moment) => {
      if (active) setState(toLoadState(moment));
    });
    return () => {
      active = false;
    };
  }, [id]);

  // Back to the moment: pops this screen, or replaces it when opened directly (web reload).
  const backToMoment = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: MOMENT, params: { id } });
  }, [router, id]);

  if (state.status === 'ready') {
    return <EditForm moment={state.moment} onDone={backToMoment} />;
  }
  return (
    <CenteredScreen title={t('moments.form.editTitle')} onClose={backToMoment}>
      {state.status === 'loading' ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          <ErrorText>
            {state.status === 'missing' ? t('moments.notFound') : t('moments.loadError')}
          </ErrorText>
          {state.status === 'error' ? (
            <Button title={t('moments.retry')} onPress={() => void load()} variant="link" />
          ) : null}
          <Button title={t('moments.back')} onPress={backToMoment} variant="link" />
        </>
      )}
    </CenteredScreen>
  );
}

/** The form, mounted once the moment is loaded so it starts with the moment's values. */
function EditForm({ moment, onDone }: { moment: Moment; onDone: () => void }) {
  const { t } = useTranslation();
  const form = useMomentForm(moment);
  const [error, setError] = useState<MomentErrorKey | 'moments.notFound' | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setError(null);
    const values = form.validate();
    if (!values) return;
    setBusy(true);
    const result = await updateMoment(moment.id, values);
    setBusy(false);
    if (result) setError(result);
    else onDone();
  }

  return (
    <CenteredScreen title={t('moments.form.editTitle')} onClose={onDone}>
      <MomentFields form={form} />
      <ErrorText>{error && t(error)}</ErrorText>
      <Button
        title={t('moments.form.saveChanges')}
        icon="save"
        onPress={() => void save()}
        loading={busy}
        testID="moment-save"
      />
      <Button
        title={t('moments.form.cancel')}
        onPress={onDone}
        variant="link"
        disabled={busy}
        testID="moment-cancel"
      />
    </CenteredScreen>
  );
}
