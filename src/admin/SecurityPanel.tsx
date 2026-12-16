import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { SecurityStatusDto } from '@shared/types';
import { api } from '@/lib/api';

const PROTECTION_LABELS: Record<string, string> = {
  hidden_admin_url: 'Скрытый секретный адрес админки (/admin заблокирован 404, ссылки на витрине нет)',
  login_password_auth: 'Вход по личному логину и scrypt-паролю (constant-time проверка)',
  totp_2fa: 'Двухфакторная защита 2FA (TOTP 6 цифр + защита от повторного использования кода)',
  csp_headers: 'Строгий CSP и OWASP HTTP-заголовки (XSS, Clickjacking, Sniffing)',
  csrf_double_submit: 'CSRF Double-Submit токен на всех изменениях в админке',
  same_origin_guard: 'Проверка Same-Origin / Sec-Fetch-Site для API',
  brute_force_lockout: 'Блокировка перебора логина и пароля (5 попыток / 15 мин)',
  order_rate_limit_honeypot: 'Антиспам заказов (лимит по IP + скрытая ловушка ботов)',
  revocable_sessions: 'Отзываемые 1-часовые сессии в SQLite + автоблокировка при простое 15 мин',
  magic_byte_upload_guard: 'Проверка magic-bytes изображений (блокировка поддельных файлов)',
  path_traversal_guard: 'Защита от path traversal и симлинков при раздаче файлов',
};

const EVENT_LABELS: Record<string, string> = {
  login_success: 'Успешный вход администратора',
  login_failed: 'Неверный пароль администратора',
  totp_failed: 'Неверный или повторный код 2FA',
  login_locked: 'Блокировка брутфорса (429)',
  admin_probe: 'Попытка зайти по скрытому /admin',
  password_changed: 'Смена пароля администратора',
  logout: 'Выход из системы',
  sessions_revoked: 'Сброс всех сессий',
  csrf_blocked: 'Заблокирован CSRF-запрос',
  rate_limited: 'Превышен лимит запросов',
  upload_rejected: 'Отклонён подозрительный файл',
  bot_blocked: 'Пойман бот (honeypot)',
};

interface SecurityPanelProps {
  status: SecurityStatusDto | null;
  onRefresh: () => void;
}

