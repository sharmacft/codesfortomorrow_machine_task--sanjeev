import { Router } from 'express';
import { createChatController } from '../controller/chat.controller';

export function createChatRouter(controller: ReturnType<typeof createChatController>) {
  const router = Router();
  router.post('/create', controller.createChat);
  router.post('/:chatId/message/send', controller.sendMessage);
  router.get('/:chatId/messages', controller.getMessages);
  router.post('/:chatId/message/:messageId/read', controller.markRead);
  router.post('/:chatId/lastseen', controller.updateLastSeen);
  return router;
}
