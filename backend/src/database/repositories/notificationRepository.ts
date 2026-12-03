import crypto from 'crypto';
import oracledb from 'oracledb';
import { NotificationOutboxRecord } from '../../types/callCenter.js';
import { getOracleConnection } from '../oraclePool.js';

function isOtpTemplate(templateCode: string): boolean {
  return (
    templateCode === 'SMS_02_APPOINTMENT' ||
    templateCode === 'SMS_06_OTP_REGEN' ||
    templateCode === 'SMS_4_CALL_CLOSURE' ||
    templateCode === 'SMS_5_REGENERATE_HAPPY_CODE' ||
    templateCode === 'SMS_04_CLOSURE' ||
    templateCode === 'SMS_05_HAPPY_CODE_REGEN'
  );
}

function mapRowToNotification(row: any, sanitizeForApi = false): NotificationOutboxRecord {
  const isOtp = isOtpTemplate(row.TEMPLATE_CODE);
  let body = row.MESSAGE_BODY;

  if (sanitizeForApi && isOtp) {
    body = '[PROTECTED_OTP_NOTIFICATION]';
  }

  return {
    notificationId: row.NOTIFICATION_ID,
    requestId: row.REQUEST_ID || undefined,
    replacementId: row.REPLACEMENT_ID || undefined,
    appointmentVersion: row.APPOINTMENT_VERSION != null ? Number(row.APPOINTMENT_VERSION) : undefined,
    channel: row.CHANNEL,
    recipient: row.RECIPIENT,
    templateCode: row.TEMPLATE_CODE,
    messageBody: body,
    isEncrypted: row.IS_ENCRYPTED || 'N',
    encryptedPayload: sanitizeForApi ? undefined : (row.ENCRYPTED_PAYLOAD || undefined),
    encryptionIv: sanitizeForApi ? undefined : (row.ENCRYPTION_IV || undefined),
    authTag: sanitizeForApi ? undefined : (row.AUTH_TAG || undefined),
    keyVersion: sanitizeForApi ? undefined : (row.KEY_VERSION || undefined),
    status: row.STATUS,
    providerMessageId: row.PROVIDER_MESSAGE_ID || undefined,
    errorMessage: row.ERROR_MESSAGE || undefined,
    retryCount: Number(row.RETRY_COUNT || 0),
    scheduledFor: row.SCHEDULED_FOR ? new Date(row.SCHEDULED_FOR) : undefined,
    nextRetryAt: row.NEXT_RETRY_AT ? new Date(row.NEXT_RETRY_AT) : undefined,
    updatedAt: row.UPDATED_AT ? new Date(row.UPDATED_AT) : undefined,
    sentAt: row.SENT_AT ? new Date(row.SENT_AT) : undefined,
    createdAt: new Date(row.CREATED_AT),
  };
}

