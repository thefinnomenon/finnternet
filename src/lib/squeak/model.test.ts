import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MockLanguageModelV4 } from 'ai/test';
import { answerSqueak } from './model.ts';
import { maxMessageLength } from './protocol.ts';

type ModelResult = Awaited<ReturnType<MockLanguageModelV4['doGenerate']>>;
const usage = {
  inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 24, text: 24, reasoning: 0 },
};
const knowledge = {
  facts: [{ id: 'example', text: 'Wavvy uses FFmpeg.', sourceIds: ['wavvy'] }],
  sources: { wavvy: { title: 'Wavvy', href: '/projects/wavvy/' } },
};
const chat = (content: string) => ({
  locale: 'en' as const,
  greetingLocale: 'en' as const,
  messages: [{ role: 'user' as const, content }],
});

function actionModel(toolName: string, input: string) {
  return new MockLanguageModelV4({
    doGenerate: {
      content: [{ type: 'tool-call', toolCallId: 'call-1', toolName, input }],
      finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
      usage,
      warnings: [],
    },
  });
}

test('citations come from the specific public facts used in an answer', async () => {
  const reply: ModelResult = {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          answer: 'O Wavvy usa FFmpeg.',
          language: 'pt-BR',
          disposition: 'grounded',
          factIds: ['example'],
        }),
      },
    ],
    finishReason: { unified: 'stop', raw: 'stop' },
    usage,
    warnings: [],
  };
  const model = new MockLanguageModelV4({ doGenerate: reply });
  assert.deepEqual(
    await answerSqueak(model, chat('Quais projetos usam FFmpeg?'), knowledge),
    {
      kind: 'answer',
      answer: 'O Wavvy usa FFmpeg.',
      language: 'pt-BR',
      sources: [{ title: 'Wavvy', href: '/projects/wavvy/' }],
    },
  );
  const prompt = model.doGenerateCalls[0]?.prompt;
  assert.ok(JSON.stringify(prompt).includes('Wavvy uses FFmpeg.'));
});

test('the model response schema limits answer length and allows only public fact IDs', async () => {
  const model = new MockLanguageModelV4({
    doGenerate: {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            answer: 'Wavvy uses FFmpeg.',
            language: 'en',
            disposition: 'grounded',
            factIds: ['example'],
          }),
        },
      ],
      finishReason: { unified: 'stop', raw: 'stop' },
      usage,
      warnings: [],
    },
  });
  await answerSqueak(model, chat('Tell me about Chris’s projects.'), knowledge);

  const format = model.doGenerateCalls[0]?.responseFormat;
  assert.equal(format?.type, 'json');
  const answer = format.schema?.properties?.answer;
  assert.ok(answer && typeof answer === 'object');
  assert.equal(answer.maxLength, maxMessageLength);
  const factIds = format.schema?.properties?.factIds;
  assert.ok(factIds && typeof factIds === 'object');
  assert.deepEqual(factIds.items, { type: 'string', enum: ['example'] });
});

test('model requests become typed browser actions', async () => {
  const cases = [
    ['setTheme', { mode: 'dark' }, 'Turn on dark mode.'],
    ['setSiteLanguage', { locale: 'pt' }, 'Switch the site to Portuguese.'],
    ['openProject', { projectId: 'wavvy' }, 'Open Wavvy.'],
  ] as const;
  for (const [type, input, question] of cases) {
    assert.deepEqual(
      await answerSqueak(
        actionModel(type, JSON.stringify({ ...input, language: 'en' })),
        chat(question),
        knowledge,
      ),
      {
        kind: 'action',
        action: { type, ...input },
        automatic: true,
        language: 'en',
      },
    );
  }
});

test('clear Projects index requests and collection follow-ups never select a single project', async () => {
  const model = actionModel(
    'openProject',
    '{"projectId":"wavvy","language":"en"}',
  );
  for (const [message, language, automatic] of [
    ['can you navigate me to the projects page', 'en', true],
    ['all his projects', 'en', false],
    ['Pode me levar à página de projetos?', 'pt-BR', true],
    ['Ir a la página de proyectos.', 'es', true],
    ['Apri la pagina dei progetti.', 'it', true],
  ] as const) {
    assert.deepEqual(await answerSqueak(model, chat(message), knowledge), {
      kind: 'action',
      action: { type: 'openProjectsIndex' },
      language,
      automatic,
    });
  }
  assert.equal(model.doGenerateCalls.length, 0);
});

