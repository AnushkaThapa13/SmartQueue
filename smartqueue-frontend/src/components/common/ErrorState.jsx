export default function ErrorState({ message, onRetry }) {
  return <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
    <p className="text-rose-800">{message}</p>
    {onRetry && <button onClick={onRetry} className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white">Try again</button>}</div>;
}
