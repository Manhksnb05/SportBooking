import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send } from 'lucide-react';
import axiosClient from '../api/axiosClient';

const SUGGESTED_QUESTIONS = [
  "Làm sao để đặt sân?",
  "Giá thuê sân bóng đá là bao nhiêu?",
  "Website có những môn thể thao nào?",
  "Có thể hủy sân đã đặt không?"
];

const OFF_TOPIC_KEYWORDS = [
  'ăn gì', 'ăn uống', 'nấu ăn', 'món ngon', 'món ăn', 'nhà hàng', 'quán ăn', 'cơm', 'phở', 'bún',
  'phim', 'ca nhạc', 'bài hát', 'giải toán', 'toán học', 'làm thơ', 'viết văn', 
  'lịch sử', 'địa lý', 'chính trị', 'thời sự', 'mua sắm', 'thời trang', 'chơi game'
];

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem('chatbot_messages');
    return saved ? JSON.parse(saved) : [
      { role: 'bot', text: 'Xin chào! Tôi là trợ lý AI của SportBook. Bạn muốn hỏi gì về thông tin sân bãi không?' }
    ];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    sessionStorage.setItem('chatbot_messages', JSON.stringify(messages));
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e, customMsg = null) => {
    if (e) e.preventDefault();
    const messageToSend = customMsg || input;
    if (!messageToSend.trim()) return;

    const userMsg = messageToSend.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);

    const lowerMsg = userMsg.toLowerCase();
    const isOffTopic = OFF_TOPIC_KEYWORDS.some(kw => lowerMsg.includes(kw));

    if (isOffTopic) {
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'bot', text: 'Xin lỗi, tôi là AI của SportBook nên chỉ có thể giải đáp các thắc mắc liên quan đến dịch vụ đặt sân và thể thao của trang web này. Mong bạn thông cảm!' }]);
        setIsLoading(false);
      }, 500);
      return;
    }

    try {
      const res = await axiosClient.post('/AI/chat', { message: userMsg });
      setMessages(prev => [...prev, { role: 'bot', text: res.reply }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'bot', text: 'Xin lỗi, tôi đang gặp khó khăn khi kết nối với máy chủ.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999 }}>
      {/* Nút Toggle */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            background: 'var(--color-primary)',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: '60px',
            height: '60px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            cursor: 'pointer',
            transition: 'transform 0.3s ease'
          }}
          className="hover:scale-110"
        >
          <MessageSquare size={28} />
        </button>
      )}

      {/* Khung Chat */}
      {isOpen && (
        <div style={{
          width: '350px',
          height: '500px',
          background: 'var(--color-surface)',
          borderRadius: '12px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1px solid var(--color-border)'
        }}>
          {/* Header */}
          <div style={{
            background: 'var(--color-primary)',
            color: 'white',
            padding: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={20} />
              AI Tư Vấn Sân Bãi
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div style={{
            flex: 1,
            padding: '1rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            background: '#f9fafb'
          }}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '80%'
              }}>
                <div style={{
                  background: msg.role === 'user' ? 'var(--color-primary)' : 'white',
                  color: msg.role === 'user' ? 'white' : 'var(--color-text)',
                  padding: '0.75rem 1rem',
                  borderRadius: '12px',
                  borderBottomRightRadius: msg.role === 'user' ? '2px' : '12px',
                  borderBottomLeftRadius: msg.role === 'bot' ? '2px' : '12px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                  border: msg.role === 'bot' ? '1px solid #e5e7eb' : 'none',
                  fontSize: '0.95rem',
                  lineHeight: '1.5'
                }}>
                  {msg.text.split('\n').map((line, i) => (
                    <span key={i}>
                      {line}
                      <br />
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {isLoading && (
              <div style={{ alignSelf: 'flex-start', color: '#6b7280', fontSize: '0.85rem', fontStyle: 'italic' }}>
                AI đang suy nghĩ...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Questions (Always visible, horizontal scroll) */}
          <div style={{ 
            display: 'flex', 
            overflowX: 'auto', 
            gap: '0.5rem', 
            padding: '0.75rem 1rem', 
            background: 'white', 
            borderTop: '1px solid var(--color-border)',
            scrollbarWidth: 'none', // Firefox
            msOverflowStyle: 'none' // IE/Edge
          }}>
            {SUGGESTED_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(null, q)}
                disabled={isLoading}
                style={{
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  background: 'white',
                  border: '1px solid var(--color-primary-light)',
                  color: 'var(--color-primary-dark)',
                  padding: '0.4rem 0.75rem',
                  borderRadius: '16px',
                  fontSize: '0.8rem',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => { e.currentTarget.style.background = '#f0fdf4'; }}
                onMouseOut={(e) => { e.currentTarget.style.background = 'white'; }}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Area */}
          <form onSubmit={handleSend} style={{
            padding: '0.75rem 1rem 1rem 1rem',
            display: 'flex',
            gap: '0.5rem',
            background: 'white'
          }}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              style={{
                flex: 1,
                padding: '0.75rem',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                outline: 'none',
                fontSize: '0.95rem'
              }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              style={{
                background: 'var(--color-primary)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '0 1rem',
                cursor: (isLoading || !input.trim()) ? 'not-allowed' : 'pointer',
                opacity: (isLoading || !input.trim()) ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
