import express from 'express';
import { ChatRepository, MessageRepository } from './types';
import { createChatController } from './controller/chat.controller';
import { createChatRouter } from './router/chat.router';
import { createUserRouter } from './router/user.router';
import { errorHandler } from './middleware/error.middleware';

export function createApp(chats: ChatRepository, messages: MessageRepository) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit:'16kb'}));
  const controller = createChatController(chats,messages);
  app.use('/chat',createChatRouter(controller));
  app.use('/user',createUserRouter(controller));
  app.use((_req,res)=>{res.status(404).json({error:'Route not found'});});
  app.use(errorHandler);
  return app;
}