export function SecurityPanel({ status, onRefresh }: SecurityPanelProps) {
  const [revoking, setRevoking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showTotpKey, setShowTotpKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const handleRevokeAll = async () => {
    setRevoking(true);
    setNotice(null);
    try {
      const res = await api.adminRevokeAllSessions();
      setNotice(`Отозвано сессий: ${res.revoked}. Текущая сессия обновлена.`);
      onRefresh();
    } finally {
      setRevoking(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    setPwMessage(null);
    try {
      await api.adminChangePassword({
        currentPassword,
        newUsername: newUsername.trim() || undefined,
        totpCode: status?.totpEnabled ? totpCode : undefined,
        newPassword,
      });
      setCurrentPassword('');
      setNewUsername('');
      setTotpCode('');
      setNewPassword('');
      setPwMessage({ ok: true, text: 'Данные входа обновлены (scrypt-хеш), остальные сессии отозваны.' });
      onRefresh();
    } catch (err) {
      setPwMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'Не удалось изменить пароль',
      });
    } finally {
      setPwSaving(false);
    }
  };

  if (!status) {
    return (
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 text-center text-[13px] text-[var(--ink-muted)]">
        Загрузка данных безопасности...
      </div>
    );
  }

  return (
    <div className="space-y-3 text-[13px]">
      {/* Summary KPIs */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 text-center">
          <div className="text-[20px] font-bold text-[var(--accent-sage)] tabular-nums">
            {status.summary.activeSessions}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">Активных сессий</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 text-center">
          <div className="text-[20px] font-bold text-[var(--accent-gold)] tabular-nums">
            {status.summary.blockedLast24h}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">Угроз за 24ч</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 text-center">
          <div className="text-[20px] font-bold text-[var(--ink-primary)] tabular-nums">
            {status.sessionTtlMinutes}м
          </div>
          <div className="text-[11px] text-[var(--ink-muted)]">Срок сессии</div>
        </div>
      </div>

      {/* 2FA Setup Key Reveal (offline, never sent to external QR APIs) */}
      {status.totpEnabled && status.totpSetup && (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-[14px]">
              <KeyRound className="h-4 w-4 text-[var(--accent-gold)]" />
              Двухфакторная защита (2FA)
            </div>
            <button
              type="button"
              onClick={() => setShowTotpKey((v) => !v)}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-gold)]"
            >
              {showTotpKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showTotpKey ? 'Скрыть ключ' : 'Показать ключ'}
            </button>
          </div>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Добавьте этот секретный ключ вручную в Google Authenticator, Яндекс Ключ или 1Password (тип: по времени / TOTP, 30 сек).
          </p>
          {showTotpKey && (
            <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3 flex items-center justify-between gap-2">
              <code className="text-[12.5px] font-bold tracking-wider break-all text-[var(--ink-primary)]">
                {status.totpSetup.secret}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(status.totpSetup!.secret);
                    setCopiedKey(true);
                    window.setTimeout(() => setCopiedKey(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11.5px] font-semibold"
              >
                {copiedKey ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" /> Скопировано
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Копировать
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Password Rotation Form */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-2.5"
      >
        <div className="font-semibold text-[14px]">Сменить логин и пароль администратора</div>
        <div className="space-y-2">
          <input
            type="text"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            placeholder="Новый логин (необязательно, оставьте пустым чтобы не менять)"
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[13px]"
          />
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Текущий пароль"
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[13px]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Новый пароль (от 8 символов, буквы и цифры)"
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[13px]"
          />
          {status.totpEnabled && (
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Текущий 6-значный код 2FA"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[13px] tabular-nums"
            />
          )}
        </div>
        {pwMessage && (
          <p
            className={`text-[12px] font-medium ${
              pwMessage.ok ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-alert)]'
            }`}
          >
            {pwMessage.text}
          </p>
        )}
        <button
          type="submit"
          disabled={pwSaving}
          className="w-full rounded-xl bg-[var(--ink-primary)] py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60"
        >
          {pwSaving ? 'Обновление...' : 'Обновить пароль'}
        </button>
      </form>

      {/* Active Defense Layers */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-[14px]">
            <ShieldCheck className="h-4.5 w-4.5 text-[var(--accent-sage)]" />
            Активные уровни защиты
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-muted)]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Обновить
          </button>
        </div>

        <ul className="space-y-1.5 text-[12.5px]">
          {status.protections.map((key) => (
            <li key={key} className="flex items-start gap-2 text-[var(--ink-secondary)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent-sage)] shrink-0 mt-0.5" />
              <span>{PROTECTION_LABELS[key] ?? key}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            disabled={revoking}
            onClick={() => void handleRevokeAll()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent-alert)]/35 bg-[var(--accent-alert-soft)] py-2.5 text-[12.5px] font-semibold text-[var(--accent-alert)] disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {revoking ? 'Сброс сессий...' : 'Выйти на всех остальных устройствах'}
          </button>
          {notice && (
            <p className="mt-2 text-[12px] font-medium text-[var(--accent-sage)]">{notice}</p>
          )}
        </div>
      </div>

      {/* Live Security Audit Log */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-2.5">
        <div className="flex items-center gap-2 font-semibold text-[14px]">
          <ShieldAlert className="h-4 w-4 text-[var(--accent-gold)]" />
          Журнал событий безопасности
        </div>

        {status.events.length === 0 ? (
          <p className="text-[12.5px] text-[var(--ink-muted)]">Событий пока нет.</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] max-h-[320px] overflow-y-auto">
            {status.events.map((ev) => (
              <div key={ev.id} className="py-2 flex items-start justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-block h-2 w-2 rounded-full shrink-0 ${
                        ev.severity === 'critical'
                          ? 'bg-[var(--accent-alert)]'
                          : ev.severity === 'warn'
                            ? 'bg-[var(--accent-gold)]'
                            : 'bg-[var(--accent-sage)]'
                      }`}
                    />
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {EVENT_LABELS[ev.eventType] ?? ev.eventType}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] break-words">
                    {ev.details}
                  </div>
                </div>
                <div className="text-right shrink-0 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                  <div>{ev.ip}</div>
                  <div>{ev.createdAt.slice(11, 19)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
