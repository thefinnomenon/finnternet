import type { Locale } from '../i18n.ts';

export const squeakSessionKey = 'finnternet-squeak-session';

export const squeakCopy = {
  en: {
    open: 'Ask Squeak',
    close: 'Close chat',
    greeting:
      'Hey, I’m Squeak, Finnternet’s AI assistant. What brought you by?',
    message: 'Message Squeak',
    placeholder: 'Ask about Chris, his projects, or this site…',
    send: 'Send',
    busy: 'Squeak is thinking…',
    scope:
      'I’m here for questions about Chris and Finnternet. Ask me about his projects, work, or writing.',
    unknown: 'I don’t have that detail.',
    unavailable: 'Squeak couldn’t reply. Try again in a moment.',
    rateLimit: 'Give Squeak a minute, then try again.',
    translationMissing:
      'This page doesn’t have that translation. You can switch from this link.',
    switchLanguage: 'Open the translated section',
    changingLanguage: 'Switching the site language.',
    openingProject: 'Opening',
    suggestion: 'You can do that here.',
    applyTheme: 'Set theme to',
    applyLanguage: 'Switch site to',
    openProject: 'Open',
    light: 'Light mode is on.',
    dark: 'Dark mode is on.',
    system: 'The site now follows your system theme.',
  },
  es: {
    open: 'Pregunta a Squeak',
    close: 'Cerrar el chat',
    greeting:
      '¡Hola! Soy Squeak, el asistente de IA de Finnternet. ¿Qué te trajo por aquí?',
    message: 'Mensaje para Squeak',
    placeholder: 'Pregunta por Chris, sus proyectos o el sitio…',
    send: 'Enviar',
    busy: 'Squeak está pensando…',
    scope:
      'Puedo responder preguntas sobre Chris y Finnternet. Pregúntame por sus proyectos, su trabajo o sus artículos.',
    unknown: 'No tengo ese dato.',
    unavailable: 'Squeak no pudo responder. Inténtalo de nuevo en un momento.',
    rateLimit: 'Dale un minuto a Squeak y vuelve a intentarlo.',
    translationMissing:
      'Esta página no tiene esa traducción. Puedes cambiar desde este enlace.',
    switchLanguage: 'Abrir la sección traducida',
    changingLanguage: 'Cambiando el idioma del sitio.',
    openingProject: 'Abriendo',
    suggestion: 'Puedes hacerlo desde aquí.',
    applyTheme: 'Cambiar el tema a',
    applyLanguage: 'Cambiar el sitio a',
    openProject: 'Abrir',
    light: 'El modo claro está activado.',
    dark: 'El modo oscuro está activado.',
    system: 'El sitio ya sigue el tema del sistema.',
  },
  pt: {
    open: 'Pergunte ao Squeak',
    close: 'Fechar o chat',
    greeting:
      'Oi! Eu sou o Squeak, o assistente de IA do Finnternet. O que te trouxe por aqui?',
    message: 'Mensagem para o Squeak',
    placeholder: 'Pergunte sobre o Chris, os projetos ou o site…',
    send: 'Enviar',
    busy: 'O Squeak está pensando…',
    scope:
      'Posso responder a perguntas sobre o Chris e o Finnternet. Pergunte sobre os projetos, o trabalho ou os textos dele.',
    unknown: 'Não tenho essa informação.',
    unavailable:
      'O Squeak não conseguiu responder. Tente de novo daqui a pouco.',
    rateLimit: 'Dê um minutinho ao Squeak e tente de novo.',
    translationMissing:
      'Esta página não tem essa tradução. Você pode mudar por este link.',
    switchLanguage: 'Abrir a seção traduzida',
    changingLanguage: 'Mudando o idioma do site.',
    openingProject: 'Abrindo',
    suggestion: 'Dá pra fazer isso por aqui.',
    applyTheme: 'Mudar o tema para',
    applyLanguage: 'Mudar o site para',
    openProject: 'Abrir',
    light: 'O modo claro está ativado.',
    dark: 'O modo escuro está ativado.',
    system: 'O site agora segue o tema do sistema.',
  },
  it: {
    open: 'Chiedi a Squeak',
    close: 'Chiudi la chat',
    greeting:
      'Ciao! Sono Squeak, l’assistente IA di Finnternet. Che ti porta qui?',
    message: 'Messaggio per Squeak',
    placeholder: 'Chiedi di Chris, dei suoi progetti o del sito…',
    send: 'Invia',
    busy: 'Squeak sta pensando…',
    scope:
      'Posso rispondere a domande su Chris e Finnternet. Chiedimi dei suoi progetti, del suo lavoro o dei suoi articoli.',
    unknown: 'Non ho questa informazione.',
    unavailable: 'Squeak non è riuscito a rispondere. Riprova tra un momento.',
    rateLimit: 'Dai un minuto a Squeak e riprova.',
    translationMissing:
      'Questa pagina non è disponibile in quella lingua. Puoi cambiare da questo link.',
    switchLanguage: 'Apri la sezione tradotta',
    changingLanguage: 'Sto cambiando la lingua del sito.',
    openingProject: 'Apertura di',
    suggestion: 'Puoi farlo da qui.',
    applyTheme: 'Imposta il tema su',
    applyLanguage: 'Cambia la lingua del sito in',
    openProject: 'Apri',
    light: 'Il tema chiaro è attivo.',
    dark: 'Il tema scuro è attivo.',
    system: 'Il sito ora segue il tema di sistema.',
  },
} satisfies Record<Locale, Record<string, string>>;
