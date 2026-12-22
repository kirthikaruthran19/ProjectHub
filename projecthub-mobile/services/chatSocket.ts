import { ChatWebSocketEvent } from '../types/chat';

type ChatEventHandler = (event: ChatWebSocketEvent) => void;

class ChatSocketManager {
  private socket: WebSocket | null = null;
  private listeners: ChatEventHandler[] = [];
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  private currentUrl = '';
  private currentToken = '';
  private shouldReconnect = false;

  connect(
    conversationId: string,
    token: string,
    onEvent?: ChatEventHandler
  ) {
    this.disconnect();

    this.currentToken = token;
    this.shouldReconnect = true;
    this.reconnectAttempts = 0;

    if (onEvent) {
      this.listeners = [onEvent];
    }

    const baseUrl = process.env.EXPO_PUBLIC_WS_URL;

    if (!baseUrl) {
      console.error('EXPO_PUBLIC_WS_URL is not configured.');
      return;
    }

    this.currentUrl = `${baseUrl}/ws/chat/${conversationId}/`;

    this.openConnection();
  }

  private openConnection() {
  if (!this.shouldReconnect || !this.currentUrl) return;

  try {
    const isWeb = typeof document !== 'undefined';

    const url = isWeb
      ? `${this.currentUrl}?token=${encodeURIComponent(
          this.currentToken
        )}`
      : this.currentUrl;

    if (isWeb) {
      this.socket = new WebSocket(url);
    } else {
      // React Native WebSocket supports custom headers.
      // Extend the constructor type to include its third argument.
      const NativeWebSocket = WebSocket as unknown as new (
        url: string,
        protocols?: string[],
        options?: {
          headers: Record<string, string>;
        }
      ) => WebSocket;

      this.socket = new NativeWebSocket(url, [], {
        headers: {
          Authorization: `Bearer ${this.currentToken}`,
        },
      });
    }

    this.socket.onopen = () => {
      this.reconnectAttempts = 0;
      console.log('Chat WebSocket connected');
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(
          event.data
        ) as ChatWebSocketEvent;

        this.listeners.forEach((listener) => {
          listener(data);
        });
      } catch (error) {
        console.error('Invalid WebSocket message:', error);
      }
    };

    this.socket.onerror = (error) => {
      console.error('Chat WebSocket error:', error);
    };

    this.socket.onclose = () => {
      console.log('Chat WebSocket disconnected');
      this.scheduleReconnect();
    };
  } catch (error) {
    console.error('Unable to create WebSocket:', error);
    this.scheduleReconnect();
  }
}

  private scheduleReconnect() {
    if (!this.shouldReconnect) return;

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Maximum WebSocket reconnect attempts reached.');
      return;
    }

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      15000
    );

    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      this.openConnection();
    }, delay);
  }

  send(event: ChatWebSocketEvent) {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      console.warn('Chat WebSocket is not connected.');
      return;
    }

    this.socket.send(JSON.stringify(event));
  }

  sendMessage(content: string) {
    this.send({
      type: 'send_message',
      content,
    });
  }

  sendTypingStatus() {
    this.send({
      type: 'typing',
    });
  }

  markAsRead(messageId: number) {
    this.send({
      type: 'mark_read',
      message_id: messageId,
    });
  }

  addListener(listener: ChatEventHandler) {
    this.listeners.push(listener);

    return () => {
      this.listeners = this.listeners.filter(
        (item) => item !== listener
      );
    };
  }

  disconnect() {
    this.shouldReconnect = false;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }

    this.listeners = [];
  }

  isConnected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

export const chatSocket = new ChatSocketManager();