import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../api.js';

export interface RealtimeAlertItem {
  id?: string;
  _id: string;
  title: string;
  message: string;
  type: string;
  category?: 'NEW_ORDER' | 'LOW_STOCK' | 'SYSTEM' | 'GENERAL';
  read: boolean;
  link?: string;
  metadata?: any;
  createdAt: string;
}

export interface RealtimeNotificationContextType {
  notifications: RealtimeAlertItem[];
  activeToasts: RealtimeAlertItem[];
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  soundEnabled: boolean;
  toggleSound: () => void;
  unreadCount: number;
  lowStockCount: number;
  newOrderCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (id: string) => Promise<void>;
  dismissToast: (id: string) => void;
  refreshNotifications: () => Promise<void>;
  triggerTestAlert: (
    type: 'order' | 'low_stock' | 'out_of_stock',
    options?: { stock?: number; orderTotal?: number; productName?: string }
  ) => Promise<void>;
  lastEvent: { event: string; payload: any; timestamp: number } | null;
  subscribeToEvents: (listener: (event: string, payload: any) => void) => () => void;
}

const RealtimeNotificationContext = createContext<RealtimeNotificationContextType | undefined>(undefined);

// Web Audio API Audio Cues
function playAudioCue(category: 'NEW_ORDER' | 'LOW_STOCK' | 'OUT_OF_STOCK') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (category === 'NEW_ORDER') {
      // Pleasant double bell chime for incoming orders (C6 -> G6)
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1046.5, now); // C6
      gain1.gain.setValueAtTime(0.2, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1567.98, now + 0.12); // G6
      gain2.gain.setValueAtTime(0.25, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.55);
    } else if (category === 'OUT_OF_STOCK') {
      // Urgent double tone pulse for critical out-of-stock
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(880, now); // A5
      gain1.gain.setValueAtTime(0.18, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(587.33, now + 0.15); // D5
      gain2.gain.setValueAtTime(0.22, now + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.15);
      osc2.stop(now + 0.5);
    } else {
      // Low inventory warning alert (F#5 -> C#5)
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(739.99, now); // F#5
      gain1.gain.setValueAtTime(0.22, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.4);
    }
  } catch (err) {
    // Audio autoplay restrictions or unsupported browser
  }
}

