import { useMemo, useState } from 'react';
import { Check, Plus, RefreshCw, X } from 'lucide-react';
import { api, rupees } from './api.js';

const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function Ledger({ d }) {
  const [f, setF] = useState('ALL');
  const [q, setQ] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [type, setType] = useState('CREDIT');
  const [amount, setAmount] = useState('');
  const [item, setItem] = useState('');
  const [quantity, setQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [pendingTx, setPendingTx] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const rows = useMemo(
    () => [...d.ledger].reverse().filter((t) => (f === 'ALL' || t.type === f) && (t.customer?.name || '').toLowerCase().includes(q.toLowerCase())),
    [d.ledger, f, q]
  );

  const handlePrepare = async (e) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!customerId) {
      setFormErr('Please select a customer.');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      setFormErr('Amount must be greater than 0.');
      return;
    }

    setSubmitting(true);
    setFormErr('');
    try {
      const res = await api.prepare({
        customerId,
        type,
        amount: numAmount, // Backend expects rupees
        ...(item.trim() ? { item: item.trim() } : {}),
        ...(quantity.trim() ? { quantity: quantity.trim() } : {})
      });
      setPendingTx({
        ...res.data,
        customerName: d.customers.find((c) => c.id === customerId)?.name || 'Customer'
      });
      setShowForm(false);
      setAmount('');
      setItem('');
      setQuantity('');
      d.toast('Pending entry prepared. Please confirm.');
    } catch (err) {
      setFormErr(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    if (!pendingTx) return;
    setActionLoading(true);
    try {
      await api.confirm(pendingTx.id);
      setPendingTx(null);
      d.toast('Transaction confirmed');
      await d.load();
    } catch (err) {
      d.toast(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!pendingTx) return;
    setActionLoading(true);
    try {
      const res = await api.cancel(pendingTx.id);
      setPendingTx(null);
      d.toast(res.message || 'Pending entry cancelled');
      await d.load();
    } catch (err) {
      d.toast(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Khata</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => { setType('CREDIT'); setShowForm(true); }}><Plus size={16} /> Add credit manually</button>
          <button className="btn ghost" onClick={() => { setType('PAYMENT'); setShowForm(true); }}><Plus size={16} /> Record payment manually</button>
        </div>
      </div>

      {pendingTx && (
        <section className="card" style={{ marginBottom: 14, borderColor: 'var(--accent)' }}>
          <p className="muted" style={{ margin: '0 0 4px' }}>PENDING CONFIRMATION (Balance not updated yet)</p>
          <p style={{ margin: '0 0 6px' }}>
            <b>{pendingTx.customerName}</b> — {pendingTx.type === 'PAYMENT' ? 'Jama (Payment)' : 'Udhaar (Credit)'}:{' '}
            <b className="num">{rupees(pendingTx.amount)}</b>
          </p>
          {pendingTx.item && <p className="muted" style={{ margin: '0 0 10px' }}>Item: {pendingTx.item}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={handleConfirm} disabled={actionLoading}><Check size={16} /> {actionLoading ? 'Confirming…' : 'Confirm'}</button>
            <button className="btn ghost" onClick={handleCancel} disabled={actionLoading}><X size={16} /> Cancel</button>
          </div>
        </section>
      )}

      {showForm && (
        <form onSubmit={handlePrepare} className="card" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
          <h3 style={{ margin: 0 }}>{type === 'CREDIT' ? 'Add credit manually' : 'Record payment manually'}</h3>
          {customerId ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg)', borderRadius: 8, border: '1px solid var(--bd)' }}>
              <span>Selected: <b>{d.customers.find((c) => c.id === customerId)?.name}</b></span>
              <button type="button" className="btn ghost" style={{ minHeight: 36, padding: '0 10px' }} onClick={() => { setCustomerId(''); setCustomerQuery(''); }}>Change</button>
            </div>
          ) : (
            <div>
              <input className="field" placeholder="Search customer by name *" value={customerQuery} onChange={(e) => setCustomerQuery(e.target.value)} disabled={submitting} />
              <div style={{ maxHeight: 180, overflowY: 'auto', marginTop: 6, border: '1px solid var(--bd)', borderRadius: 8, background: 'var(--bg)' }}>
                {(() => {
                  const matches = d.customers.filter((c) => `${c.name} ${c.nickname || ''}`.toLowerCase().includes(customerQuery.toLowerCase())).slice(0, 6);
                  if (matches.length === 0) return <p className="muted" style={{ margin: 0, padding: '10px 12px' }}>No customers match "{customerQuery}".</p>;
                  return matches.map((c) => (
                    <button key={c.id} type="button" onClick={() => setCustomerId(c.id)} style={{ width: '100%', textAlign: 'left', padding: '10px 12px', border: 0, borderBottom: '1px solid var(--bd)', background: 'transparent', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                      <span><b>{c.name}</b>{c.nickname ? ` (${c.nickname})` : ''}</span>
                      <span className={`num ${c.balance > 0 ? 'neg' : 'pos'}`}>{c.balance ? rupees(c.balance) : 'Settled'}</span>
                    </button>
                  ));
                })()}
              </div>
            </div>
          )}
          <input className="field" type="number" step="0.01" min="0.01" placeholder="Amount in ₹ *" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={submitting} />
          <input className="field" placeholder={type === 'CREDIT' ? 'Item / description (optional)' : 'Note (optional)'} value={item} onChange={(e) => setItem(e.target.value)} disabled={submitting} />
          {type === 'CREDIT' && <input className="field" placeholder="Quantity (optional)" value={quantity} onChange={(e) => setQuantity(e.target.value)} disabled={submitting} />}
          {formErr && <p className="neg" style={{ margin: 0 }}>{formErr}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" type="submit" disabled={submitting}>{submitting ? 'Preparing…' : 'Prepare entry'}</button>
            <button className="btn ghost" type="button" onClick={() => setShowForm(false)} disabled={submitting}>Cancel</button>
          </div>
        </form>
      )}

      <div className="tabs" role="tablist">
        {[['ALL', 'All'], ['CREDIT', 'Udhaar'], ['PAYMENT', 'Jama']].map(([k, n]) => (
          <button key={k} role="tab" aria-selected={f === k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{n}</button>
        ))}
      </div>
      <input className="search" placeholder="Search by customer" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ledger" />

      {d.error ? (
        <div className="empty"><p>{d.error}</p><button className="btn ghost" onClick={d.load}><RefreshCw size={16} /> Try again</button></div>
      ) : rows.length ? (
        <ul className="list">
          {rows.map((t) => (
            <li className="entry" key={t.id}>
              <div>
                <b lang="und">{t.customer?.name || 'Customer'}</b>
                <span>{when(t.createdAt)}{t.item ? ` · ${t.item}` : ''}</span>
              </div>
              <span className={`num ${t.type === 'PAYMENT' ? 'pos' : 'neg'}`}>
                {t.type === 'PAYMENT' ? 'Jama +' : 'Udhaar '}{rupees(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : !d.loading && (
        <p className="muted">No confirmed entries match.</p>
      )}
    </>
  );
}