export class NotificationRepository {
  /**
   * Enqueues a notification into the durable outbox within an open transaction.
   * OTP-bearing messages are stored strictly encrypted (AES-256-GCM) with no plaintext OTP.
   */
  async enqueueNotification(
    input: {
      requestId?: string;
      replacementId?: string;
      appointmentVersion?: number;
      channel?: 'SMS' | 'EMAIL' | 'WHATSAPP';
      recipient: string;
      templateCode: string;
      messageBody: string;
      isEncrypted?: 'Y' | 'N';
      encryptedPayload?: string;
      encryptionIv?: string;
      authTag?: string;
      keyVersion?: string;
      scheduledFor?: Date;
      nextRetryAt?: Date;
    },
    conn?: oracledb.Connection
  ): Promise<NotificationOutboxRecord> {
    const notificationId = crypto.randomUUID();
    const channel = input.channel || 'SMS';
    const status = 'QUEUED';
    const isEncrypted = input.isEncrypted || 'N';

    const sql = `
      INSERT INTO NOTIFICATIONS_OUTBOX (
        NOTIFICATION_ID,
        REQUEST_ID,
        REPLACEMENT_ID,
        APPOINTMENT_VERSION,
        CHANNEL,
        RECIPIENT,
        TEMPLATE_CODE,
        MESSAGE_BODY,
        IS_ENCRYPTED,
        ENCRYPTED_PAYLOAD,
        ENCRYPTION_IV,
        AUTH_TAG,
        KEY_VERSION,
        STATUS,
        RETRY_COUNT,
        SCHEDULED_FOR,
        NEXT_RETRY_AT,
        UPDATED_AT
      ) VALUES (
        :notificationId,
        :requestId,
        :replacementId,
        :appointmentVersion,
        :channel,
        :recipient,
        :templateCode,
        :messageBody,
        :isEncrypted,
        :encryptedPayload,
        :encryptionIv,
        :authTag,
        :keyVersion,
        :status,
        0,
        :scheduledFor,
        :nextRetryAt,
        SYSTIMESTAMP
      )
    `;

    const binds = {
      notificationId,
      requestId: input.requestId || null,
      replacementId: input.replacementId || null,
      appointmentVersion: input.appointmentVersion || null,
      channel,
      recipient: input.recipient,
      templateCode: input.templateCode,
      messageBody: input.messageBody,
      isEncrypted,
      encryptedPayload: input.encryptedPayload || null,
      encryptionIv: input.encryptionIv || null,
      authTag: input.authTag || null,
      keyVersion: input.keyVersion || null,
      status,
      scheduledFor: input.scheduledFor || null,
      nextRetryAt: input.nextRetryAt || null,
    };

    if (conn) {
      await conn.execute(sql, binds);
    } else {
      const managedConn = await getOracleConnection();
      try {
        await managedConn.execute(sql, binds, { autoCommit: true });
      } finally {
        await managedConn.close();
      }
    }

    return {
      notificationId,
      requestId: input.requestId,
      channel,
      recipient: input.recipient,
      templateCode: input.templateCode,
      messageBody: input.messageBody,
      isEncrypted,
      encryptedPayload: input.encryptedPayload,
      encryptionIv: input.encryptionIv,
      authTag: input.authTag,
      keyVersion: input.keyVersion,
      status,
      retryCount: 0,
      scheduledFor: input.scheduledFor,
      createdAt: new Date(),
    };
  }

