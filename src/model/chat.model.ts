import { Pool } from 'pg';
import { Chat, ChatRepository, HttpError } from '../types';

export class PostgresChats implements ChatRepository {
  constructor(private readonly pool: Pool) {}
  async create(userAId: string, userBId: string): Promise<string> {
    try {
      const result = await this.pool.query<{ id: string }>(
        `INSERT INTO chats(user_a_id, user_b_id)
         VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid))
         ON CONFLICT(user_a_id, user_b_id)
         DO UPDATE SET user_a_id = EXCLUDED.user_a_id
         RETURNING id`,
        [userAId, userBId]
      );
      const row = result.rows[0];
      if (!row) {
        throw new Error('Chat creation failed');
      }
      return row.id;
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
        throw new HttpError(404, 'User not found');
      }
      throw error;
    }
  }
  async get(chatId: string): Promise<Chat | null> {
    const result = await this.pool.query<Chat>('SELECT id,user_a_id,user_b_id FROM chats WHERE id = $1', [chatId]);
    return result.rows[0] ?? null;
  }
  async list(userId: string): Promise<Chat[]> {
    const result = await this.pool.query<Chat>('SELECT id,user_a_id,user_b_id FROM chats WHERE user_a_id=$1 OR user_b_id=$1 ORDER BY created_at DESC, id', [userId]);
    return result.rows;
  }
}
