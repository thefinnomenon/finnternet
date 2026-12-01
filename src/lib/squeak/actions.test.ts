import assert from 'node:assert/strict';
import { test } from 'node:test';
import { greetingLocale, resolveAction } from './actions.ts';
import { siteActionSchema } from './protocol.ts';

const article = {
  locale: 'en',
  path: 'writing/london',
  alternates: { en: '/writing/london/' },
} as const;

test('an explicit English choice takes priority over the browser', () => {
  assert.equal(greetingLocale('en', 'en', ['pt-BR']), 'en');
});

test('a localized page and supported browser fallback select the greeting', () => {
  assert.equal(greetingLocale('es', 'en', ['pt-BR']), 'es');
  assert.equal(greetingLocale('en', null, ['fr-CA', 'pt-BR']), 'pt');
});

test('language switches use actual translations and offer a valid fallback link', () => {
  assert.deepEqual(
    resolveAction(
      { type: 'setSiteLanguage', locale: 'pt' },
      {
        ...article,
        alternates: { ...article.alternates, pt: '/pt/writing/londres/' },
      },
    ),
    { type: 'language', locale: 'pt', href: '/pt/writing/londres/' },
  );
  assert.deepEqual(
    resolveAction({ type: 'setSiteLanguage', locale: 'pt' }, article),
    {
      type: 'languageUnavailable',
      locale: 'pt',
      href: '/pt/writing/',
    },
  );
});

test('the theme and known projects resolve without accepting arbitrary destinations', () => {
  assert.deepEqual(
    resolveAction({ type: 'setTheme', mode: 'system' }, article),
    {
      type: 'theme',
      mode: 'system',
    },
  );
  assert.deepEqual(
    resolveAction({ type: 'openProject', projectId: 'wavvy' }, article),
    {
      type: 'project',
      href: '/projects/wavvy/',
      title: 'Wavvy',
    },
  );
  assert.equal(
    resolveAction({ type: 'openProject', projectId: '//example.com' }, article),
    null,
  );
});

test('the Projects index uses the current site language', () => {
  const action = siteActionSchema.parse({ type: 'openProjectsIndex' });
  for (const [locale, href] of [
    ['en', '/projects/'],
    ['pt', '/pt/projects/'],
    ['es', '/es/projects/'],
    ['it', '/it/projects/'],
  ] as const) {
    assert.deepEqual(resolveAction(action, { ...article, locale }), {
      type: 'projectsIndex',
      href,
    });
  }
});
