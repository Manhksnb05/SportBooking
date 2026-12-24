import { useState, useEffect, useRef } from 'react';
import { X, Send } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import useAuthStore from '../store/useAuthStore';
import { jwtDecode } from 'jwt-decode';

export default function IncidentChatModal({ incidentId, onClose }) {
  const { user, token } = useAuthStore();
  
  // Extract User ID from token safely
  let currentUserId = user?.id;
  if (!currentUserId && token) {
    try {
      const decoded = jwtDecode(token);
      currentUserId = decoded.nameid || decoded.sub || decoded['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
    } catch(e) {}
  }

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  // Poll for messages or just fetch once (SignalR normally handles real-time)
  const fetchMessages = async () => {
    try {
      const data = await axiosClient.get(`/Incidents/${incidentId}/messages`);
      setMessages(Array.isArray(data) ? data : (data?.$values || []));
    } catch (error) {
      console.error("Lỗi lấy lịch sử chat", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (incidentId) {
      fetchMessages();
      // Optional: Set up an interval to poll if SignalR isn't hooked up inside this modal yet
      const interval = setInterval(fetchMessages, 5000);
      return () => clearInterval(interval);
    }
  }, [incidentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setSending(true);
    try {
      await axiosClient.post(`/Incidents/${incidentId}/messages`, {
        message: inputText
      });
      setInputText('');
      fetchMessages(); // refresh instantly
    } catch (error) {
      console.error("Lỗi gửi tin nhắn", error);
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0, 0, 0, 0.6)',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 1050, padding: '1rem'
    }}>
      <div className="card animate-fade-in" style={{ 
        width: '100%', maxWidth: '500px', height: '600px', 
        display: 'flex', flexDirection: 'column', padding: 0,
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{ 
          padding: '1rem 1.5rem', borderBottom: '1px solid var(--color-border)', 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'var(--color-surface)'
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--color-text)' }}>Chat Hỗ Trợ</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Mã sự cố: #{incidentId}</span>
          </div>
          <button 
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Body (Messages) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', marginTop: '2rem' }}>Đang tải tin nhắn...</div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', marginTop: '2rem' }}>Chưa có tin nhắn nào. Hãy gửi tin nhắn đầu tiên!</div>
          ) : (
            messages.map(msg => {
              const isMine = msg.senderId && currentUserId && String(msg.senderId).toLowerCase() === String(currentUserId).toLowerCase();
              
              // Phân biệt vai trò
              let senderLabel = isMine ? 'Tôi' : 'Khách hàng';
              if (!isMine && user?.role !== 'Admin') senderLabel = 'Admin Hỗ trợ';
              if (!isMine && user?.role === 'Admin') senderLabel = 'Khách hàng';
              // Fallback nếu msg có chứa thông tin user (sender)
              if (!isMine && msg.sender?.fullName) {
                senderLabel = msg.sender.fullName;
              }

              return (
                <div key={msg.id} style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: isMine ? 'flex-end' : 'flex-start',
                  marginBottom: '0.5rem'
                }}>
                  <span style={{ 
                    fontSize: '0.75rem', 
                    color: 'var(--color-text-muted)', 
                    marginBottom: '0.25rem',
                    fontWeight: isMine ? 'normal' : 'bold'
                  }}>
                    {senderLabel}
                  </span>
                  <div style={{
                    maxWidth: '80%',
                    padding: '0.75rem 1rem',
                    borderRadius: '1rem',
                    background: isMine ? 'var(--color-primary)' : 'white',
                    color: isMine ? 'white' : 'var(--color-text)',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    borderBottomRightRadius: isMine ? '0' : '1rem',
                    borderBottomLeftRadius: isMine ? '1rem' : '0',
                    border: isMine ? 'none' : '1px solid var(--color-border)'
                  }}>
                    <p style={{ margin: 0, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{msg.message}</p>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                    {new Date(msg.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer (Input) */}
        <form onSubmit={handleSend} style={{ 
          padding: '1rem', borderTop: '1px solid var(--color-border)', 
          background: 'var(--color-surface)', display: 'flex', gap: '0.5rem'
        }}>
          <input 
            type="text" 
            className="input-field" 
            placeholder="Nhập tin nhắn..." 
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            style={{ flex: 1, borderRadius: '20px', padding: '0.5rem 1rem' }}
            disabled={sending}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ borderRadius: '50%', width: '40px', height: '40px', padding: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
            disabled={sending || !inputText.trim()}
          >
            <Send size={18} style={{ marginLeft: '-2px' }} />
          </button>
        </form>
      </div>
    </div>
  );
}
