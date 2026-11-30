import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ChatRepository, MessageRepository, HttpError } from '../types';

const uuid = z.string().uuid().transform(value => value.toLowerCase());
const messageIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

export function createChatController(chats: ChatRepository, messages: MessageRepository) {
  async function checkChat(chatId: string, userId?: string) {
    const chat = await chats.get(chatId);

    if (!chat) {
      throw new HttpError(404, 'Chat not found');
    }

    if (userId && chat.user_a_id !== userId && chat.user_b_id !== userId) {
      throw new HttpError(403, 'User is not a chat member');
    }
  }

  async function createChat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userAId, userBId } = z.object({
        userAId: uuid,
        userBId: uuid
      }).parse(req.body);

      if (userAId === userBId) {
        throw new HttpError(400, 'Users must be different');
      }

      const chatId = await chats.create(userAId, userBId);
      res.status(200).json({ chatId });
    } catch (error) {
      next(error);
    }
  }

  async function sendMessage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const chatId = uuid.parse(req.params.chatId);
      const { senderId, text } = z.object({
        senderId: uuid,
        text: z.string().trim().min(1).max(4000)
      }).parse(req.body);

      await checkChat(chatId, senderId);
      const message = await messages.send(chatId, senderId, text);
      res.status(201).json(message);
    } catch (error) {
      next(error);
    }
  }

  async function getMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const chatId = uuid.parse(req.params.chatId);
      const limit = z.coerce.number().int().min(1).max(100).default(50).parse(req.query.limit);

      await checkChat(chatId);
      const chatMessages = await messages.list(chatId, limit);
      res.status(200).json(chatMessages);
    } catch (error) {
      next(error);
    }
  }

  async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const chatId = uuid.parse(req.params.chatId);
      const messageId = messageIdSchema.parse(req.params.messageId);
      const { userId } = z.object({ userId: uuid }).parse(req.body);

      await checkChat(chatId, userId);
      await messages.read(chatId, messageId, userId);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async function updateLastSeen(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const chatId = uuid.parse(req.params.chatId);
      const { userId, messageId } = z.object({
        userId: uuid,
        messageId: messageIdSchema
      }).parse(req.body);

      await checkChat(chatId, userId);
      await messages.lastSeen(chatId, messageId, userId);
      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  }

  async function listUserChats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = uuid.parse(req.params.userId);
      const userChats = await chats.list(userId);
      const result = userChats.map(chat => ({
        chatId: chat.id,
        memberIds: [chat.user_a_id, chat.user_b_id]
      }));

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  return { createChat, sendMessage, getMessages, markRead, updateLastSeen, listUserChats };
}
