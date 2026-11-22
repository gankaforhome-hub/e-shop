// Ukrainian national transliteration (Cabinet of Ministers resolution No. 55, 2010)
const LETTERS: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
  // Russian letters that may come from a CRM name
  ё: 'e',
  ы: 'y',
  э: 'e',
  ъ: '',
};

// At the start of a word these letters are written differently
const WORD_START: Record<string, string> = {
  є: 'ye',
  ї: 'yi',
  й: 'y',
  ю: 'yu',
  я: 'ya',
};

const LETTER = /\p{L}/u;

export const SLUG_MAX_LENGTH = 100;

/**
 * A kebab-case Latin slug from any title: Cyrillic is transliterated, accents dropped,
 * everything else becomes a dash. Empty when nothing usable is left.
 */
export function toSlug(text: string): string {
  // The apostrophe is not transliterated; "зг" is "zgh" so it isn't read as "ж"
  const source = text
    .toLowerCase()
    .replace(/['’ʼ`]/g, '')
    .replace(/зг/g, 'zgh');
  let latin = '';
  let afterLetter = false;
  for (const char of source) {
    latin += (!afterLetter && WORD_START[char]) || (LETTERS[char] ?? char);
    afterLetter = LETTER.test(char);
  }
  return latin
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/^-+|-+$/g, '');
}
