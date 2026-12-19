/** The first of the browser's languages that the app speaks. None of them: Spanish, the collection's own. */
export function browserLang(languages: readonly string[]): 'en' | 'es' {
  for (const language of languages) {
    const code = language.toLowerCase();
    if (code.startsWith('es')) return 'es';
    if (code.startsWith('en')) return 'en';
  }
  return 'es';
}
