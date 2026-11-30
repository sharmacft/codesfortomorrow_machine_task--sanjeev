import { Firestore, FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { HttpError, Message, MessageRepository } from '../types';

export class FirestoreMessages implements MessageRepository {
  constructor(private readonly db: Firestore) {}
  private chat(chatId: string) {
    return this.db.collection('chats').doc(chatId);
  }
  private messages(chatId: string) {
    return this.chat(chatId).collection('messages');
  }
  private decode(id: string, data: FirebaseFirestore.DocumentData): Message {
    if (typeof data.senderId !== 'string' || typeof data.text !== 'string' || !(data.timestamp instanceof Timestamp)) {
      throw new Error('Invalid stored message');
    }
    return { id, senderId: data.senderId, text: data.text, timestamp: data.timestamp.toDate().toISOString() };
  }
  async send(chatId: string, senderId: string, text: string): Promise<Message> {
    const messageRef = this.messages(chatId).doc();
    const timestamp = Timestamp.now();
    await messageRef.create({ senderId, text, timestamp });
    return this.decode(messageRef.id, { senderId, text, timestamp });
  }
  async list(chatId: string, limit: number): Promise<Message[]> {
    const snapshot = await this.messages(chatId)
      .orderBy('timestamp', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map(doc => this.decode(doc.id,doc.data())).reverse();
  }
  async read(chatId: string, messageId: string, userId: string): Promise<void> {
    const message = this.messages(chatId).doc(messageId);
    const receipt = message.collection('readReceipts').doc(userId);
    await this.db.runTransaction(async tx => {
      const [msg, existing] = await Promise.all([tx.get(message),tx.get(receipt)]);
      if (!msg.exists) {
        throw new HttpError(404, 'Message not found');
      }
      if (!existing.exists) {
        tx.create(receipt, { userId, readAt: FieldValue.serverTimestamp() });
      }
    });
  }
  async lastSeen(chatId: string, messageId: string, userId: string): Promise<void> {
    const message = this.messages(chatId).doc(messageId);
    const seen = this.chat(chatId).collection('lastSeen').doc(userId);
    await this.db.runTransaction(async tx => {
      const [msg, prev] = await Promise.all([tx.get(message),tx.get(seen)]);
      if (!msg.exists) {
        throw new HttpError(404, 'Message not found');
      }
      const timestamp: unknown = msg.get('timestamp');
      if (!(timestamp instanceof Timestamp)) throw new Error('Invalid stored timestamp');
      const previousTimestamp: unknown = prev.get('messageTimestamp');
      const previousMessageId: unknown = prev.get('messageId');
      if (previousTimestamp instanceof Timestamp && (previousTimestamp.valueOf() > timestamp.valueOf() ||
          (previousTimestamp.isEqual(timestamp) && typeof previousMessageId === 'string' && previousMessageId >= messageId))) {
        return;
      }
      tx.set(seen, {
        userId,
        messageId,
        messageTimestamp: timestamp,
        updatedAt: FieldValue.serverTimestamp()
      });
    });
  }
}
