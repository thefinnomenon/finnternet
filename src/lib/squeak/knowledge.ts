import curated from '../../data/squeak-facts.json' with { type: 'json' };
import { translations } from '../i18n.ts';
import {
  contactEmail,
  contactEmailHref,
  educationEntries,
  projectEntries,
  workEntries,
} from '../portfolio.ts';

export interface Source {
  title: string;
  href: string;
}

export interface Fact {
  id: string;
  text: string;
  sourceIds: string[];
}

export interface Knowledge {
  sources: Record<string, Source>;
  facts: Fact[];
}

export interface PublicArticle {
  key: string;
  href: string;
  title: string;
  description: string;
  tags: string[];
  locations: string[];
}

const english = translations.en;
const curatedExamples: Readonly<Record<string, string | undefined>> =
  curated.projectExamples;
const curatedPlaces: Readonly<Record<string, string[] | undefined>> =
  curated.writingDestinations;

export function assembleKnowledge(articles: PublicArticle[]): Knowledge {
  const sources: Knowledge['sources'] = {
    ...curated.sources,
    about: { title: 'About Finnternet', href: '/about/' },
    'work-contact': { title: contactEmail, href: contactEmailHref },
  };
  const facts: Fact[] = [
    ...curated.facts,
    {
      id: 'about',
      text: [
        english.hello,
        english.aboutIntro,
        english.aboutBody,
        english.aboutLanguages,
      ].join(' '),
      sourceIds: ['about'],
    },
  ];

  for (const { href, title, descriptionKey } of projectEntries) {
    const id = href.replace(/^\/projects\/|\/$/g, '');
    sources[id] = { title, href };
    facts.push({
      id: 'project:' + id,
      text: [
        `Project: ${title}. ${english[descriptionKey]}`,
        curatedExamples[id],
      ]
        .filter(Boolean)
        .join(' '),
      sourceIds: [id],
    });
  }

  for (const [index, entry] of workEntries.entries()) {
    facts.push({
      id: `work:${index}`,
      text: [
        `${entry.company}: ${english[entry.roleKey]} (${entry.startedOn} to ${entry.endedOn}).`,
        entry.descriptionKey && english[entry.descriptionKey],
      ]
        .filter(Boolean)
        .join(' '),
      sourceIds: [entry.href === '/work/whistle/' ? 'whistle' : 'work-history'],
    });
  }
  for (const [index, entry] of educationEntries.entries()) {
    facts.push({
      id: `education:${index}`,
      text: `${entry.school}: ${entry.qualificationKeys.map((key) => english[key]).join('; ')} (${entry.startedOn}–${entry.endedOn}).`,
      sourceIds: ['work-history'],
    });
  }

  for (const { key, title, description, href, tags, locations } of articles) {
    const id = `writing:${href}`;
    const places = [...new Set([...locations, ...(curatedPlaces[key] ?? [])])];
    sources[id] = { title, href };
    facts.push({
      id,
      text: [
        `Published writing: ${title}. ${description}`,
        tags.length && `Topics: ${tags.join(', ')}.`,
        places.length &&
          `Places Chris wrote about visiting: ${places.join(', ')}.`,
      ]
        .filter(Boolean)
        .join(' '),
      sourceIds: [id],
    });
  }

  for (const fact of facts) {
    for (const id of fact.sourceIds) {
      if (!Object.hasOwn(sources, id)) {
        throw new Error(
          `Squeak fact "${fact.id}" refers to missing page "${id}".`,
        );
      }
    }
  }
  return { facts, sources };
}
