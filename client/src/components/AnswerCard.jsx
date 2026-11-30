import React from 'react';
import ShareMessage from './ShareMessage';

export default function AnswerCard({ data, onDismiss }) {
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speak = () => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(data.reply.replace(/₹/g, 'rupees '));
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="card answer-card" role="status">
      {data.transcript && <div className="answer-heard">&ldquo;{data.transcript}&rdquo;</div>}
      <div className="answer-reply">{data.reply}</div>
      {data.shareMessage && <ShareMessage message={data.shareMessage} />}
      <div className="share-actions">
        {canSpeak && (
          <button type="button" className="btn btn-secondary" onClick={speak}>Read aloud</button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onDismiss}>Dismiss</button>
      </div>
    </div>
  );
}
