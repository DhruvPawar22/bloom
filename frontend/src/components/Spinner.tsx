/** Small inline spinner; inherits the surrounding text colour. */
export default function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block w-4 h-4 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin ${className}`}
    />
  )
}
