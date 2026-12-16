import { useState } from 'react';
import { Check } from 'lucide-react';
import type { StoreSettings } from '@shared/types';
import { api } from '@/lib/api';

interface SettingsPanelProps {
  settings: StoreSettings;
  onUpdated: (next: StoreSettings) => void;
}

export function SettingsPanel({ settings, onUpdated }: SettingsPanelProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const res = await api.adminUpdateSettings(form);
      onUpdated(res.settings);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3.5 text-[13px]"
    >
      <div>
        <h3 className="text-[15px] font-semibold">Контакты Instagram, Telegram и бутика</h3>
        <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
          Замените демо-заглушки на ваши реальные аккаунты — они сразу обновятся на всей витрине.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Instagram</label>
          <input
            value={form.instagramHandle}
            onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Telegram менеджера</label>
          <input
            value={form.telegramManager}
            onChange={(e) => setForm({ ...form, telegramManager: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Телефон</label>
        <input
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums"
        />
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Адрес (RU)</label>
          <input
            value={form.addressRu}
            onChange={(e) => setForm({ ...form, addressRu: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Адрес (UZ)</label>
          <input
            value={form.addressUz}
            onChange={(e) => setForm({ ...form, addressUz: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Курьер Ташкент (UZS)</label>
          <input
            type="number"
            min={0}
            step={1000}
            value={form.tashkentDeliveryUzs}
            onChange={(e) => setForm({ ...form, tashkentDeliveryUzs: Number(e.target.value) || 0 })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Бесплатно от (UZS)</label>
          <input
            type="number"
            min={0}
            step={10000}
            value={form.freeDeliveryFromUzs}
            onChange={(e) => setForm({ ...form, freeDeliveryFromUzs: Number(e.target.value) || 0 })}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-semibold text-white transition-colors ${
          saved ? 'bg-[var(--accent-sage)]' : 'bg-[var(--ink-primary)]'
        }`}
      >
        {saved ? (
          <>
            <Check className="h-4 w-4" /> Сохранено
          </>
        ) : saving ? (
          'Сохранение...'
        ) : (
          'Сохранить настройки'
        )}
      </button>
    </form>
  );
}
