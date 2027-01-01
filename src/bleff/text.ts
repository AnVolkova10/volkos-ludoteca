// How BLEFF reads what is typed. The backend has the same rule (apps-script/Bleff.gs): a test holds the two together.

/**
 * A definition as the backend keeps it (apps-script/Bleff.gs, bleffSentence): one space between words, a capital
 * first letter and no full stop at the end, so nobody is told apart by how they type.
 */
export function asHandedIn(text: string): string {
  const plain = text.replace(/\s+/g, ' ').trim().replace(/[.\u2026\s]+$/, '');
  for (let index = 0; index < plain.length; index++) {
    const letter = plain.charAt(index);
    // A definition that starts with a number has no first letter to raise.
    if (letter >= '0' && letter <= '9') return plain;
    if (letter.toLowerCase() !== letter.toUpperCase()) return plain.slice(0, index) + letter.toUpperCase() + plain.slice(index + 1);
  }
  return plain;
}

/** Two texts that are the same once handed in. */
export function sameText(a: string, b: string): boolean {
  return asHandedIn(a) === asHandedIn(b);
}
