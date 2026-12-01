import { z } from 'zod';
import { htmlLanguage, languageNames, translations } from '../i18n.ts';
import {
  languageStorageKey,
  rememberSiteLanguage,
  setSiteTheme,
} from '../site-preferences.ts';
import {
  asLocale,
  greetingLocale,
  resolveAction,
  type SiteLocation,
} from './actions.ts';
import { squeakCopy, squeakSessionKey } from './copy.ts';
import {
  alternatesSchema,
  chatUrl,
  maxHistory,
  maxMessageLength,
  messageSchema,
  replySchema,
  sourceSchema,
  type ChatReply,
} from './protocol.ts';

const turnSchema = messageSchema.extend({
  language: z.string().max(35).optional(),
  sources: z.array(sourceSchema).optional(),
});
type Turn = z.infer<typeof turnSchema>;
type ReplyEffect = { turn: Turn; navigate?: string };
type ProposedEffect = ReplyEffect & {
  choice?: { label: string; apply: () => ReplyEffect };
};
const sessionSchema = z.object({
  open: z.boolean(),
  history: z.array(turnSchema).max(maxHistory),
});

function readJson(value: string | null | undefined): unknown {
  try {
    return value ? JSON.parse(value) : undefined;
  } catch {
    return undefined;
  }
}

function readSession() {
  try {
    return sessionSchema.safeParse(
      readJson(sessionStorage.getItem(squeakSessionKey)),
    ).data;
  } catch {
    return undefined;
  }
}

