/** Two letters on a tinted circle. We never show an invented face. */
export function Initials({ name }: { name: string }) {
  const words = name.split(" ");
  return <span className="initials" aria-hidden="true">{words[0][0]}{words.length > 1 && words[words.length - 1][0]}</span>;
}
