/** The sentence of a letter that names someone, or its first full sentence. */
export function sentenceWith(name: string | undefined, text: string) {
  const sentences = text.split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map((sentence) => sentence.trim()).filter((sentence) => /[.!?]$/.test(sentence));
  return (name && sentences.find((sentence) => sentence.includes(name))) || sentences[0] || text;
}
