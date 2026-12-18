import { useCallback, useRef, useState } from 'react';
import ConfirmModal from '../components/common/ConfirmModal';
// Usage: const { confirm, dialog } = useConfirm();  ...  if (!(await confirm({ title: '...' }))) return;  ...  render {dialog}
export default function useConfirm() {
  const [opts, setOpts] = useState(null);
  const resolver = useRef(null);
  const confirm = useCallback((o) => new Promise(res => { resolver.current = res; setOpts(o); }), []);
  const close = (value) => { resolver.current?.(value); resolver.current = null; setOpts(null); };
  const dialog = <ConfirmModal open={!!opts} {...(opts || {})} onConfirm={() => close(true)} onCancel={() => close(false)} />;
  return { confirm, dialog };
}
