import React, { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import ShareMessage from './ShareMessage';

/** Payment reminders and the restock list. */
export default function TodoList() {
  const [reminders, setReminders] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [reminderRes, restockRes] = await Promise.all([api.getReminders(), api.getRestockList()]);
      setReminders(reminderRes.data || []);
      setItems(restockRes.data || []);
    } catch (err) {
      setError(err.message || "Couldn't load the lists.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markDone = async (action, id) => {
    try {
      await action(id);
      await load();
    } catch (err) {
      setError(err.message || "Couldn't update the list.");
    }
  };

  if (loading) return <div className="card text-center"><div className="spinner" /></div>;

  return (
    <div className="todo-list">
      {error && <div className="error-banner"><span>{error}</span></div>}

      <h2 className="list-title">Payment reminders ({reminders.length})</h2>
      {reminders.length === 0 && <div className="card todo-empty">Say &ldquo;Remind Ravi tomorrow&rdquo;.</div>}
      {reminders.map((reminder) => (
        <div key={reminder.id} className="card">
          <div className="todo-row">
            <div>
              <strong>{reminder.customerName}</strong>
              <div className="todo-meta">
                Due {new Date(reminder.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </div>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => markDone(api.completeReminder, reminder.id)}>
              Done
            </button>
          </div>
          <ShareMessage message={reminder.message} />
        </div>
      ))}

      <h2 className="list-title">Restock list ({items.length})</h2>
      {items.length === 0 && <div className="card todo-empty">Say &ldquo;Sugar stock illa&rdquo;.</div>}
      {items.map((item) => (
        <div key={item.id} className="card todo-row">
          <div>
            <strong className="todo-item-name">{item.name}</strong>
            {item.quantity && <div className="todo-meta">{item.quantity}</div>}
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => markDone(api.completeRestockItem, item.id)}>
            Restocked
          </button>
        </div>
      ))}
    </div>
  );
}
