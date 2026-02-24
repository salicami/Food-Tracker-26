import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Adds an audit log entry within a Firestore transaction.
 * Schema: action, collection, documentId, before, after, reason, userId, userName, timestamp
 */
export function addAuditInTransaction(transaction, { action, col, documentId, before, after, reason, userId, userName }) {
  const logRef = doc(collection(db, 'audit_log'));
  transaction.set(logRef, {
    action,
    collection: col,
    documentId,
    before: before || null,
    after: after || null,
    reason: reason || null,
    userId,
    userName: userName || 'Sistema',
    timestamp: serverTimestamp(),
  });
}
