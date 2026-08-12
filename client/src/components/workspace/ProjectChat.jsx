import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../../services/api';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { Avatar } from '../ui/Avatar';
import { Send, MessageSquare } from 'lucide-react';

export const ProjectChat = ({ projectId, user }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const fetchMessages = async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    const res = await apiFetch(`/projects/${projectId}/messages`);
    if (!silent) setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setMessages(res.data.messages || []);
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(() => fetchMessages(true), 5000);
    return () => clearInterval(interval);
  }, [projectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError('');
    const res = await apiFetch(`/projects/${projectId}/messages`, {
      method: 'POST',
      body: { content: content.trim() },
    });
    setSending(false);
    if (!res.ok) { setError(res.error); return; }
    setContent('');
    setMessages((prev) => [...prev, res.data.data]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  return (
    <div className="border border-slate-200 rounded-lg flex flex-col" style={{ height: '520px' }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
        <MessageSquare className="w-4 h-4 text-slate-400" />
        <span className="text-sm font-semibold text-slate-900">Project Messages</span>
        <span className="ml-auto text-xs text-slate-400">Updates every 5s</span>
      </div>

      {error && <div className="px-4 py-2"><Alert type="error" message={error} /></div>}

      {/* Message thread */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {loading ? (
          <LoadingSpinner className="py-8" />
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 py-8">
            <div className="w-10 h-10 border border-slate-200 rounded-lg flex items-center justify-center text-slate-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">No messages yet</p>
            <p className="text-xs text-slate-400 max-w-xs">
              Use this space to discuss project details, ask questions, and share updates.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                <Avatar name={isMe ? user?.name : msg.sender?.name} size="xs" className="mt-1 shrink-0" />
                <div className={`max-w-xs lg:max-w-md space-y-1 ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div className="flex items-center gap-1.5">
                    {!isMe && <span className="text-xs font-medium text-slate-700">{msg.sender?.name}</span>}
                    <span className="text-[10px] text-slate-400">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className={`px-3 py-2 rounded-xl text-sm leading-relaxed ${
                    isMe
                      ? 'bg-indigo-600 text-white rounded-tr-sm'
                      : 'bg-slate-100 text-slate-900 border border-slate-200 rounded-tl-sm'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="px-4 py-3 border-t border-slate-200 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          placeholder="Write a message... (Enter to send)"
          className="flex-1 text-sm px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={sending || !content.trim()}
          className="shrink-0"
        >
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
};
