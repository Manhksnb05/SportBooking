import { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import axiosClient from '../api/axiosClient';
import useAuthStore from '../store/useAuthStore';
import IncidentChatModal from './IncidentChatModal';

export default function NotificationBell() {
  const { user, isAuthenticated } = useAuthStore();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    // 1. Fetch existing notifications
    const fetchNotifications = async () => {
      try {
        const data = await axiosClient.get('/Notifications');
        const notifs = Array.isArray(data) ? data : (data?.$values || []);
        setNotifications(notifs);
        setUnreadCount(notifs.filter(n => !n.isRead).length);
      } catch (error) {
        console.error("Could not fetch notifications. API might not be ready.", error);
      }
    };

    fetchNotifications();

    // 2. Connect to STOMP
    const baseURL = axiosClient.defaults.baseURL.replace('/api', '');
    const client = new Client({
      webSocketFactory: () => new SockJS(`${baseURL}/bookingHub`),
      reconnectDelay: 5000,
      onConnect: () => {
        console.log("Connected to Notification STOMP Hub");
        client.subscribe("/topic/notifications", (message) => {
          const notification = JSON.parse(message.body);
          if (!notification.userId || notification.userId === user?.id) {
            setNotifications(prev => [notification, ...prev]);
            setUnreadCount(prev => prev + 1);
          }
        });
      },
      onStompError: (frame) => {
        console.error("Broker reported error: " + frame.headers['message']);
        console.error("Additional details: " + frame.body);
      }
    });

    client.activate();

    return () => {
      client.deactivate();
    };
  }, [isAuthenticated, user?.id]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleNotificationClick = async (notif) => {
    // Mark as read first
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }
    
    // Check type and open modal
    if (notif.type === 'Incident' && notif.relatedId) {
      setSelectedIncidentId(notif.relatedId);
      setIsOpen(false); // hide dropdown when opening modal
    }
  };

  const markAsRead = async (id) => {
    try {
      await axiosClient.put(`/Notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button 
        onClick={toggleDropdown}
        style={{ 
          background: 'transparent', 
          border: 'none', 
          cursor: 'pointer',
          position: 'relative',
          padding: '0.5rem',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        <Bell size={24} color="var(--color-text)" />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '0',
            right: '0',
            background: 'var(--color-error)',
            color: 'white',
            borderRadius: '50%',
            padding: '2px 6px',
            fontSize: '0.7rem',
            fontWeight: 'bold'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: '0',
          width: '300px',
          maxHeight: '400px',
          overflowY: 'auto',
          background: 'white',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          zIndex: 1000,
          marginTop: '0.5rem'
        }}>
          <h4 style={{ padding: '1rem', margin: 0, borderBottom: '1px solid var(--color-border)', background: '#f8fafc' }}>
            Thông báo
          </h4>
          {notifications.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              Không có thông báo nào.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {notifications.map(notif => (
                <div 
                  key={notif.id} 
                  onClick={() => handleNotificationClick(notif)}
                  style={{ 
                    padding: '1rem', 
                    borderBottom: '1px solid var(--color-border)',
                    background: notif.isRead ? 'white' : '#f0f9ff',
                    cursor: notif.isRead ? 'default' : 'pointer',
                    transition: 'background 0.2s'
                  }}
                >
                  <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--color-text)' }}>
                    {notif.message}
                  </p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    {new Date(notif.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedIncidentId && (
        <IncidentChatModal 
          incidentId={selectedIncidentId} 
          onClose={() => setSelectedIncidentId(null)} 
        />
      )}
    </div>
  );
}
