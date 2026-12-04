import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Charge une ressource identifiée par `key` (null = désactivé).
 * - Conserve les données affichées pendant un rafraîchissement de la même clé.
 * - `pollMs(data)` : intervalle de rafraîchissement automatique (0 = aucun).
 */
export function useAsync(key, loader, { pollMs } = {}) {
  const [state, setState] = useState({ key: null, data: null, loading: key != null, error: null })
  const [nonce, setNonce] = useState(0)
  const force = useRef(false)
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => {
    if (key == null) return
    let alive = true
    const isForced = force.current
    force.current = false
    setState((s) => (s.key === key ? { ...s, loading: true } : { key, data: null, loading: true, error: null }))
    loaderRef
      .current({ force: isForced })
      .then((data) => alive && setState({ key, data, loading: false, error: null }))
      .catch((error) => alive && setState({ key, data: null, loading: false, error }))
    return () => {
      alive = false
    }
  }, [key, nonce])

  const refresh = useCallback(() => {
    force.current = true
    setNonce((n) => n + 1)
  }, [])

  const interval = state.data && pollMs ? pollMs(state.data) : 0
  useEffect(() => {
    if (!interval) return
    const id = setInterval(refresh, interval)
    return () => clearInterval(id)
  }, [interval, refresh])

  const fresh = state.key === key
  return { data: fresh ? state.data : null, loading: !fresh || state.loading, error: fresh ? state.error : null, refresh }
}