test('a model-suggested Projects index requires confirmation', async () => {
  const model = actionModel('openProjectsIndex', '{"language":"en"}');
  assert.deepEqual(
    await answerSqueak(
      model,
      chat('Is there somewhere I can browse the entire portfolio?'),
      knowledge,
    ),
    {
      kind: 'action',
      action: { type: 'openProjectsIndex' },
      language: 'en',
      automatic: false,
    },
  );
});

test('unregistered projects cannot become browser actions', async () => {
  await assert.rejects(
    answerSqueak(
      actionModel(
        'openProject',
        '{"projectId":"//example.com","language":"en"}',
      ),
      chat('Open a project.'),
      knowledge,
    ),
  );
});

test('questions and mismatched targets cannot apply actions automatically', async () => {
  const tool = actionModel('setTheme', '{"mode":"dark","language":"pt-BR"}');
  for (const [question, automatic] of [
    ['O site tem modo escuro?', false],
    ['Ative o modo escuro.', true],
    ['Ative o modo claro.', false],
  ] as const) {
    assert.deepEqual(await answerSqueak(tool, chat(question), knowledge), {
      kind: 'action',
      action: { type: 'setTheme', mode: 'dark' },
      automatic,
      language: 'pt-BR',
    });
  }
});

test('an empty or overlong model answer cannot corrupt the next request', async () => {
  for (const answer of ['   ', 'x'.repeat(1601)]) {
    const model = new MockLanguageModelV4({
      doGenerate: {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              answer,
              language: 'en',
              disposition: 'unknown',
              factIds: [],
            }),
          },
        ],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage,
        warnings: [],
      },
    });
    await assert.rejects(
      answerSqueak(model, chat('Tell me about Chris.'), knowledge),
    );
  }
});

test('off-topic and conversation replies use the site’s localized redirect', async () => {
  for (const [question, answer, disposition, language, expected] of [
    [
      'what is 1+1',
      '1 + 1 = 2',
      'conversation',
      'en',
      'I’m here for questions about Chris and Finnternet. Ask me about his projects, work, or writing.',
    ],
    [
      'can you make a python program to sort a list of students',
      'Here is a Python program.',
      'offTopic',
      'en',
      'I’m here for questions about Chris and Finnternet. Ask me about his projects, work, or writing.',
    ],
    [
      'Quanto é 1+1?',
      'O resultado é dois.',
      'offTopic',
      'pt-BR',
      'Posso responder a perguntas sobre o Chris e o Finnternet. Pergunte sobre os projetos, o trabalho ou os textos dele.',
    ],
  ] as const) {
    const model = new MockLanguageModelV4({
      doGenerate: {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              answer,
              language,
              disposition,
              factIds: ['example'],
            }),
          },
        ],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage,
        warnings: [],
      },
    });
    assert.deepEqual(await answerSqueak(model, chat(question), knowledge), {
      kind: 'answer',
      answer: expected,
      language,
      sources: [],
    });
  }
});

test('factual replies require known evidence and unknown replies can omit it', async () => {
  function model(disposition: string, factIds: string[]) {
    return new MockLanguageModelV4({
      doGenerate: {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              answer: 'Chris’s favorite song is Happy Birthday.',
              language: 'en',
              disposition,
              factIds,
            }),
          },
        ],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage,
        warnings: [],
      },
    });
  }
  const question = chat('What is Chris’s favorite song?');
  await assert.rejects(
    answerSqueak(model('grounded', []), question, knowledge),
  );
  await assert.rejects(
    answerSqueak(model('grounded', ['wavvy']), question, knowledge),
  );
  assert.deepEqual(
    await answerSqueak(model('unknown', []), question, knowledge),
    {
      kind: 'answer',
      answer: 'I don’t have that detail.',
      language: 'en',
      sources: [],
    },
  );
});
