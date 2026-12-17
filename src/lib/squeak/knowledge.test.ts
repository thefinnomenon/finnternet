import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assembleKnowledge } from './knowledge.ts';
import { sourceSchema } from './protocol.ts';

test('public writing and curated destinations have their own canonical citations', () => {
  const knowledge = assembleKnowledge([
    {
      key: 'travel-peru',
      title: 'Peru',
      description: 'A trip to Peru.',
      href: '/writing/peru/',
      tags: ['travel'],
      locations: [],
    },
    {
      key: 'new-trip',
      title: 'Three days in Lisbon',
      description: 'A walking trip around Lisbon.',
      href: '/writing/lisbon/',
      tags: ['travel'],
      locations: ['Lisbon', 'Portugal'],
    },
  ]);
  assert.deepEqual(knowledge.sources['writing:/writing/lisbon/'], {
    title: 'Three days in Lisbon',
    href: '/writing/lisbon/',
  });
  assert.ok(
    knowledge.facts.some(
      ({ text, sourceIds }) =>
        text.includes('Machu Picchu') &&
        sourceIds.includes('writing:/writing/peru/'),
    ),
  );
  assert.ok(
    knowledge.facts.some(
      ({ text, sourceIds }) =>
        text.includes('Portugal') &&
        sourceIds.includes('writing:/writing/lisbon/'),
    ),
  );
});

test('the catalog, about page, and skill examples have valid sources', () => {
  const knowledge = assembleKnowledge([]);
  assert.ok(
    knowledge.facts.some(
      ({ text, sourceIds }) =>
        text.includes('Wavvy') && sourceIds.includes('wavvy'),
    ),
  );
  assert.ok(
    knowledge.facts.some(
      ({ text, sourceIds }) =>
        text.includes('pgvector') && sourceIds.includes('wavvy'),
    ),
  );
  assert.equal(knowledge.sources.about?.href, '/about/');
  assert.ok(
    knowledge.facts.every(({ sourceIds }) =>
      sourceIds.every((id) => Object.hasOwn(knowledge.sources, id)),
    ),
  );
});

test('HeyNico points to its portfolio page and identifies private access', () => {
  const { sources, facts } = assembleKnowledge([]);
  assert.deepEqual(sources.heynico, {
    title: 'HeyNico',
    href: '/projects/heynico/',
  });
  const project = facts.find(({ id }) => id === 'project:heynico');
  assert.ok(project);
  assert.deepEqual(project.sourceIds, ['heynico']);
  assert.match(project.text, /private/i);
  assert.match(project.text, /no public demo/i);
});

test('availability answers can link to Chris’s public address', () => {
  const knowledge = assembleKnowledge([]);
  const availability = knowledge.facts.find(
    ({ id }) => id === 'work-availability',
  );
  assert.ok(availability);
  assert.match(availability.text, /is open to work/);
  assert.deepEqual(availability.sourceIds, ['work-contact']);

  const source = sourceSchema.parse(knowledge.sources['work-contact']);
  assert.equal(source.href, `mailto:${source.title}`);
  for (const href of [
    'mailto:someone@example.com',
    `${source.href}?bcc=someone@example.com`,
  ]) {
    assert.equal(sourceSchema.safeParse({ ...source, href }).success, false);
  }
});
