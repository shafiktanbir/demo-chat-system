import { useState } from 'react';
import './ConversationList.css';

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString();
}

function preview(text, max = 40) {
  if (!text) return '';
  return text.length <= max ? text : text.slice(0, max) + '...';
}

export function ConversationList({
  conversations,
  users,
  currentUserId,
  activeId,
  onSelect,
  onNewConversation,
}) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);

  const otherUsers = users?.filter((u) => u.id !== currentUserId) ?? [];
  const existingOtherIds = new Set(conversations.map((c) => c.otherUser?.id).filter(Boolean));

  const filtered = conversations.filter((c) => {
    const name = c.otherUser?.displayName ?? '';
    if (search && !name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="conversation-list-panel">
      <div className="conversation-list-header">
        <h2 className="conversation-list-title">Message</h2>
        <input
          type="search"
          placeholder="Search conversations"
          className="conversation-list-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="conversation-list-filters">
        <button
          type="button"
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={filter === 'unread' ? 'active' : ''}
          onClick={() => setFilter('unread')}
        >
          Unread
        </button>
        <button type="button" className="conversation-list-mark-read">
          Mark All as Read
        </button>
        {onNewConversation && (
          <button
            type="button"
            className="conversation-list-new-chat"
            onClick={() => setShowNewChat((v) => !v)}
          >
            New chat
          </button>
        )}
      </div>
      {showNewChat && onNewConversation && (
        <div className="conversation-list-new-chat-dropdown">
          {otherUsers.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                onNewConversation(u.id);
                setShowNewChat(false);
              }}
            >
              {u.displayName} ({u.email})
            </button>
          ))}
        </div>
      )}
      <ul className="conversation-list">
        {filtered.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className={`conversation-list-item ${c.id === activeId ? 'active' : ''}`}
              onClick={() => onSelect(c.id)}
            >
              <div className="conversation-list-avatar">
                {(c.otherUser?.displayName?.[0] ?? '?').toUpperCase()}
              </div>
              <div className="conversation-list-body">
                <div className="conversation-list-row">
                  <span className="conversation-list-name">
                    {c.otherUser?.displayName ?? 'Unknown'}
                  </span>
                  <span className="conversation-list-time">
                    {c.lastMessage ? formatTime(c.lastMessage.createdAt) : ''}
                  </span>
                </div>
                <div className="conversation-list-preview">
                  {c.lastMessage
                    ? preview(c.lastMessage.content)
                    : 'No messages yet'}
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
