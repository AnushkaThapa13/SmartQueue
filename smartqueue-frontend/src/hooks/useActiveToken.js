import { useCallback, useEffect, useState } from 'react';
import { getMyActiveToken, getSnapshot } from '../api/queueApi';
import useQueueSocket from '../websocket/useQueueSocket';
import { topicFor } from '../utils/constants';
export default function useActiveToken() {
  const [state, setState] = useState({ loading:true, error:null, token:null, snap:null });
  const load = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const token = await getMyActiveToken();
      const snap = token ? await getSnapshot(token.serviceId) : null;
      setState({ loading:false, error:null, token, snap });
    } catch (err) {
      const status = err?.response?.status;
      const message = err?.response?.data?.message || err?.message;
      setState(s => ({
        ...s,
        loading:false,
        token:null,
        snap:null,
        error: status
          ? `Could not load your token (${status}${message ? `: ${message}` : ''}).`
          : message || 'Could not load your token.',
      }));
    }
  }, []);
  useEffect(() => {
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, [load]);
  useQueueSocket('/topic/tokens', load);
  useQueueSocket(state.token && topicFor(state.token.serviceId), load);
  const { token, snap } = state;
  const ahead = token && snap ? (token.status === 'WAITING' ? snap.waiting.findIndex(w => w.id === token.id) : 0) : 0;
  return { ...state, ahead, reload: load };
}
