import './MessageBubble.css';

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function renderContent(content) {
  if (!content) return null;
  return content.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

export function MessageBubble({ message, isOwn }) {
  const { content, type, sender, createdAt, attachments } = message;
  const time = formatTime(createdAt);

  if (type === 'image' && attachments?.[0]) {
    const att = attachments[0];
    const src = att.filePath ? att.filePath : att.url;
    return (
      <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
        {!isOwn && (
          <span className="message-bubble-sender">{sender?.displayName}</span>
        )}
        <div className="message-bubble-content">
          <img src={src} alt="Attachment" className="message-bubble-image" />
          <span className="message-bubble-time">{time}</span>
        </div>
      </div>
    );
  }

  if (type === 'gif' && attachments?.[0]?.url) {
    return (
      <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
        {!isOwn && (
          <span className="message-bubble-sender">{sender?.displayName}</span>
        )}
        <div className="message-bubble-content">
          <img src={attachments[0].url} alt="GIF" className="message-bubble-gif" />
          <span className="message-bubble-time">{time}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`message-bubble ${isOwn ? 'own' : ''}`}>
      {!isOwn && (
        <span className="message-bubble-sender">{sender?.displayName}</span>
      )}
      <div className="message-bubble-content">
        <span
          className="message-bubble-text"
          dangerouslySetInnerHTML={{ __html: renderContent(content) }}
        />
        <span className="message-bubble-time">{time}</span>
      </div>
    </div>
  );
}