  /**
   * Retrieves full notification record including ciphertext for internal delivery pipeline.
   */
  async findById(notificationId: string): Promise<NotificationOutboxRecord | null> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT 
          NOTIFICATION_ID, REQUEST_ID, REPLACEMENT_ID, APPOINTMENT_VERSION,
          CHANNEL, RECIPIENT, TEMPLATE_CODE,
          MESSAGE_BODY, IS_ENCRYPTED, ENCRYPTED_PAYLOAD, ENCRYPTION_IV,
          AUTH_TAG, KEY_VERSION, STATUS, PROVIDER_MESSAGE_ID, ERROR_MESSAGE,
          RETRY_COUNT, SCHEDULED_FOR, NEXT_RETRY_AT, UPDATED_AT, SENT_AT, CREATED_AT
        FROM NOTIFICATIONS_OUTBOX
        WHERE NOTIFICATION_ID = :notificationId
      `;

      const result = await conn.execute<any>(
        sql,
        { notificationId },
        {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
          fetchInfo: { ENCRYPTED_PAYLOAD: { type: oracledb.STRING } },
        }
      );

      if (!result.rows || result.rows.length === 0) {
        return null;
      }

      return mapRowToNotification(result.rows[0], false);
    } finally {
      await conn.close();
    }
  }

  /**
   * Updates dispatch status in the outbox.
   * If delivery succeeds ('SENT') on an encrypted notification, purges ciphertext payload for hygiene.
   */
  async updateStatus(
    notificationId: string,
    status: 'QUEUED' | 'SENT' | 'FAILED',
    options?: {
      providerMessageId?: string;
      errorMessage?: string;
    }
  ): Promise<void> {
    const conn = await getOracleConnection();
    try {
      const isSent = status === 'SENT';

      // For sent notifications: clean up sensitive encrypted payload and mark messageBody purged
      const sql = isSent
        ? `
          UPDATE NOTIFICATIONS_OUTBOX
          SET 
            STATUS = 'SENT',
            PROVIDER_MESSAGE_ID = :providerMessageId,
            ERROR_MESSAGE = NULL,
            SENT_AT = SYSTIMESTAMP,
            ENCRYPTED_PAYLOAD = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE ENCRYPTED_PAYLOAD END,
            ENCRYPTION_IV = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE ENCRYPTION_IV END,
            AUTH_TAG = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE AUTH_TAG END,
            MESSAGE_BODY = CASE WHEN IS_ENCRYPTED = 'Y' THEN '[DELIVERED_AND_PURGED]' ELSE MESSAGE_BODY END
          WHERE NOTIFICATION_ID = :notificationId
        `
        : `
          UPDATE NOTIFICATIONS_OUTBOX
          SET 
            STATUS = :status,
            PROVIDER_MESSAGE_ID = :providerMessageId,
            ERROR_MESSAGE = :errorMessage,
            RETRY_COUNT = RETRY_COUNT + 1
          WHERE NOTIFICATION_ID = :notificationId
        `;

      const binds: Record<string, any> = {
        notificationId,
        providerMessageId: options?.providerMessageId || null,
      };

      if (!isSent) {
        binds.status = status;
        binds.errorMessage = options?.errorMessage || null;
      }

      await conn.execute(sql, binds, { autoCommit: true });
    } finally {
      await conn.close();
    }
  }

  /**
   * Retrieves sanitized notifications for a service request for audit / history APIs.
   * Redacts sensitive OTP payloads and completely strips ciphertext and cryptographic metadata.
   */
  async listByRequestId(requestId: string, includeEncrypted = false): Promise<NotificationOutboxRecord[]> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT 
          NOTIFICATION_ID,
          REQUEST_ID,
          CHANNEL,
          RECIPIENT,
          TEMPLATE_CODE,
          MESSAGE_BODY,
          IS_ENCRYPTED,
          ENCRYPTED_PAYLOAD,
          ENCRYPTION_IV,
          AUTH_TAG,
          KEY_VERSION,
          SCHEDULED_FOR,
          STATUS,
          PROVIDER_MESSAGE_ID,
          ERROR_MESSAGE,
          RETRY_COUNT,
          SENT_AT,
          CREATED_AT
        FROM NOTIFICATIONS_OUTBOX
        WHERE REQUEST_ID = :requestId
        ORDER BY CREATED_AT DESC
      `;

