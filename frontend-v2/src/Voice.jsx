import { useRef, useState } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import { api, rupees } from './api.js';

const LABEL = { idle: 'Tap and tell me…', listening: "I'm listening… tap to stop", processing: 'Understanding your entry…', result: "Here's what I heard.", error: 'Something went wrong' };

export default function Voice({ onDone, toast }) {
  const [st, setSt] = useState('idle'); const [res, setRes] = useState(null); const [err, setErr] = useState('');
  const rec = useRef(null); const chunks = useRef([]); const key = useRef(null);
  const reset = () => { setSt('idle'); setRes(null); setErr(''); };

  async function start() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { setErr('This browser cannot record audio. Try Chrome or Safari.'); setSt('error'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new MediaRecorder(s); chunks.current = []; key.current = crypto.randomUUID();
      m.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      m.onstop = () => { s.getTracks().forEach((t) => t.stop()); send(new Blob(chunks.current, { type: m.mimeType || 'audio/webm' })); };
      m.start(); rec.current = m; setSt('listening');
    } catch { setErr('Microphone access was blocked. Allow it in your browser settings.'); setSt('error'); }
  }
  async function send(blob) {
    setSt('processing');
    try { const j = await api.voice(blob, key.current); setRes(j.data); setSt('result'); }
    catch (e) { setErr(e.code === 'AI_RATE_LIMITED' ? 'Too many requests. Wait a moment, then tap again.' : e.message); setSt('error'); }
  }
  const tap = () => (st === 'listening' ? rec.current.stop() : st === 'idle' || st === 'error' ? start() : null);

  const [busy, setBusy] = useState(false);
  async function run(fn, msg) {
    if (busy) return;
    setBusy(true);
    try { await fn(); toast(msg); reset(); onDone(); } catch (e) { toast(e.message); } finally { setBusy(false); }
  }
  const d = res || {}; const tx = d.transaction || {}; const c = d.customer || {};
  const sign = tx.type === 'PAYMENT' ? -1 : 1;
  const currentBalancePaise = c.balancePaise ?? c.balance ?? 0;
  const after = currentBalancePaise + sign * (tx.amount || 0);
  const addNew = () => run(async () => {
    const nc = await api.createCustomer(c.name); const cu = nc.data;
    const e = d.extraction || {};
    await api.prepare({ customerId: cu.id, amount: e.amount, type: e.transactionType || e.type || 'CREDIT', item: e.item, quantity: e.quantity });
  }, `${c.name} added. Entry is waiting for your confirmation in the ledger.`);

  return (
    <>
      <div className="orb-wrap">
        <button className={`orb ${st}`} onClick={tap} aria-label="Record an entry by voice" disabled={st === 'processing' || st === 'result'}>
          {st === 'listening' ? <Square size={34} /> : st === 'processing' ? <Loader2 className="spin" size={36} /> : <Mic size={38} />}
        </button>
        <p className="orb-label" role="status">{LABEL[st]}</p>
        {st === 'error' && <p className="err">{err}</p>}
      </div>
      {st === 'result' && (
        <div className="sheet-bg" onClick={reset}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Confirm entry">
            <h2>Here's what I heard.</h2>
            <p className="said" lang="und">“{d.transcript}”</p>
            {d.status === 'PENDING' && (<>
              <dl className="facts">
                <dt>Customer</dt><dd>{c.name}</dd>
                <dt>Entry</dt><dd className={tx.type === 'PAYMENT' ? 'pos' : 'neg'}>{tx.type === 'PAYMENT' ? 'Payment received' : 'Credit given'}</dd>
                <dt>Amount</dt><dd className="num big">{rupees(tx.amount)}</dd>
                <dt>Status</dt><dd>Pending</dd>
                <dt>Balance after you confirm</dt><dd className="num">{rupees(after)}{after < 0 ? ' advance' : ''}</dd>
              </dl>
              <p className="hint">Nothing is saved until you confirm.</p>
              <div className="row"><button className="btn" disabled={busy} onClick={() => run(() => api.confirm(d.transactionId || tx.id), 'Entry saved')}>{busy ? 'Saving…' : 'Confirm entry'}</button>
                <button className="btn ghost" disabled={busy} onClick={() => run(() => api.cancel(d.transactionId || tx.id), 'Entry cancelled')}>Cancel</button></div>
            </>)}
            {d.status === 'CLARIFY' && (<><p className="err">{d.clarificationReason || 'I could not tell who or how much.'}</p><p className="hint">Say it again with the customer's name and the amount.</p><button className="btn" onClick={reset}>Try again</button></>)}
            {d.status === 'NEW_CUSTOMER_DETECTED' && (<><p>I don't have a customer named <b>{c.name}</b> yet.</p><div className="row"><button className="btn" onClick={addNew}>Add {c.name}</button><button className="btn ghost" onClick={reset}>Not now</button></div></>)}
          </div>
        </div>
      )}
    </>
  );
}
