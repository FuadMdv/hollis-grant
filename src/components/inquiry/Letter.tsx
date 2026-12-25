/** A note of a few lines is set larger, so it does not look lost beside the chain. */
const SHORT = 340;

type LetterProps = { text: string; names: string[]; activeName: string | null };

/** The original text. Names picked out of it are underlined; the one in question stands out. */
export function Letter({ text, names, activeName }: LetterProps) {
  const known = names.map((name) => name.trim()).filter((name) => name.length > 1);
  const isShort = text.length < SHORT || undefined;
  if (!known.length) return <p className="letter" data-short={isShort}>{text}</p>;
  // Longer names first, so "Salgado Roofing" is not cut short by "Salgado".
  const pattern = known.sort((a, b) => b.length - a.length).map(escapeForSearch).join("|");
  const isActive = (piece: string) => piece.toLowerCase() === activeName?.trim().toLowerCase();
  // Splitting on a group puts every matched name at an odd place.
  const pieces = text.split(new RegExp(`(${pattern})`, "gi"));
  return (
    <p className="letter" data-short={isShort}>
      {pieces.map((piece, i) => (i % 2 ? <mark key={i} data-active={isActive(piece) || undefined}>{piece}</mark> : piece))}
    </p>
  );
}

const escapeForSearch = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
