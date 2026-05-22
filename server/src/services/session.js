const { v4: uuidv4 } = require('uuid');

const TTL = 30 * 60 * 1000;        // 会话 30 分钟无活动过期
const CLEANUP_INTERVAL = 5 * 60 * 1000;  // 每 5 分钟扫描
const MAX_HISTORY = 10;             // 保留最近 10 轮对话

const sessions = new Map();

/**
 * 创建新会话
 * @returns {string} sessionId
 */
function create() {
  const id = uuidv4();
  sessions.set(id, {
    id,
    messages: [],
    lastActive: Date.now()
  });
  console.log('[Session] 创建会话:', id);
  return id;
}

/**
 * 获取或创建会话
 * @param {string} [id] - 现有 sessionId
 * @returns {{ id: string, messages: Array, isNew: boolean }}
 */
function getOrCreate(id) {
  if (id && sessions.has(id)) {
    const session = sessions.get(id);
    session.lastActive = Date.now();
    return { id, messages: session.messages, isNew: false };
  }
  const newId = create();
  const session = sessions.get(newId);
  return { id: newId, messages: session.messages, isNew: true };
}

/**
 * 追加用户消息
 */
function addUserMessage(id, content) {
  const session = sessions.get(id);
  if (!session) return;
  session.messages.push({ role: 'user', content });
  session.lastActive = Date.now();
  _trimHistory(session);
}

/**
 * 追加 AI 回复
 */
function addAssistantMessage(id, content) {
  const session = sessions.get(id);
  if (!session) return;
  session.messages.push({ role: 'assistant', content });
  session.lastActive = Date.now();
  _trimHistory(session);
}

/**
 * 获取对话上下文（含裁剪后的历史）
 * @param {string} id
 * @returns {Array<{ role: string, content: string }>}
 */
function getContext(id) {
  const session = sessions.get(id);
  if (!session) return [];
  return session.messages;
}

function _trimHistory(session) {
  // 保留最近 MAX_HISTORY 轮（user + assistant 成对保留）
  if (session.messages.length > MAX_HISTORY * 2) {
    session.messages = session.messages.slice(-MAX_HISTORY * 2);
  }
}

// 定时清理过期会话
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  for (const [id, session] of sessions) {
    if (now - session.lastActive > TTL) {
      sessions.delete(id);
      cleaned++;
    }
  }
  if (cleaned > 0) {
    console.log(`[Session] 清理了 ${cleaned} 个过期会话`);
  }
}, CLEANUP_INTERVAL);

module.exports = { create, getOrCreate, addUserMessage, addAssistantMessage, getContext };
