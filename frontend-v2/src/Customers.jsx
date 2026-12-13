import { useEffect, useState } from 'react';
import { ArrowLeft, Plus, RefreshCw, UserCheck } from 'lucide-react';
import { api, rupees } from './api.js';

const when = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function CustomerDetail({ customerId, onBack, onUpdated, toast }) {
  const [state, setState] = useState({ loading: true, error: '', customer: null, transactions: [], contact: null });
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState('NOT_PROVIDED');
  const [lang, setLang] = useState('');
  const [saving, setSaving] = useState(false);
  const [contactErr, setContactErr] = useState('');

  const loadDetail = async () => {
    setState((p) => ({ ...p, loading: true, error: '' }));
    try {
      const [ledgerRes, contactRes] = await Promise.all([
        api.customerLedger(customerId),
        api.customerContact(customerId)
      ]);
      const c = contactRes.data;
      setPhone(c?.phoneNumber || '');
      setConsent(c?.whatsappConsentStatus || 'NOT_PROVIDED');
      setLang(c?.preferredLanguage || '');
      setState({
        loading: false,
        error: '',
        customer: ledgerRes.data?.customer || null,
        transactions: ledgerRes.data?.transactions || [],
        contact: c
      });
    } catch (e) {
      setState((p) => ({ ...p, loading: false, error: e.message }));
    }
  };

  useEffect(() => { loadDetail(); }, [customerId]);

  const saveContact = async (e) => {
    e.preventDefault();
    setSaving(true);
    setContactErr('');
    try {
      await api.updateCustomerContact(customerId, {
        phoneNumber: phone.trim() ? phone.trim() : null,
        whatsappConsentStatus: consent,
        preferredLanguage: lang || null
      });
      toast('Contact updated');
      await loadDetail();
      onUpdated();
    } catch (err) {
      setContactErr(err.message);
    } finally {
      setSaving(false);
    }
  };

  const [showContactForm, setShowContactForm] = useState(false);

  if (state.loading) return <p className="muted">Loading customer details…</p>;
  if (state.error) return <div className="empty"><p>{state.error}</p><button className="btn ghost" onClick={loadDetail}><RefreshCw size={16} /> Try again</button></div>;
  const { customer, transactions } = state;
  if (!customer) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <button className="btn ghost" onClick={onBack}><ArrowLeft size={16} /> All customers</button>
      </div>
      <section className="card">
        <h2 style={{ margin: '0 0 4px' }}>{customer.name}</h2>
        {customer.nickname && <p className="muted" style={{ margin: '0 0 8px' }}>{customer.nickname}</p>}
        <p className={`num ${customer.balancePaise > 0 ? 'neg' : 'pos'}`} style={{ fontSize: '1.5rem', margin: '8px 0 0' }}>
          {customer.balancePaise > 0 ? 'Owes ' : customer.balancePaise < 0 ? 'Advance ' : 'Settled '}
          {customer.balancePaise ? rupees(customer.balancePaise) : ''}
        </p>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}><UserCheck size={18} /> Contact & WhatsApp</h3>
          {!showContactForm && (
            <button className="btn ghost" type="button" onClick={() => setShowContactForm(true)}>
              {state.contact?.phoneNumber ? 'Edit contact' : 'Add mobile / WhatsApp number'}
            </button>
          )}
        </div>
        {!showContactForm ? (
          <div>
            <p style={{ margin: '0 0 4px' }}>{state.contact?.phoneNumber ? `Mobile: ${state.contact.phoneNumber}` : 'No mobile number added'}</p>
            <p className="muted" style={{ margin: 0 }}>WhatsApp consent: {state.contact?.whatsappConsentStatus || 'NOT_PROVIDED'}</p>
          </div>
        ) : (
          <form onSubmit={async (e) => { await saveContact(e); setShowContactForm(false); }} style={{ display: 'grid', gap: 10 }}>
            <input className="field" placeholder="10-digit Indian mobile (e.g. 9876543210)" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={saving} />
            <select className="field" value={consent} onChange={(e) => setConsent(e.target.value)} disabled={saving}>
              <option value="NOT_PROVIDED">Consent: Not provided</option>
              <option value="NOT_OPTED_IN">Consent: Not opted in</option>
              <option value="OPTED_IN">Consent: Customer agreed (Opted in)</option>
              <option value="OPTED_OUT">Consent: Opted out</option>
            </select>
            <select className="field" value={lang} onChange={(e) => setLang(e.target.value)} disabled={saving}>
              <option value="">Preferred language (auto)</option>
              <option value="en">English</option>
              <option value="ta">Tamil</option>
              <option value="tanglish">Tanglish</option>
              <option value="hi">Hindi</option>
            </select>
            {contactErr && <p className="neg" style={{ margin: 0 }}>{contactErr}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save contact'}</button>
              <button className="btn ghost" type="button" onClick={() => setShowContactForm(false)} disabled={saving}>Cancel</button>
            </div>
          </form>
        )}
      </section>

      <h2>Confirmed History</h2>
      {transactions.length ? (
        <ul className="list">
          {transactions.map((t) => (
            <li className="entry" key={t.id}>
              <div>
                <b>{t.item || (t.type === 'PAYMENT' ? 'Payment received' : 'Credit entry')}</b>
                <span>{when(t.createdAt)}{t.quantity ? ` · Qty: ${t.quantity}` : ''}</span>
              </div>
              <span className={`num ${t.type === 'PAYMENT' ? 'pos' : 'neg'}`}>
                {t.type === 'PAYMENT' ? 'Jama +' : 'Udhaar '}{rupees(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="muted">No confirmed transactions yet.</p>}
    </div>
  );
}

export default function Customers({ d }) {
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState('');

  if (selectedId) {
    return <CustomerDetail customerId={selectedId} onBack={() => setSelectedId(null)} onUpdated={d.load} toast={d.toast} />;
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setCreateErr('Customer name is required.');
      return;
    }
    setCreating(true);
    setCreateErr('');
    try {
      await api.createCustomer(name.trim(), nickname.trim() || undefined);
      setName('');
      setNickname('');
      setShowAdd(false);
      d.toast('Customer added');
      await d.load();
    } catch (err) {
      setCreateErr(err.message);
    } finally {
      setCreating(false);
    }
  };

  const list = d.customers.filter((c) => `${c.name} ${c.nickname || ''} ${c.phoneNumber || ''} ${c.normalizedPhoneNumber || ''}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Customers</h1>
        <button className="btn" onClick={() => setShowAdd((v) => !v)}><Plus size={16} /> Add</button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="card" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
          <input className="search" placeholder="Customer name *" value={name} onChange={(e) => setName(e.target.value)} disabled={creating} />
          <input className="search" placeholder="Nickname (optional)" value={nickname} onChange={(e) => setNickname(e.target.value)} disabled={creating} />
          {createErr && <p className="neg" style={{ margin: 0 }}>{createErr}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" type="submit" disabled={creating}>{creating ? 'Adding…' : 'Save customer'}</button>
            <button className="btn ghost" type="button" onClick={() => setShowAdd(false)} disabled={creating}>Cancel</button>
          </div>
        </form>
      )}

      <input className="search" placeholder="Search by name or mobile number" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
      {d.error ? (
        <div className="empty"><p>{d.error}</p><button className="btn ghost" onClick={d.load}><RefreshCw size={16} /> Try again</button></div>
      ) : list.length ? (
        <ul className="list">
          {list.map((c) => (
            <li className="entry" key={c.id} onClick={() => setSelectedId(c.id)} style={{ cursor: 'pointer' }}>
              <div>
                <b lang="und">{c.name}</b>
                {c.nickname && <span lang="und">{c.nickname}</span>}
              </div>
              <span className={`num ${c.balance > 0 ? 'neg' : 'pos'}`}>
                {c.balance > 0 ? 'Owes ' : c.balance < 0 ? 'Advance ' : 'Settled '}
                {c.balance ? rupees(c.balance) : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : !d.loading && (
        <p className="muted">{q ? 'No customer matches that name.' : 'No customers yet. Add one or record a credit by voice.'}</p>
      )}
    </>
  );
}
