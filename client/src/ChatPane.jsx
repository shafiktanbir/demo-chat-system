import { useEffect, useState } from 'react';
import { getMessages } from './api';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import './ChatPane.css';

const DEFAULT_MESSAGE_LIMIT = 8;

export function ChatPane({
  conversation,
  currentUserId,
  messages,
  setMessages,
  loadMessages,
  emit,
}) {
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(true);

  useEffect(() => {
    if (!conversation?.id || !currentUserId) return;
    getMessages(currentUserId, conversation.id, { limit: DEFAULT_MESSAGE_LIMIT })
      .then((list) => {
        setMessages(() => list);
        setHasOlder(list.length === DEFAULT_MESSAGE_LIMIT);
      })
      .catch(() => setMessages(() => []));
  }, [conversation?.id, currentUserId]);

  const loadOlder = async () => {
    if (!conversation?.id || !currentUserId || loadingOlder) return;
    const list = messages;
    const oldest = list[0];
    if (!oldest) return;
    setLoadingOlder(true);
    try {
      const older = await loadMessages(oldest.id);
      setMessages((prev) => [...older, ...prev]);
      setHasOlder(older.length === 8);
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleSend = (payload) => {
    if (!conversation?.id) return;
    emit('message', { conversationId: conversation.id, ...payload }, (res) => {
      if (res?.error) console.error(res.error);
    });
  };

  if (!conversation) {
    return (
      <div className="chat-pane chat-pane-empty">
        <p>Select a conversation</p>
      </div>
    );
  }

  const otherUser = conversation.otherUser;

  return (
    <div className="chat-pane">
      <header className="chat-pane-header">
        <div className="chat-pane-header-user">
          <div className="chat-pane-avatar">
            {(otherUser?.displayName?.[0] ?? '?').toUpperCase()}
          </div>
          <span className="chat-pane-status" title="Online">●</span>
          <span className="chat-pane-name">{otherUser?.displayName ?? 'Unknown'}</span>
        </div>
        <input
          type="search"
          placeholder="Search in conversation"
          className="chat-pane-search"
        />
      </header>

      <div className="chat-pane-messages">
        {hasOlder && (
          <div className="chat-pane-load-older">
            <button
              type="button"
              onClick={loadOlder}
              disabled={loadingOlder}
            >
              {loadingOlder ? 'Loading...' : 'See Older Messages'}
            </button>
          </div>
        )}
        <div className="chat-pane-messages-inner">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUserId}
            />
          ))}
        </div>
      </div>

      <MessageInput
        currentUserId={currentUserId}
        onSend={handleSend}
      />
    </div>
  );
}
