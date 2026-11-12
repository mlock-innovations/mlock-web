/** The values a dictionary text can have filled in, for example { id: 'AB12' } for "Booking #{{id}}". */
export type TextValues = Readonly<Record<string, string | number>>;

/**
 * A piece of text that is ready to be shown in whichever language the person uses, without the lib code
 * itself knowing any language:
 * - key: a dictionary text, with values to fill in if it has any;
 * - text: words that came from somewhere else (a server description, an invoice number) and are shown as they are;
 * - joined: several of these shown one after another, separated by a middle dot.
 */
export type LocalizedText =
  | { readonly kind: 'key'; readonly key: string; readonly values?: TextValues }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'joined'; readonly parts: readonly LocalizedText[] };

/** Looks up a dictionary text in the person's language. A screen passes its `t` wrapped to this shape. */
export type Translate = (key: string, values?: TextValues) => string;

const SEPARATOR = ' · ';

export function localizedKey(key: string, values?: TextValues): LocalizedText {
  return values === undefined ? { kind: 'key', key } : { kind: 'key', key, values };
}

export function plainText(text: string): LocalizedText {
  return { kind: 'text', text };
}

export function joinedText(parts: readonly LocalizedText[]): LocalizedText {
  return { kind: 'joined', parts };
}

/** The words as a string in the person's language. Parts that come out empty are left out of a joined text. */
export function resolveText(text: LocalizedText, translate: Translate): string {
  switch (text.kind) {
    case 'key':
      return translate(text.key, text.values);
    case 'text':
      return text.text;
    case 'joined':
      return text.parts
        .map((part) => resolveText(part, translate))
        .filter((resolved) => resolved !== '')
        .join(SEPARATOR);
  }
}

/** Every dictionary key a text uses, so a test can check that each one has words in every language. */
export function textKeys(text: LocalizedText): string[] {
  switch (text.kind) {
    case 'key':
      return [text.key];
    case 'text':
      return [];
    case 'joined':
      return text.parts.flatMap(textKeys);
  }
}
