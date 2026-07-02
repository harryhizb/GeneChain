import { useState } from 'react';
import { Bell, X, Check, Trash2 } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext.jsx';

export default function NotificationCenter() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotification } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);

  const getIcon = (type) => {
    switch (type) {
      case 'license_request':
      case 'license_approved':
      case 'license_rejected':
        return '📄';
      case 'submission_approved':
      case 'submission_rejected':
      case 'submission_pending':
        return '✓';
      case 'message':
        return '💬';
      default:
        return '🔔';
    }
  };

  const getColor = (type) => {
    switch (type) {
      case 'license_request':
      case 'submission_pending':
        return { bg: 'rgba(244,185,66,0.10)', border: 'rgba(244,185,66,0.25)', text: '#f4b942' };
      case 'license_approved':
      case 'submission_approved':
        return { bg: 'rgba(37,242,154,0.10)', border: 'rgba(37,242,154,0.25)', text: '#25f29a' };
      case 'license_rejected':
      case 'submission_rejected':
        return { bg: 'rgba(255,93,108,0.10)', border: 'rgba(255,93,108,0.25)', text: '#ff5d6c' };
      default:
        return { bg: 'rgba(56,217,242,0.10)', border: 'rgba(56,217,242,0.25)', text: '#38d9f2' };
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#8db5a8',
          padding: 4,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: 14,
              height: 14,
              background: unreadCount > 9 ? '#ff5d6c' : '#f4b942',
              borderRadius: '50%',
              fontSize: 9,
              fontWeight: 700,
              color: '#060d12',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 40,
            right: 0,
            width: 380,
            background: '#0c1a22',
            border: '1px solid rgba(56,217,242,0.12)',
            borderRadius: 12,
            boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
            zIndex: 1000,
            maxHeight: 500,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid rgba(56,217,242,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h3
              style={{
                fontFamily: 'Space Grotesk',
                fontWeight: 600,
                fontSize: 14,
                color: '#e8fff4',
                margin: 0,
              }}
            >
              Notifications
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllAsRead()}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#38d9f2',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontFamily: 'Manrope',
                    fontWeight: 600,
                  }}
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#4d6b62',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Notifications list */}
          <div style={{ flex: 1, overflowY: 'auto', maxHeight: 400 }}>
            {notifications.length === 0 ? (
              <div
                style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                  color: '#4d6b62',
                  fontFamily: 'Manrope',
                  fontSize: 13,
                }}
              >
                <Bell size={32} style={{ opacity: 0.3, marginBottom: 12 }} />
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 8).map(notif => {
                const colors = getColor(notif.type);
                return (
                  <div
                    key={notif.id}
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid rgba(56,217,242,0.06)',
                      background: notif.read ? 'transparent' : 'rgba(56,217,242,0.04)',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: 10,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(56,217,242,0.08)')}
                    onMouseLeave={e => (e.currentTarget.style.background = notif.read ? 'transparent' : 'rgba(56,217,242,0.04)')}
                  >
                    <div
                      style={{
                        fontSize: 18,
                        marginTop: 2,
                      }}
                    >
                      {getIcon(notif.type)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        style={{
                          fontFamily: 'Manrope',
                          fontWeight: 600,
                          fontSize: 13,
                          color: '#e8fff4',
                          margin: 0,
                        }}
                      >
                        {notif.title}
                      </p>
                      <p
                        style={{
                          fontFamily: 'Manrope',
                          fontSize: 11,
                          color: '#8db5a8',
                          margin: '3px 0 0',
                          lineHeight: 1.4,
                        }}
                      >
                        {notif.message}
                      </p>
                      <p
                        style={{
                          fontFamily: 'JetBrains Mono',
                          fontSize: 10,
                          color: '#4d6b62',
                          margin: '4px 0 0',
                        }}
                      >
                        {notif.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      {!notif.read && (
                        <button
                          onClick={() => markAsRead(notif.id)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#38d9f2',
                            cursor: 'pointer',
                            padding: 4,
                          }}
                        >
                          <Check size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => clearNotification(notif.id)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#4d6b62',
                          cursor: 'pointer',
                          padding: 4,
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div
              style={{
                padding: '8px 16px',
                borderTop: '1px solid rgba(56,217,242,0.08)',
                textAlign: 'center',
              }}
            >
              <a
                href="/notifications"
                style={{
                  fontFamily: 'Manrope',
                  fontSize: 12,
                  color: '#25f29a',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                View all notifications →
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
