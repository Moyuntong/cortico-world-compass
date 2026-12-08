export const themes = {
  whale: 'DeepSeek · 鲸鱼娘',
  cat: 'Gemini · 猫猫',
  lady: 'Claude · 大小姐',
  dragon: 'GPT · 龙娘',
} as const;

export type Theme = keyof typeof themes;
export const isTheme = (value: unknown): value is Theme =>
  typeof value === 'string' && Object.hasOwn(themes, value);