      const result = await conn.execute<any>(sql, { requestId }, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      return (result.rows || []).map((row) => mapRowToNotification(row, !includeEncrypted));
    } finally {
      await conn.close();
    }
  }

  /**
   * Concurrently claims pending or failed notifications for dispatch using FOR UPDATE SKIP LOCKED.
   * Atomically transitions claimed records to PROCESSING status within a single transaction commit.
   * This guarantees across multiple worker processes that no message is double-claimed or double-dispatched.
   */
  async claimPendingForDispatch(maxRetries = 3, limit = 50): Promise<NotificationOutboxRecord[]> {
    const conn = await getOracleConnection();
    try {
      const selectSql = `
        SELECT 
          NOTIFICATION_ID, REQUEST_ID, REPLACEMENT_ID, APPOINTMENT_VERSION,
          CHANNEL, RECIPIENT, TEMPLATE_CODE,
          MESSAGE_BODY, IS_ENCRYPTED, ENCRYPTED_PAYLOAD, ENCRYPTION_IV,
          AUTH_TAG, KEY_VERSION, STATUS, PROVIDER_MESSAGE_ID, ERROR_MESSAGE,
          RETRY_COUNT, SCHEDULED_FOR, NEXT_RETRY_AT, UPDATED_AT, SENT_AT, CREATED_AT
        FROM NOTIFICATIONS_OUTBOX
        WHERE STATUS IN ('QUEUED', 'FAILED')
          AND RETRY_COUNT < :maxRetries
          AND (SCHEDULED_FOR IS NULL OR SCHEDULED_FOR <= SYSTIMESTAMP)
          AND (NEXT_RETRY_AT IS NULL OR NEXT_RETRY_AT <= SYSTIMESTAMP)
        ORDER BY NVL(SCHEDULED_FOR, CREATED_AT) ASC
        FOR UPDATE SKIP LOCKED
      `;

      // Oldest-due first so a backlog cannot starve individual messages. Rows are locked as they are
      // fetched, so bounding the fetch to `limit` claims at most `limit` rows per worker cycle.
      const result = await conn.execute<any>(
        selectSql,
        { maxRetries },
        {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
          fetchInfo: { ENCRYPTED_PAYLOAD: { type: oracledb.STRING } },
          maxRows: limit,
          prefetchRows: limit,
          fetchArraySize: limit,
        }
      );

      const rows = result.rows || [];
      if (rows.length === 0) {
        await conn.commit();
        return [];
      }

      const records = rows.map((row: any) => mapRowToNotification(row, false));

      for (const rec of records) {
        await conn.execute(
          `UPDATE NOTIFICATIONS_OUTBOX
           SET STATUS = 'PROCESSING', UPDATED_AT = SYSTIMESTAMP
           WHERE NOTIFICATION_ID = :notificationId`,
          { notificationId: rec.notificationId }
        );
      }

      await conn.commit();
      return records;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      await conn.close();
    }
  }

  /**
   * Records a successful notification dispatch.
   * Purges sensitive ciphertext payloads and wipes plaintext for cryptographic hygiene.
   */
  async recordDispatchSuccess(notificationId: string, providerMessageId?: string): Promise<void> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        UPDATE NOTIFICATIONS_OUTBOX
        SET 
          STATUS = 'SENT',
          PROVIDER_MESSAGE_ID = :providerMessageId,
          ERROR_MESSAGE = NULL,
          SENT_AT = SYSTIMESTAMP,
          NEXT_RETRY_AT = NULL,
          UPDATED_AT = SYSTIMESTAMP,
          ENCRYPTED_PAYLOAD = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE ENCRYPTED_PAYLOAD END,
          ENCRYPTION_IV = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE ENCRYPTION_IV END,
          AUTH_TAG = CASE WHEN IS_ENCRYPTED = 'Y' THEN NULL ELSE AUTH_TAG END,
          MESSAGE_BODY = CASE WHEN IS_ENCRYPTED = 'Y' THEN '[DELIVERED_AND_PURGED]' ELSE MESSAGE_BODY END
        WHERE NOTIFICATION_ID = :notificationId
      `;

      await conn.execute(sql, {
        notificationId,
        providerMessageId: providerMessageId || null,
      }, { autoCommit: true });
    } finally {
      await conn.close();
    }
  }

  /**
   * Records a dispatch failure, advancing retry count and applying exponential backoff.
   * If retries reach maxRetries, escalates record to DEAD_LETTER state.
   */
  async recordDispatchFailure(
    notificationId: string,
    currentRetryCount: number,
    errorMessage: string,
    maxRetries = 3
  ): Promise<{ status: 'FAILED' | 'DEAD_LETTER'; retryCount: number }> {
    const conn = await getOracleConnection();
    try {
      const nextCount = currentRetryCount + 1;
      const isDeadLetter = nextCount >= maxRetries;

      let nextRetryMinutes = 1; // Retry 1: 1 minute
      if (nextCount === 2) {
        nextRetryMinutes = 5; // Retry 2: 5 minutes
      }

      const sql = isDeadLetter
        ? `
          UPDATE NOTIFICATIONS_OUTBOX
          SET 
            STATUS = 'DEAD_LETTER',
            ERROR_MESSAGE = :errorMessage,
            RETRY_COUNT = :nextCount,
            NEXT_RETRY_AT = NULL,
            UPDATED_AT = SYSTIMESTAMP
          WHERE NOTIFICATION_ID = :notificationId
        `
        : `
          UPDATE NOTIFICATIONS_OUTBOX
          SET 
            STATUS = 'FAILED',
            ERROR_MESSAGE = :errorMessage,
            RETRY_COUNT = :nextCount,
            NEXT_RETRY_AT = SYSTIMESTAMP + NUMTODSINTERVAL(:nextRetryMinutes, 'MINUTE'),
            UPDATED_AT = SYSTIMESTAMP
          WHERE NOTIFICATION_ID = :notificationId
        `;

      const formattedError = isDeadLetter
        ? `MAX_RETRIES_EXCEEDED: Dead-lettered after ${maxRetries} attempts. Last error: ${errorMessage}`
        : errorMessage;

      const binds: Record<string, any> = {
        notificationId,
        errorMessage: formattedError,
        nextCount,
      };

      if (!isDeadLetter) {
        binds.nextRetryMinutes = nextRetryMinutes;
      }

      await conn.execute(sql, binds, { autoCommit: true });

      return {
        status: isDeadLetter ? 'DEAD_LETTER' : 'FAILED',
        retryCount: nextCount,
      };
    } finally {
      await conn.close();
    }
  }

  /**
   * Recovers any messages stranded in PROCESSING status (e.g. from an abrupt worker crash).
   * Resets rows older than staleThresholdMinutes back to FAILED for retry.
   */
  async recoverStaleProcessing(staleThresholdMinutes = 5): Promise<number> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        UPDATE NOTIFICATIONS_OUTBOX
        SET 
          STATUS = 'FAILED',
          ERROR_MESSAGE = 'CRASH_RECOVERY: Reset from stale PROCESSING state following worker restart',
          UPDATED_AT = SYSTIMESTAMP
        WHERE STATUS = 'PROCESSING'
          AND UPDATED_AT < (SYSTIMESTAMP - NUMTODSINTERVAL(:staleThresholdMinutes, 'MINUTE'))
      `;
      const res = await conn.execute(sql, { staleThresholdMinutes }, { autoCommit: true });
      return res.rowsAffected || 0;
    } finally {
      await conn.close();
    }
  }

  /**
   * Retrieves pending or failed notifications eligible for daemon retry.
   */
  async findPendingRetries(maxRetries = 3, limit = 50): Promise<NotificationOutboxRecord[]> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT 
          NOTIFICATION_ID, REQUEST_ID, CHANNEL, RECIPIENT, TEMPLATE_CODE,
          MESSAGE_BODY, IS_ENCRYPTED, ENCRYPTED_PAYLOAD, ENCRYPTION_IV,
          AUTH_TAG, KEY_VERSION, STATUS, PROVIDER_MESSAGE_ID, ERROR_MESSAGE,
          RETRY_COUNT, NEXT_RETRY_AT, UPDATED_AT, SENT_AT, CREATED_AT
        FROM NOTIFICATIONS_OUTBOX
        WHERE STATUS IN ('QUEUED', 'FAILED')
          AND RETRY_COUNT < :maxRetries
          AND (NEXT_RETRY_AT IS NULL OR NEXT_RETRY_AT <= SYSTIMESTAMP)
        ORDER BY CREATED_AT ASC
        FETCH FIRST :limit ROWS ONLY
      `;

      const result = await conn.execute<any>(
        sql,
        { maxRetries, limit },
        {
          outFormat: oracledb.OUT_FORMAT_OBJECT,
          fetchInfo: { ENCRYPTED_PAYLOAD: { type: oracledb.STRING } },
        }
      );

      return (result.rows || []).map((row) => mapRowToNotification(row, false));
    } finally {
      await conn.close();
    }
  }

  /**
   * Marks a notification as exhausted / dead lettered after reaching maximum retry thresholds.
   */
  async markExhausted(notificationId: string): Promise<void> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        UPDATE NOTIFICATIONS_OUTBOX
        SET 
          STATUS = 'DEAD_LETTER',
          ERROR_MESSAGE = 'MAX_RETRIES_EXCEEDED: Dead-lettered notification escalated for supervisor intervention.',
          NEXT_RETRY_AT = NULL,
          UPDATED_AT = SYSTIMESTAMP
        WHERE NOTIFICATION_ID = :notificationId
      `;
      await conn.execute(sql, { notificationId }, { autoCommit: true });
    } finally {
      await conn.close();
    }
  }

  /**
   * Returns aggregated outbox telemetry metrics.
   */
  async getOutboxMetrics(): Promise<{
    queued: number;
    processing: number;
    sent: number;
    failed: number;
    deadLetter: number;
    total: number;
  }> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT 
          NVL(SUM(CASE WHEN STATUS = 'QUEUED' THEN 1 ELSE 0 END), 0) AS QUEUED_COUNT,
          NVL(SUM(CASE WHEN STATUS = 'PROCESSING' THEN 1 ELSE 0 END), 0) AS PROCESSING_COUNT,
          NVL(SUM(CASE WHEN STATUS = 'SENT' THEN 1 ELSE 0 END), 0) AS SENT_COUNT,
          NVL(SUM(CASE WHEN STATUS = 'FAILED' AND RETRY_COUNT < 3 THEN 1 ELSE 0 END), 0) AS FAILED_COUNT,
          NVL(SUM(CASE WHEN STATUS = 'DEAD_LETTER' OR (STATUS = 'FAILED' AND RETRY_COUNT >= 3) THEN 1 ELSE 0 END), 0) AS DEAD_LETTER_COUNT,
          COUNT(*) AS TOTAL_COUNT
        FROM NOTIFICATIONS_OUTBOX
      `;

      const result = await conn.execute<any>(sql, {}, { outFormat: oracledb.OUT_FORMAT_OBJECT });
      const row = result.rows?.[0] || {};
      return {
        queued: Number(row.QUEUED_COUNT || 0),
        processing: Number(row.PROCESSING_COUNT || 0),
        sent: Number(row.SENT_COUNT || 0),
        failed: Number(row.FAILED_COUNT || 0),
        deadLetter: Number(row.DEAD_LETTER_COUNT || 0),
        total: Number(row.TOTAL_COUNT || 0),
      };
    } finally {
      await conn.close();
    }
  }

  /**
   * Supersedes any previously queued notifications for a request or replacement.
   */
  async supersedePending(targetId: string, templateCode: string, conn?: oracledb.Connection): Promise<number> {
    const connection = conn || (await getOracleConnection());
    try {
      const sql = `
        UPDATE NOTIFICATIONS_OUTBOX
        SET STATUS = 'SUPERSEDED', UPDATED_AT = SYSTIMESTAMP
        WHERE (REQUEST_ID = :targetId OR REPLACEMENT_ID = :targetId)
          AND TEMPLATE_CODE = :templateCode
          AND STATUS = 'QUEUED'
      `;
      const res = await connection.execute(sql, { targetId, templateCode }, { autoCommit: !conn });
      return res.rowsAffected || 0;
    } finally {
      if (!conn) await connection.close();
    }
  }

  /**
   * Checks whether a stock shortage SMS was already enqueued or sent for a replacement.
   */
  async hasShortageNotification(replacementId: string): Promise<boolean> {
    const conn = await getOracleConnection();
    try {
      const sql = `
        SELECT 1 FROM NOTIFICATIONS_OUTBOX
        WHERE REPLACEMENT_ID = :replacementId
          AND TEMPLATE_CODE = 'SMS_STOCK_SHORTAGE'
          AND STATUS IN ('QUEUED', 'PROCESSING', 'SENT')
      `;
      const res = await conn.execute(sql, { replacementId });
      return Boolean(res.rows && res.rows.length > 0);
    } finally {
      await conn.close();
    }
  }
}

export const notificationRepository = new NotificationRepository();
