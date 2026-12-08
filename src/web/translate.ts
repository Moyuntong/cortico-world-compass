type LanguagePair = { sourceLanguage: string; targetLanguage: string };
type LocalTranslator = { translate(text: string): Promise<string> };
type Detector = { detect(text: string): Promise<{ detectedLanguage: string; confidence: number }[]> };
const browser = globalThis as typeof globalThis & {
  Translator?: { availability(pair: LanguagePair): Promise<string>; create(pair: LanguagePair): Promise<LocalTranslator> };
  LanguageDetector?: { availability(): Promise<string>; create(): Promise<Detector> };
};
const cache = new Map([
  ['Cortico World: QQ group and private chats through a OneBot v11 forward WebSocket, with a draft-and-confirm gate on replies',
    'Cortico World：通过 OneBot v11 正向 WebSocket 接入 QQ 群聊和私聊。回复先生成草稿，再经确认发送。'],
  ['draft-and-confirm', '先起草，再确认'],
]);
const translators = new Map<string, Promise<LocalTranslator | null>>();
const pending = new Map<string, Promise<string | null>>();
let detector: Promise<Detector | null> | undefined;
let queue = Promise.resolve();
const pair = (sourceLanguage: string) => ({ sourceLanguage, targetLanguage: 'zh' });
export const canEnableTranslation = !!browser.Translator;
export const pendingLanguages = new Set<string>();
const enableListeners = new Set<() => void>();
export function onLanguagesChange(listener: () => void) {
  enableListeners.add(listener);
  return () => enableListeners.delete(listener);
}
function notify() { for (const listener of enableListeners) listener(); }

export function enableTranslation(language = 'en'): Promise<boolean> {
  if (!browser.Translator) return Promise.resolve(false);
  // Browser APIs require a user gesture for model downloads.
  if (browser.LanguageDetector) detector = browser.LanguageDetector.create().catch(() => null);
  const request = browser.Translator.create(pair(language)).catch(() => null);
  translators.set(language, request);
  return request.then(engine => {
    if (engine) pendingLanguages.delete(language);
    notify();
    return !!engine;
  });
}

async function languageOf(text: string, hint?: string): Promise<string> {
  if (hint && !/^zh(?:-|$)/i.test(hint)) return hint;
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(text)) return 'ja';
  if (/\p{Script=Hangul}/u.test(text)) return 'ko';
  if (browser.LanguageDetector) {
    detector ??= browser.LanguageDetector.availability().then(state =>
      state === 'available' ? browser.LanguageDetector!.create() : null).catch(() => null);
    try {
      const hits = await (await detector)?.detect(text.slice(0, 1000));
      const top = hits?.[0];
      if (top && top.detectedLanguage !== 'und' && top.confidence >= 0.6) return top.detectedLanguage;
    } catch { /* Language could not be detected. */ }
  }
  if (/\p{Script=Han}/u.test(text)) return 'zh';
  return /^[\x00-\x7f]+$/.test(text) ? 'en' : '';
}

async function getTranslator(language: string) {
  const api = browser.Translator;
  if (!api) return null;
  if (!translators.has(language)) {
    translators.set(language, api.availability(pair(language)).then(state => {
      if (state === 'available') return api.create(pair(language));
      if (state === 'downloadable' || state === 'downloading') {
        pendingLanguages.add(language);
        notify();
      }
      return null;
    }).catch(() => null));
  }
  return translators.get(language);
}

export function translateToChinese(text: string, hint?: string): Promise<string | null> {
  if (cache.has(text)) return Promise.resolve(cache.get(text)!);
  if (!browser.Translator || !/\p{Letter}/u.test(text) || /^[\w./@-]+$/.test(text.trim())) return Promise.resolve(null);
  const key = (hint ?? '') + '\n' + text;
  const existing = pending.get(key);
  if (existing) return existing;
  const task = (async () => {
    const language = await languageOf(text, hint);
    if (!language || /^zh(?:-|$)/i.test(language)) return null;
    const engine = await getTranslator(language);
    if (!engine) return null;
    const work = queue.then(async () => {
      const translated = await engine.translate(text);
      if (!/\p{Script=Han}/u.test(translated) || translated === text) return null;
      cache.set(text, translated);
      return translated;
    }).catch(() => null);
    queue = work.then(() => undefined);
    return work;
  })().catch(() => null);
  pending.set(key, task);
  void task.finally(() => pending.delete(key));
  return task;
}
