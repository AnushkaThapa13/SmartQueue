import { useEffect } from 'react';
import { USE_MOCK } from '../utils/constants';
import { getClient } from './stompClient';
// Calls onEvent whenever the backend publishes to the topic. In mock mode it polls every 4s instead.
export default function useQueueSocket(topic, onEvent) {
  useEffect(() => {
    if (!topic) return;
    if (USE_MOCK) { const t = setInterval(onEvent, 4000); return () => clearInterval(t); }
    const c = getClient(); let sub;
    const subscribe = () => { sub = c.subscribe(topic, onEvent); };
    if (c.connected) subscribe(); else c.onConnect = subscribe;
    return () => sub && sub.unsubscribe();
  }, [topic]); // eslint-disable-line
}
