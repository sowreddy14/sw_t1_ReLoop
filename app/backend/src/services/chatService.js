const db = require('../config/db');
const AppError = require('../utils/AppError');
const { isValidUuid } = require('../utils/helpers');

async function getUserConversations(userId) {
  const result = await db.query(
    `SELECT
       c.id,
       c.item_id,
       c.request_id,
       c.owner_id,
       c.requester_id,
       c.created_at,
       c.updated_at,
       i.title AS item_title,
       i.image_url AS item_image_url,
       i.listing_type AS item_listing_type,
       i.price::float8 AS item_price,
       i.status AS item_status,
       i.pickup_location AS item_pickup_location,
       owner_u.name AS owner_name,
       req_u.name AS requester_name,
       e.id AS exchange_id,
       e.status AS exchange_status,
       last_msg.body AS last_message_body,
       last_msg.created_at AS last_message_at,
       last_msg.sender_id AS last_message_sender_id,
       COALESCE(unread.unread_count, 0)::int AS unread_count,
       (
         SELECT COUNT(*)::int
         FROM exchanges ex
         WHERE LEAST(ex.owner_id, ex.requester_id) = LEAST(c.owner_id, c.requester_id)
           AND GREATEST(ex.owner_id, ex.requester_id) = GREATEST(c.owner_id, c.requester_id)
       ) AS shared_items_count
     FROM conversations c
     JOIN items i ON i.id = c.item_id
     JOIN users owner_u ON owner_u.id = c.owner_id
     JOIN users req_u ON req_u.id = c.requester_id
     LEFT JOIN exchanges e ON e.request_id = c.request_id
     LEFT JOIN LATERAL (
       SELECT body, created_at, sender_id
       FROM messages m
       WHERE m.conversation_id = c.id
       ORDER BY m.created_at DESC
       LIMIT 1
     ) last_msg ON TRUE
     LEFT JOIN LATERAL (
       SELECT COUNT(*)::int AS unread_count
       FROM messages m
       WHERE m.conversation_id = c.id
         AND m.sender_id <> $1
         AND m.read_at IS NULL
     ) unread ON TRUE
     WHERE c.owner_id = $1 OR c.requester_id = $1
     ORDER BY COALESCE(last_msg.created_at, c.updated_at) DESC`,
    [userId]
  );

  return result.rows;
}

async function getConversationForParticipant(conversationId, userId) {
  if (!isValidUuid(conversationId)) {
    throw new AppError(400, 'Invalid conversation ID.');
  }

  const result = await db.query(
    `SELECT
       c.id,
       c.item_id,
       c.request_id,
       c.owner_id,
       c.requester_id,
       c.created_at,
       c.updated_at,
       i.title AS item_title,
       i.image_url AS item_image_url,
       i.listing_type AS item_listing_type,
       i.price::float8 AS item_price,
       i.status AS item_status,
       i.pickup_location AS item_pickup_location,
       owner_u.name AS owner_name,
       req_u.name AS requester_name,
       e.id AS exchange_id,
       e.status AS exchange_status,
       (
         SELECT COUNT(*)::int
         FROM exchanges ex
         WHERE LEAST(ex.owner_id, ex.requester_id) = LEAST(c.owner_id, c.requester_id)
           AND GREATEST(ex.owner_id, ex.requester_id) = GREATEST(c.owner_id, c.requester_id)
       ) AS shared_items_count
     FROM conversations c
     JOIN items i ON i.id = c.item_id
     JOIN users owner_u ON owner_u.id = c.owner_id
     JOIN users req_u ON req_u.id = c.requester_id
     LEFT JOIN exchanges e ON e.request_id = c.request_id
     WHERE c.id = $1`,
    [conversationId]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, 'Conversation not found.');
  }

  const conversation = result.rows[0];
  if (conversation.owner_id !== userId && conversation.requester_id !== userId) {
    throw new AppError(403, 'You are not authorized to access this conversation.');
  }

  return conversation;
}

async function getMessages(conversationId, userId) {
  const conversation = await getConversationForParticipant(conversationId, userId);

  // Mark incoming unread messages in this conversation as read for the current user
  await db.query(
    `UPDATE messages
     SET read_at = NOW()
     WHERE conversation_id = $1
       AND sender_id <> $2
       AND read_at IS NULL`,
    [conversationId, userId]
  );

  const messagesRes = await db.query(
    `SELECT
       m.id,
       m.conversation_id,
       m.sender_id,
       m.body,
       m.read_at,
       m.created_at,
       u.name AS sender_name
     FROM messages m
     JOIN users u ON u.id = m.sender_id
     WHERE m.conversation_id = $1
     ORDER BY m.created_at ASC`,
    [conversationId]
  );

  return {
    conversation,
    messages: messagesRes.rows,
  };
}

async function sendMessage(conversationId, senderId, body) {
  await getConversationForParticipant(conversationId, senderId);

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const msgRes = await client.query(
      `INSERT INTO messages (conversation_id, sender_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, conversation_id, sender_id, body, created_at`,
      [conversationId, senderId, body]
    );

    await client.query('UPDATE conversations SET updated_at = NOW() WHERE id = $1', [
      conversationId,
    ]);

    const senderRes = await client.query('SELECT name FROM users WHERE id = $1', [senderId]);

    await client.query('COMMIT');

    return {
      ...msgRes.rows[0],
      sender_name: senderRes.rows[0]?.name || '',
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deleteMessage(conversationId, messageId, userId) {
  await getConversationForParticipant(conversationId, userId);

  if (!isValidUuid(messageId)) {
    throw new AppError(400, 'Invalid message ID.');
  }

  const msgRes = await db.query(
    `SELECT id, sender_id
     FROM messages
     WHERE id = $1 AND conversation_id = $2`,
    [messageId, conversationId]
  );

  if (msgRes.rows.length === 0) {
    throw new AppError(404, 'Message not found.');
  }

  if (msgRes.rows[0].sender_id !== userId) {
    throw new AppError(403, 'You can only delete your own messages.');
  }

  await db.query('DELETE FROM messages WHERE id = $1 AND conversation_id = $2', [
    messageId,
    conversationId,
  ]);

  return { id: messageId };
}

module.exports = {
  getUserConversations,
  getMessages,
  sendMessage,
  deleteMessage,
};