export function bindSqueak(root: HTMLElement): void {
  const panel = root.querySelector<HTMLElement>('#squeak-panel');
  const form = root.querySelector('form');
  const input = root.querySelector('input');
  const submit = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  const log = root.querySelector<HTMLOListElement>('[data-log]');
  const status = root.querySelector<HTMLElement>('[data-status]');
  const launch = root.querySelector<HTMLButtonElement>('[data-launch]');
  if (!panel || !form || !input || !submit || !log || !status || !launch)
    return;

  const page: SiteLocation = {
    locale: asLocale(root.dataset.locale) ?? 'en',
    path: root.dataset.path ?? '',
    alternates: alternatesSchema.safeParse(readJson(root.dataset.alternates))
      .data,
  };
  let language: string | null = null;
  try {
    language = localStorage.getItem(languageStorageKey);
  } catch {
    // Chat still works when browser storage is unavailable.
  }
  const preferred = greetingLocale(page.locale, language, navigator.languages);
  const copy = squeakCopy[preferred];
  root.lang = htmlLanguage(preferred);
  for (const [attribute, value] of [
    ['[data-open-label]', copy.open],
    ['[data-greeting]', copy.greeting],
    ['[data-message-label]', copy.message],
  ] as const) {
    const node = root.querySelector(attribute);
    if (node) node.textContent = value;
  }
  root.querySelector('[data-close]')?.setAttribute('aria-label', copy.close);
  log.setAttribute('aria-label', copy.message);
  input.placeholder = copy.placeholder;
  submit.textContent = copy.send;

  let history: Turn[] = [];
  let inFlight: AbortController | undefined;
  function persist(open: boolean): void {
    try {
      sessionStorage.setItem(
        squeakSessionKey,
        JSON.stringify({ open, history }),
      );
    } catch {
      // Current chat remains available in memory.
    }
  }

  const renderTurn = (turn: Turn) => {
    const item = document.createElement('li');
    item.dataset.role = turn.role;
    if (turn.language) item.lang = turn.language;
    const body = document.createElement('p');
    body.textContent = turn.content;
    item.append(body);
    if (turn.sources?.length) {
      const sources = document.createElement('ul');
      for (const source of turn.sources) {
        const entry = document.createElement('li');
        const link = document.createElement('a');
        link.href = source.href;
        link.textContent = source.title;
        entry.append(link);
        sources.append(entry);
      }
      item.append(sources);
    }
    log.append(item);
    const conversation = log.parentElement;
    if (conversation) conversation.scrollTop = conversation.scrollHeight;
    return item;
  };
  panel.addEventListener('toggle', () => {
    const open = panel.matches(':popover-open');
    launch.setAttribute('aria-expanded', String(open));
    persist(open);
  });

  const restoreChat = () => {
    const saved = readSession();
    if (!saved) return;
    history = saved.history;
    log.replaceChildren();
    history.forEach(renderTurn);
    if (saved.open && !panel.matches(':popover-open')) panel.showPopover();
    if (!saved.open && panel.matches(':popover-open')) panel.hidePopover();
  };
  restoreChat();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) restoreChat();
  });
  window.addEventListener('pagehide', () => inFlight?.abort());

  function useReply(reply: ChatReply): ProposedEffect {
    if (reply.kind === 'answer') {
      return {
        turn: {
          role: 'assistant',
          content: reply.answer,
          language: reply.language,
          sources: reply.sources,
        },
      };
    }
    const action = resolveAction(reply.action, page);
    if (!action) throw new Error('Unknown site action');
    const feedbackLocale = asLocale(reply.language) ?? preferred;
    const feedback = squeakCopy[feedbackLocale];
    const projectTitle =
      action.type === 'project'
        ? action.title
        : translations[feedbackLocale].projects;
    const assistant = (content: string): Turn => ({
      role: 'assistant',
      content,
      language: htmlLanguage(feedbackLocale),
    });
    if (action.type === 'languageUnavailable') {
      return {
        turn: {
          ...assistant(feedback.translationMissing),
          sources: [{ title: feedback.switchLanguage, href: action.href }],
        },
      };
    }
    const apply = (): ReplyEffect => {
      if (action.type === 'theme') {
        setSiteTheme(action.mode);
        return { turn: assistant(feedback[action.mode]) };
      }
      if (action.type === 'language') {
        rememberSiteLanguage(action.locale);
        return {
          turn: assistant(feedback.changingLanguage),
          navigate: action.href,
        };
      }
      return {
        turn: assistant(`${feedback.openingProject} ${projectTitle}.`),
        navigate: action.href,
      };
    };
    if (reply.automatic) return apply();
    const label =
      action.type === 'theme'
        ? `${feedback.applyTheme} ${translations[feedbackLocale][action.mode]}`
        : action.type === 'language'
          ? `${feedback.applyLanguage} ${languageNames[action.locale]}`
          : `${feedback.openProject} ${projectTitle}`;
    return { turn: assistant(feedback.suggestion), choice: { label, apply } };
  }

  const commitHistory = (turns: Turn[], navigate?: string) => {
    history = [...history, ...turns].slice(-maxHistory);
    persist(panel.matches(':popover-open'));
    if (navigate && navigate !== window.location.pathname)
      window.location.assign(navigate);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const question = input.value.trim();
    if (!question || question.length > maxMessageLength) return;
    void send(question);
  });

  const send = async (question: string) => {
    const controller = new AbortController();
    inFlight = controller;
    submit.disabled = true;
    status.textContent = copy.busy;
    input.value = '';
    const turn: Turn = { role: 'user', content: question };
    const pending = renderTurn(turn);
    try {
      const messages = [...history, turn]
        .slice(-maxHistory)
        .map(({ role, content }) => ({ role, content }));
      const response = await fetch(chatUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages,
          locale: page.locale,
          greetingLocale: preferred,
        }),
      });
      if (!response.ok) {
        status.textContent =
          response.status === 429 ? copy.rateLimit : copy.unavailable;
        pending.remove();
        if (!input.value) input.value = question;
        return;
      }
      const {
        turn: reply,
        navigate,
        choice,
      } = useReply(replySchema.parse(await response.json()));
      status.textContent = '';
      const row = renderTurn(reply);
      if (choice) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.actionChoice = '';
        button.textContent = choice.label;
        button.addEventListener(
          'click',
          () => {
            const effect = choice.apply();
            button.remove();
            renderTurn(effect.turn);
            input.focus();
            commitHistory([effect.turn], effect.navigate);
          },
          { once: true },
        );
        row.append(button);
      }
      commitHistory([turn, reply], navigate);
    } catch {
      status.textContent = controller.signal.aborted ? '' : copy.unavailable;
      pending.remove();
      if (!input.value) input.value = question;
    } finally {
      submit.disabled = false;
      inFlight = undefined;
    }
  };
  input.disabled = false;
  submit.disabled = false;
}
