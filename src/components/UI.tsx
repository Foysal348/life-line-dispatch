import type { ReactNode } from 'react';
import { translate, type Language } from '../i18n/messages';

function currentLanguage(): Language { return typeof document !== 'undefined' && document.documentElement.lang === 'bn' ? 'bn' : 'en'; }

export function Metric({ label, value, detail, tone = 'default' }: { label: string; value: string; detail?: string; tone?: 'default' | 'danger' | 'warning' | 'success' }) {
  return <div className={`metric metric-${tone}`}><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'danger' | 'warning' | 'success' | 'info' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Section({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <section className="panel-section"><div className="section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>{children}</section>;
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><strong>{title}</strong><p>{detail}</p></div>;
}

export function formatNumber(value: number): string { return Math.round(value).toLocaleString(currentLanguage() === 'bn' ? 'bn-BD' : 'en-US'); }
export function formatDistance(metres: number | null): string { return metres === null ? translate(currentLanguage(), 'unknown') : metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres)} m`; }
