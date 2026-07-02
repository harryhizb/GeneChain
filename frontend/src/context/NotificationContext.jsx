import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [badges, setBadges] = useState({
    messages: 0,
    licenses: 0,
    submissions: 0,
    reviews: 0,
  });

  const addNotification = useCallback((notification) => {
    const id = Date.now();
    const newNotif = {
      id,
      timestamp: new Date(),
      read: false,
      ...notification,
    };
    setNotifications(prev => [newNotif, ...prev]);
    setUnreadCount(prev => prev + 1);
    return id;
  }, []);

  const markAsRead = useCallback((id) => {
    setNotifications(prev =>
      prev.map(n =>
        n.id === id ? { ...n, read: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  const clearNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const updateBadges = useCallback((newBadges) => {
    setBadges(prev => ({ ...prev, ...newBadges }));
  }, []);

  const clearBadge = useCallback((type) => {
    setBadges(prev => ({ ...prev, [type]: 0 }));
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      badges,
      addNotification,
      markAsRead,
      markAllAsRead,
      clearNotification,
      updateBadges,
      clearBadge,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}
