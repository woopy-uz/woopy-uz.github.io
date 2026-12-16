import type { DatabaseSync } from 'node:sqlite';

export type SecurityEventType =
  | 'login_success'
  | 'login_failed'
  | 'login_locked'
  | 'totp_failed'
  | 'admin_probe'
  | 'password_changed'
  | 'logout'
  | 'sessions_revoked'
  | 'csrf_blocked'
  | 'rate_limited'
  | 'upload_rejected'
  | 'bot_blocked';

export type SecuritySeverity = 'info' | 'warn' | 'critical';

export interface SecurityEvent {
  id: number;
  eventType: SecurityEventType;
  severity: SecuritySeverity;
  ip: string;
  details: string;
  createdAt: string;
}

export class SecurityAuditLogger {
  constructor(private readonly db: DatabaseSync) {}

  log(eventType: SecurityEventType, severity: SecuritySeverity, ip: string, details: string): void {
    try {
      this.db
        .prepare(
          'INSERT INTO security_events (event_type, severity, ip, details) VALUES (?, ?, ?, ?)',
        )
        .run(eventType, severity, ip.slice(0, 64), details.slice(0, 300));
    } catch {
      // Never crash request pipeline if audit logging fails
    }
  }

  listRecent(limit = 40): SecurityEvent[] {
    const rows = this.db
      .prepare(
        `SELECT id, event_type, severity, ip, details, created_at
         FROM security_events
         ORDER BY id DESC
         LIMIT ?`,
      )
      .all(Math.min(100, Math.max(1, limit))) as Array<{
      id: number;
      event_type: SecurityEventType;
      severity: SecuritySeverity;
      ip: string;
      details: string;
      created_at: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      eventType: r.event_type,
      severity: r.severity,
      ip: r.ip,
      details: r.details,
      createdAt: r.created_at,
    }));
  }

  getSummary(): {
    activeSessions: number;
    blockedLast24h: number;
    failedLoginsLast24h: number;
  } {
    const active = this.db
      .prepare(
        "SELECT COUNT(*) as c FROM admin_sessions WHERE revoked_at IS NULL AND expires_at > datetime('now')",
      )
      .get() as { c: number };
    const blocked = this.db
      .prepare(
        "SELECT COUNT(*) as c FROM security_events WHERE severity IN ('warn', 'critical') AND created_at > datetime('now', '-1 day')",
      )
      .get() as { c: number };
    const failedLogins = this.db
      .prepare(
        "SELECT COUNT(*) as c FROM security_events WHERE event_type IN ('login_failed', 'login_locked') AND created_at > datetime('now', '-1 day')",
      )
      .get() as { c: number };

    return {
      activeSessions: active.c,
      blockedLast24h: blocked.c,
      failedLoginsLast24h: failedLogins.c,
    };
  }
}
