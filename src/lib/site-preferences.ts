import type { Locale } from './i18n.ts';
import type { Theme } from './squeak/actions.ts';

export const languageStorageKey = 'finnternet-language';

export function setSiteTheme(mode: Theme): void {
  document.documentElement.dataset.theme = mode;
  try {
    if (mode === 'system') localStorage.removeItem('finnternet-theme');
    else localStorage.setItem('finnternet-theme', mode);
  } catch {
    // The current page can change theme without persistence.
  }
}

export function rememberSiteLanguage(locale: Locale): void {
  try {
    localStorage.setItem(languageStorageKey, locale);
  } catch {
    // The selected URL still determines the next page's language.
  }
}