export const RealtimeNotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<RealtimeAlertItem[]>([]);
  const [activeToasts, setActiveToasts] = useState<RealtimeAlertItem[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem('novastore_admin_sound') !== 'false';
  });
  const [lastEvent, setLastEvent] = useState<{ event: string; payload: any; timestamp: number } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const listenersRef = useRef<Set<(event: string, payload: any) => void>>(new Set());

  // Toggle audio alerts
  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('novastore_admin_sound', String(next));
      return next;
    });
  }, []);

  // Dismiss a single toast popup
  const dismissToast = useCallback((id: string) => {
    setActiveToasts((prev) => prev.filter((t) => t._id !== id && t.id !== id));
  }, []);

  // Fetch initial list of notifications from MySQL
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.admin.notifications.list();
      if (res.notifications) {
        setNotifications(res.notifications as unknown as RealtimeAlertItem[]);
      }
    } catch (err) {
      console.warn('[Realtime] Failed loading notifications:', err);
    }
  }, []);

  // Mark single notification as read
  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
    );
    try {
      await api.admin.notifications.markRead(id);
    } catch (err) {
      console.error('[Realtime] Mark read error:', err);
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.admin.notifications.markAllRead();
    } catch (err) {
      console.error('[Realtime] Mark all read error:', err);
    }
  }, []);

  // Dismiss / delete notification
  const dismissNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.filter((n) => n._id !== id && n.id !== id));
      dismissToast(id);
      try {
        await api.admin.notifications.dismiss(id);
      } catch (err) {
        console.error('[Realtime] Dismiss notification error:', err);
      }
    },
    [dismissToast]
  );

  // Subscribe to live events
  const subscribeToEvents = useCallback((listener: (event: string, payload: any) => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  // Connect & maintain single WebSocket connection
  useEffect(() => {
    fetchNotifications();

    let isMounted = true;

    function connect() {
      if (!isMounted) return;

      if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws`;

      setConnectionStatus('connecting');

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMounted) return;
          console.log('[Realtime WS] Connected to live store stream.');
          setConnectionStatus('connected');
        };

        ws.onmessage = (event) => {
          if (!isMounted) return;
          try {
            const data = JSON.parse(event.data);

            if (data.event === 'NEW_ORDER' || data.event === 'LOW_STOCK') {
              const notif: RealtimeAlertItem = data.payload.notification;

              // 1. Prepend to notifications list idempotently
              setNotifications((prev) => {
                if (prev.some((n) => n._id === notif._id || n.id === notif._id)) {
                  return prev;
                }
                return [notif, ...prev];
              });

              // 2. Add to active popup toasts (keep max 4 visible)
              setActiveToasts((prev) => [notif, ...prev.slice(0, 3)]);

              // 3. Play audio chime if enabled
              if (soundEnabled) {
                const isOutOfStock =
                  notif.title.toLowerCase().includes('out of stock') ||
                  (notif.metadata && notif.metadata.stock <= 0);
                if (isOutOfStock) {
                  playAudioCue('OUT_OF_STOCK');
                } else {
                  playAudioCue(data.event);
                }
              }

              // 4. Update last event and broadcast to listeners
              setLastEvent({ event: data.event, payload: data.payload, timestamp: Date.now() });
              listenersRef.current.forEach((fn) => {
                try {
                  fn(data.event, data.payload);
                } catch (e) {
                  console.error('[Realtime Listener Error]', e);
                }
              });

              // Auto-dismiss toast after 8 seconds
              setTimeout(() => {
                if (isMounted) {
                  dismissToast(notif._id);
                }
              }, 8000);
            }
          } catch (err) {
            console.error('[Realtime WS] Message processing error:', err);
          }
        };

        ws.onclose = () => {
          if (!isMounted) return;
          console.log('[Realtime WS] Disconnected. Reconnecting in 3s...');
          setConnectionStatus('disconnected');
          reconnectTimeoutRef.current = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch (err) {
        setConnectionStatus('disconnected');
        reconnectTimeoutRef.current = setTimeout(connect, 4000);
      }
    }

    connect();

    // Auto reconnect on browser online event
    const handleOnline = () => {
      console.log('[Realtime WS] Browser back online, reconnecting socket...');
      connect();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnline);
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [fetchNotifications, soundEnabled, dismissToast]);

  // Trigger test alerts
  const triggerTestAlert = useCallback(
    async (
      type: 'order' | 'low_stock' | 'out_of_stock',
      options?: { stock?: number; orderTotal?: number; productName?: string }
    ) => {
      try {
        const payloadType = type === 'out_of_stock' ? 'out_of_stock' : type;
        const stockLevel = type === 'out_of_stock' ? 0 : options?.stock ?? 2;
        await api.admin.notifications.triggerTest(payloadType, stockLevel);
      } catch (err) {
        console.error('[Realtime] Failed triggering test alert:', err);
      }
    },
    []
  );

  const unreadCount = notifications.filter((n) => !n.read).length;
  const lowStockCount = notifications.filter((n) => n.category === 'LOW_STOCK' && !n.read).length;
  const newOrderCount = notifications.filter((n) => n.category === 'NEW_ORDER' && !n.read).length;

  return (
    <RealtimeNotificationContext.Provider
      value={{
        notifications,
        activeToasts,
        connectionStatus,
        soundEnabled,
        toggleSound,
        unreadCount,
        lowStockCount,
        newOrderCount,
        markAsRead,
        markAllAsRead,
        dismissNotification,
        dismissToast,
        refreshNotifications: fetchNotifications,
        triggerTestAlert,
        lastEvent,
        subscribeToEvents,
      }}
    >
      {children}
    </RealtimeNotificationContext.Provider>
  );
};

export function useRealtimeNotifications() {
  const ctx = useContext(RealtimeNotificationContext);
  if (!ctx) {
    throw new Error('useRealtimeNotifications must be used within a RealtimeNotificationProvider');
  }
  return ctx;
}
