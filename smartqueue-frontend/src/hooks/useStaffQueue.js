import { useCallback, useEffect, useState } from 'react';
import { getSnapshot } from '../api/queueApi';
import useQueueSocket from '../websocket/useQueueSocket';
import { topicFor } from '../utils/constants';
export default function useStaffQueue(serviceId) {
  const [s, setS] = useState({ loading:true, error:null, snap:null });
  const load = useCallback(async () => {
    try { setS({ loading:false, error:null, snap: await getSnapshot(serviceId) }); }
    catch { setS(p => ({ ...p, loading:false, error:'Could not load the queue.' })); }
  }, [serviceId]);
  useEffect(() => {
    load();
    const interval = setInterval(load, 7000);
    return () => clearInterval(interval);
  }, [load]);
  useQueueSocket(topicFor(serviceId), load);
  return { ...s, reload: load };
}
