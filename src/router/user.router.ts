import { Router } from 'express';
import { createChatController } from '../controller/chat.controller';

export function createUserRouter(controller: ReturnType<typeof createChatController>) {
  const router = Router();
  router.get('/:userId/chats', controller.listUserChats);
  return router;
}
