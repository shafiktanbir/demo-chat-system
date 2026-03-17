import { useState, useRef, useEffect } from 'react';
import { uploadImage } from './api';
import './MessageInput.css';

const EMOJIS = ['😀', '😊', '👍', '❤️', '😂', '🎉', '🔥', '✨', '👋', '🙏', '💯', '😎'];

export function MessageInput({ currentUserId, onSend }) {
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const inputRef = useRef(null);
  const emojiRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) setEmojiOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend({ content: trimmed, type: 'text' });
    setText('');
  };

  const sendPayload = (payload) => {
    if (payload.attachmentFile) {
      uploadImage(currentUserId, payload.attachmentFile)
        .then((res) => {
          onSend({
            type: 'image',
            content: '',
            attachmentPath: res.path,
            attachmentKind: 'image',
          });
        })
        .catch((err) => console.error('Upload failed:', err));
      return;
    }
    onSend(payload);
  };

  const handleBold = () => {
    const input = inputRef.current;
    if (!input) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const before = text.slice(0, start);
    const selected = text.slice(start, end);
    const after = text.slice(end);
    setText(`${before}**${selected}**${after}`);
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + 2, end + 2);
    }, 0);
  };

  const handleEmoji = (emoji) => {
    setText((prev) => prev + emoji);
    inputRef.current?.focus();
    setEmojiOpen(false);
  };

  const handleGif = () => {
    const url = prompt('Enter GIF URL (e.g. from Giphy):');
    if (url?.trim()) {
      sendPayload({ content: '', type: 'gif', attachmentUrl: url.trim(), attachmentKind: 'gif' });
    }
  };

  const handleImageUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        sendPayload({ type: 'image', attachmentFile: file });
      }
    };
    input.click();
  };

  return (
    <form className="message-input" onSubmit={handleSubmit}>
      <input
        ref={inputRef}
        type="text"
        className="message-input-field"
        placeholder="Type a message..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="message-input-actions">
        <button type="button" className="message-input-btn" onClick={handleBold} title="Bold">
          B
        </button>
        <button type="button" className="message-input-btn" title="Share (placeholder)">
          Share
        </button>
        <div className="message-input-emoji-wrap" ref={emojiRef}>
          <button
            type="button"
            className="message-input-btn"
            title="Emoji"
            onClick={() => setEmojiOpen((v) => !v)}
          >
            😀
          </button>
          {emojiOpen && (
            <div className="message-input-emoji-picker">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="message-input-emoji-item"
                  onClick={() => handleEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" className="message-input-btn" onClick={handleGif} title="GIF">
          GIF
        </button>
        <button
          type="button"
          className="message-input-btn"
          onClick={handleImageUpload}
          title="Upload image"
        >
          📷
        </button>
      </div>
      <button type="submit" className="message-input-send" title="Send">
        Send
      </button>
    </form>
  );
}
