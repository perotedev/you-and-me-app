#!/usr/bin/env node
// Copies the shared code the Edge Functions need into supabase/functions/_shared, because
// the functions are bundled from supabase/functions only. Run after changing
// packages/shared/src/account/schemas.ts, packages/shared/src/celebrations/celebrations.ts,
// packages/shared/src/couple/schemas.ts,
// packages/shared/src/drive/schemas.ts,
// packages/shared/src/media/schemas.ts or the
// `email.invite`, `email.celebrations`, `celebrations.lines`, `web.pushTest` or story kind
// catalog strings:
//   pnpm functions:shared
// `--check` (run by `pnpm test` in packages/shared) fails when the copies are out of date.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'supabase', 'functions', '_shared');
const locales = ['en', 'pt-BR', 'es'];

/** The `email.invite` strings of every locale, as written to `_shared/invite-email.json`. */
function inviteEmailStrings() {
  const strings = {};
  for (const locale of locales) {
    const file = join(root, 'packages', 'shared', 'src', 'i18n', 'locales', `${locale}.json`);
    strings[locale] = JSON.parse(readFileSync(file, 'utf8')).email.invite;
  }
  return JSON.stringify(strings, null, 2) + '\n';
}

/** The `drive.callback` strings of every locale, as written to `_shared/drive-callback.json`. */
function driveCallbackStrings() {
  const strings = {};
  for (const locale of locales) {
    const file = join(root, 'packages', 'shared', 'src', 'i18n', 'locales', `${locale}.json`);
    strings[locale] = JSON.parse(readFileSync(file, 'utf8')).drive.callback;
  }
  return JSON.stringify(strings, null, 2) + '\n';
}

/**
 * The strings the celebration e-mail needs, per locale, as written to
 * `_shared/celebrations-email.json`: the e-mail itself, the celebration lines and the
 * chapter and milestone kind names.
 */
function celebrationsEmailStrings() {
  const strings = {};
  for (const locale of locales) {
    const file = join(root, 'packages', 'shared', 'src', 'i18n', 'locales', `${locale}.json`);
    const catalog = JSON.parse(readFileSync(file, 'utf8'));
    strings[locale] = {
      email: catalog.email.celebrations,
      lines: catalog.celebrations.lines,
      chapterKinds: catalog.story.chapterKinds,
      milestoneKinds: catalog.story.milestoneKinds,
    };
  }
  return JSON.stringify(strings, null, 2) + '\n';
}

/** The `web.pushTest` strings of every locale, as written to `_shared/push-test.json`. */
function pushTestStrings() {
  const strings = {};
  for (const locale of locales) {
    const file = join(root, 'packages', 'shared', 'src', 'i18n', 'locales', `${locale}.json`);
    strings[locale] = JSON.parse(readFileSync(file, 'utf8')).web.pushTest;
  }
  return JSON.stringify(strings, null, 2) + '\n';
}

const copies = {
  'account-schemas.ts': readFileSync(
    join(root, 'packages', 'shared', 'src', 'account', 'schemas.ts'),
    'utf8',
  ),
  'celebrations-email.json': celebrationsEmailStrings(),
  'celebrations.ts': readFileSync(
    join(root, 'packages', 'shared', 'src', 'celebrations', 'celebrations.ts'),
    'utf8',
  ),
  'couple-schemas.ts': readFileSync(
    join(root, 'packages', 'shared', 'src', 'couple', 'schemas.ts'),
    'utf8',
  ),
  'drive-callback.json': driveCallbackStrings(),
  'drive-schemas.ts': readFileSync(
    join(root, 'packages', 'shared', 'src', 'drive', 'schemas.ts'),
    'utf8',
  ),
  'invite-email.json': inviteEmailStrings(),
  'push-test.json': pushTestStrings(),
  'media-schemas.ts': readFileSync(
    join(root, 'packages', 'shared', 'src', 'media', 'schemas.ts'),
    'utf8',
  ),
};

if (process.argv.includes('--check')) {
  const stale = Object.entries(copies).filter(([name, content]) => {
    const file = join(target, name);
    return !existsSync(file) || readFileSync(file, 'utf8') !== content;
  });
  if (stale.length > 0) {
    console.error(
      `Out of date in supabase/functions/_shared: ${stale.map(([name]) => name).join(', ')}. ` +
        'Run `pnpm functions:shared`.',
    );
    process.exit(1);
  }
  console.log('supabase/functions/_shared is up to date');
} else {
  mkdirSync(target, { recursive: true });
  for (const [name, content] of Object.entries(copies)) writeFileSync(join(target, name), content);
  console.log('Updated supabase/functions/_shared');
}
