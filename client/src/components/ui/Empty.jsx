// Liste boşken gösterilen kısa metin
export function Empty({ text, className = '' }) {
  return <p className={`py-6 text-center text-sm text-ink-muted ${className}`}>{text}</p>;
}