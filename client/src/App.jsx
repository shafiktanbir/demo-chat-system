import { useState, useEffect } from 'react';
import { getUsers, getConversations, createConversation } from './api';
import { useSocket } from './useSocket';
import { Layout } from './Layout';
import { ConversationList } from './ConversationList';
import { ChatPane } from './ChatPane';

export default function App() {
  const [users, setUsers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      const s = localStorage.getItem('chatsystem-userId');
      return s || '';
    } catch {
      return '';
    }
  });
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { socket, connected, emit } = useSocket(currentUserId);

  useEffect(() => {
    getUsers()
      .then((list) => {
        setUsers(list);
        if (!currentUserId && list.length) {
          const id = list[0].id;
          setCurrentUserId(id);
          try {
            localStorage.setItem('chatsystem-userId', id);
          } catch {}
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const refreshConversations = () => {
    if (!currentUserId) return;
    getConversations(currentUserId)
      .then(setConversations)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    refreshConversations();
  }, [currentUserId]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (message) => {
      setConversations((prev) => {
        const convId = message.conversationId;
        const existing = prev.find((c) => c.id === convId);
        if (!existing) return prev;
        return prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                lastMessage: {
                  id: message.id,
                  content: message.content,
                  type: message.type,
                  createdAt: message.createdAt,
                  sender: message.sender,
                },
                updatedAt: message.createdAt,
              }
            : c
        );
      });
      setMessagesByConv((m) => {
        const convId = message.conversationId;
        const list = m[convId] ?? [];
        if (list.some((x) => x.id === message.id)) return m;
        return { ...m, [convId]: [...list, message] };
      });
    };
    socket.on('message:new', onNew);
    return () => socket.off('message:new', onNew);
  }, [socket, activeConversationId]);

  const [messagesByConv, setMessagesByConv] = useState({});

  const activeConversation = activeConversationId
    ? conversations.find((c) => c.id === activeConversationId)
    : null;
  const currentUser = users.find((u) => u.id === currentUserId);

  if (loading) {
    return (
      <div className="app-loading">
        <p>Loading...</p>
      </div>
    );
  }

  if (error && !users.length) {
    return (
      <div className="app-error">
        <p>Error: {error}</p>
        <p>Ensure the server is running and Postgres is up (docker compose up -d).</p>
      </div>
    );
  }

  return (
    <Layout
      currentUser={currentUser}
      users={users}
      currentUserId={currentUserId}
      setCurrentUserId={(id) => {
        setCurrentUserId(id);
        try {
          localStorage.setItem('chatsystem-userId', id);
        } catch {}
      }}
      connected={connected}
    >
      <ConversationList
        conversations={conversations}
        users={users}
        currentUserId={currentUserId}
        activeId={activeConversationId}
        onSelect={(id) => setActiveConversationId(id)}
        onNewConversation={async (otherUserId) => {
          const conv = await createConversation(currentUserId, otherUserId);
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === conv.id);
            if (exists) return prev;
            const other = conv.participants.find((p) => p.userId !== currentUserId)?.user;
            return [
              {
                id: conv.id,
                otherUser: other,
                lastMessage: null,
                updatedAt: conv.createdAt,
              },
              ...prev,
            ];
          });
          setActiveConversationId(conv.id);
        }}
      />
      <ChatPane
        conversation={activeConversation}
        currentUserId={currentUserId}
        messages={messagesByConv[activeConversationId] ?? []}
        setMessages={(fn) =>
          setMessagesByConv((m) => ({
            ...m,
            [activeConversationId]: fn(m[activeConversationId] ?? []),
          }))
        }
        loadMessages={async (before) => {
          const list = await getMessages(currentUserId, activeConversationId, {
            limit: 8,
            before,
          });
          return list;
        }}
        emit={emit}
      />
    </Layout>
  );
}
