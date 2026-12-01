import { z } from 'zod';
import { locales } from '../i18n.ts';
import { contactEmailHref } from '../portfolio.ts';
import { projects, themes } from './actions.ts';

export const chatUrl = '/api/chat';
export const knowledgePath = '/squeak-knowledge.json';
export const maxMessageLength = 1600;
export const maxHistory = 8;
export const localeSchema = z.enum(locales);
export const themeInput = z.object({ mode: z.enum(themes) });
export const languageInput = z.object({ locale: localeSchema });
export const projectInput = z.object({
  projectId: z.enum(projects.map(({ id }) => id)),
});
export const siteActionSchema = z.discriminatedUnion('type', [
  themeInput.extend({ type: z.literal('setTheme') }),
  languageInput.extend({ type: z.literal('setSiteLanguage') }),
  z.object({ type: z.literal('openProjectsIndex') }),
  projectInput.extend({ type: z.literal('openProject') }),
]);

export const languageTag = z
  .string()
  .regex(/^[a-z]{2,8}(?:-[a-z0-9]{1,8}){0,3}$/i);
const relativePath = z
  .string()
  .regex(/^\/[a-z0-9/-]*$/)
  .refine((href) => !href.startsWith('//'));
export const alternatesSchema = z.partialRecord(localeSchema, relativePath);
export const sourceSchema = z.object({
  title: z.string(),
  href: z.union([relativePath, z.literal(contactEmailHref)]),
});

export const messageText = z.string().trim().min(1).max(maxMessageLength);
export const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: messageText,
});
export const requestSchema = z.object({
  locale: localeSchema,
  greetingLocale: localeSchema,
  messages: z
    .array(messageSchema)
    .min(1)
    .max(maxHistory)
    .refine((messages) => messages.at(-1)?.role === 'user'),
});

const answerSchema = z.object({
  language: languageTag,
  kind: z.literal('answer'),
  answer: messageText,
  sources: z.array(sourceSchema),
});
export const replySchema = z.discriminatedUnion('kind', [
  answerSchema,
  z.object({
    kind: z.literal('action'),
    action: siteActionSchema,
    automatic: z.boolean(),
    language: languageTag,
  }),
]);

export type ChatRequest = z.infer<typeof requestSchema>;
export type ChatMessage = z.infer<typeof messageSchema>;
export type ChatReply = z.infer<typeof replySchema>;
