export interface Chat {
  id: string;
  user_a_id: string;
  user_b_id: string;
}
export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}
export interface ChatRepository {
  create(a: string, b: string): Promise<string>;
  get(id: string): Promise<Chat | null>;
  list(userId: string): Promise<Chat[]>;
}
export interface MessageRepository {
  send(chatId: string, senderId: string, text: string): Promise<Message>;
  list(chatId: string, limit: number): Promise<Message[]>;
  read(chatId: string, messageId: string, userId: string): Promise<void>;
  lastSeen(chatId: string, messageId: string, userId: string): Promise<void>;
}
export class HttpError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}
