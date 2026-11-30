import React, { useState } from 'react';
import api from '../services/api';

const SAMPLES = [
  'Ravi ku 50 rupees paal packet add pannu',
  'Mani 100 rupees kuduthutaan',
  'Ravi balance evvalavu?',
  'Who owes me money?',
  'Remind Ravi tomorrow',
  'Sugar stock illa, 10 kg order pannu',
  'What should I order?'
];

export default function CommandBox({ onResult, onError, disabled }) {
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const send = async (command) => {
    if (!command.trim() || isSending || disabled) return;
    setIsSending(true);
    if (onError) onError(null);
    try {
      const response = await api.processText(command.trim());
      onResult(response.data);
      setText('');
    } catch (err) {
      onError(err.message || 'Could not process the command.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="card command-box">
      <label className="form-label" htmlFor="command-input">Or type a command</label>
      <form
        className="command-row"
        onSubmit={(event) => {
          event.preventDefault();
          send(text);
        }}
      >
        <input
          id="command-input"
          className="form-input"
          value={text}
          maxLength={300}
          onChange={(event) => setText(event.target.value)}
          placeholder="e.g. Ravi balance evvalavu?"
        />
        <button type="submit" className="btn btn-primary command-send" disabled={disabled || isSending || !text.trim()}>
          {isSending ? '...' : 'Send'}
        </button>
      </form>
      <div className="command-samples">
        {SAMPLES.map((sample) => (
          <button key={sample} type="button" className="command-sample" disabled={disabled || isSending} onClick={() => send(sample)}>
            {sample}
          </button>
        ))}
      </div>
    </div>
  );
}
