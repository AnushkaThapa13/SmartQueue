import { useCallback, useEffect, useState } from 'react'

// Runs an async function and exposes { data, loading, error, reload }.
export default function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn()
      setState({ data, loading: false, error: null })
    } catch (e) {
      setState({ data: null, loading: false, error: e.message || 'Something went wrong' })
    }
  }, deps)

  useEffect(() => {
    run()
  }, [run])

  return { ...state, reload: run }
}
