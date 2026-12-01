import { localePath, locales, type Locale } from '../i18n.ts';
import { projectEntries, whistleWork } from '../portfolio.ts';

export const themes = ['light', 'dark', 'system'] as const;
export type Theme = (typeof themes)[number];

export const projects = [
  ...projectEntries.map(({ title, href }) => ({
    id: href.replace(/^\/projects\/|\/$/g, ''),
    title,
    href,
  })),
  { id: 'whistle', title: 'Whistle', href: whistleWork.href },
];

export type SiteAction =
  | { type: 'setTheme'; mode: Theme }
  | { type: 'setSiteLanguage'; locale: Locale }
  | { type: 'openProjectsIndex' }
  | { type: 'openProject'; projectId: string };

const themeWords = {
  light: /\b(light|claro|chiaro)\b/,
  dark: /\b(dark|escuro|oscuro|scuro)\b/,
  system: /\b(system|sistema)\b/,
};
const languageWords = {
  en: /\b(english|ingles|inglese)\b/,
  es: /\b(spanish|espanol|espanhol|spagnolo)\b/,
  pt: /\b(portuguese|portugues|portoghese)\b/,
  it: /\b(italian|italiano)\b/,
};
const normalize = (text: string) =>
  text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

function commandText(message: string): string {
  return normalize(message)
    .replace(/^(please|por favor|per favore)[, ]+/, '')
    .replace(
      /^(can you|could you|would you|pode|poderia|puedes|podrias|puoi|potresti)\s+/,
      '',
    );
}

const projectsIndexRequests = {
  en: {
    direct:
      /^(?:open|go to|take me to|navigate(?: me)? to) (?:the )?projects(?: (?:page|index|list))?$/,
    collection: /^(?:show me )?all (?:of )?(?:(?:his|the) )?projects$/,
  },
  es: {
    direct:
      /^(?:abre|ir a|llevame a) (?:la (?:pagina|lista) de |los )?proyectos$/,
    collection: /^todos (?:sus|los) proyectos$/,
  },
  pt: {
    direct:
      /^(?:abra|abre|va para|me leve (?:para|a)|me levar (?:para|a)) (?:(?:a )?(?:pagina|lista) de |os )?projetos$/,
    collection: /^todos (?:os|seus) projetos$/,
  },
  it: {
    direct:
      /^(?:apri|vai a|vai alla|portami a|portami alla) (?:(?:la )?(?:pagina|lista) dei |i )?progetti$/,
    collection: /^tutti (?:i suoi|i) progetti$/,
  },
};

export function matchProjectsIndexRequest(message: string) {
  const command = commandText(message).replace(/[?!.]+$/, '');
  for (const locale of locales) {
    const { direct, collection } = projectsIndexRequests[locale];
    if (direct.test(command)) return { locale, automatic: true };
    if (collection.test(command)) return { locale, automatic: false };
  }
  return undefined;
}

// Recognize clear commands independently of the model. Other proposals need a click.
export function isDirectActionRequest(
  message: string,
  action: SiteAction,
): boolean {
  const command = commandText(message);
  if (/\b(or|ou|oppure)\b/.test(command)) return false;
  switch (action.type) {
    case 'setTheme':
      return (
        /^(turn on|set|use|switch|change|ative|ativa|mude|muda|activa|cambia|attiva|imposta)\b/.test(
          command,
        ) &&
        themeWords[action.mode].test(command) &&
        themes.filter((mode) => themeWords[mode].test(command)).length === 1
      );
    case 'setSiteLanguage':
      return (
        /^(set|switch|change|mude|muda|altere|cambia|cambie|imposta)\b/.test(
          command,
        ) &&
        /\b(site|website|sito|sitio|pagina|page)\b/.test(command) &&
        languageWords[action.locale].test(command)
      );
    case 'openProjectsIndex':
      // Clear requests for the index are handled before calling the model.
      return false;
    case 'openProject': {
      if (
        !/^(open|go to|take me to|abra|abre|va para|me leve|ir a|lleva|apri|vai)\b/.test(
          command,
        )
      )
        return false;
      const matching = projects.filter(({ title }) =>
        command.includes(normalize(title)),
      );
      return matching.length === 1 && matching[0]?.id === action.projectId;
    }
  }
}

export interface SiteLocation {
  locale: Locale;
  path: string;
  alternates: Partial<Record<Locale, string>> | undefined;
}

export function asLocale(value: string | null | undefined): Locale | undefined {
  const language = value?.toLowerCase().split('-')[0];
  return locales.find((locale) => locale === language);
}

export function greetingLocale(
  pageLocale: Locale,
  savedLocale: string | null,
  browserLanguages: readonly string[],
): Locale {
  if (pageLocale !== 'en') return pageLocale;
  return (
    asLocale(savedLocale) ??
    browserLanguages.map(asLocale).find(Boolean) ??
    pageLocale
  );
}

export function resolveAction(action: SiteAction, page: SiteLocation) {
  switch (action.type) {
    case 'setTheme':
      return { type: 'theme', mode: action.mode } as const;
    case 'setSiteLanguage': {
      const locale = action.locale;
      const href =
        page.alternates?.[locale] ??
        (page.alternates ? undefined : localePath(locale, page.path));
      if (href) return { type: 'language', locale, href } as const;
      const section = page.path.split('/')[0] ?? '';
      return {
        type: 'languageUnavailable',
        locale,
        href: localePath(locale, section),
      } as const;
    }
    case 'openProjectsIndex':
      return {
        type: 'projectsIndex',
        href: localePath(page.locale, 'projects'),
      } as const;
    case 'openProject': {
      const project = projects.find(({ id }) => id === action.projectId);
      return project
        ? ({
            type: 'project',
            href: project.href,
            title: project.title,
          } as const)
        : null;
    }
  }
}
