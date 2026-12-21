import { useEffect, useState } from 'react';
import { AlertTriangle, Database, FileCheck2 } from 'lucide-react';
import { Badge, Section, formatNumber } from './UI';
import { useT } from '../i18n/useTranslation';
import { appPath } from '../data/paths';
import type { MessageKey } from '../i18n/messages';

const auditKeys: Record<string, MessageKey> = { junctions: 'junctions', roads: 'roads', motorRoads: 'motorRoads', bridges: 'bridges', hospitals: 'hospitals', areas: 'areas', population: 'population', noRoadAreas: 'noRoadAreas', noRoadPopulation: 'noRoadPopulation' };
const qualityKeys: Record<string, MessageKey> = { selfLoops: 'selfLoops', zeroLengths: 'zeroLengths', duplicateGeometryPairs: 'duplicateGeometryPairs', roadKinds: 'roadKinds', directedAttributesAvailable: 'directedAttributes', speedAttributesAvailable: 'speedAttributes', currentOperationalStatusAvailable: 'currentOperational', unionBoundariesAvailable: 'unionBoundaries' };

interface Audit {
  sourceSha256: string;
  counts: Record<string, number>;
  quality: Record<string, number | boolean | Record<string, number>>;
  historicalRoadModelCheck: { matchedReports: number; correct: number; model: string; rule: string; warning: string };
}

export function DataQualityPanel() {
  const t = useT();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { fetch(appPath('data/audit.json')).then((response) => { if (!response.ok) throw new Error('Audit unavailable'); return response.json(); }).then(setAudit).catch((reason) => setError(reason.message)); }, []);
  if (error) return <div className="error-box">{t('auditUnavailable')}: {error}</div>;
  if (!audit) return <div className="panel-loading">{t('loadingAudit')}</div>;
  return <>
    <div className="panel-intro"><h1>{t('qualityTitle')}</h1><p>{t('qualityIntro')}</p></div>
    <Section title={t('packageInventory')} action={<Badge tone="info">{t('schemaVersion')}</Badge>}><div className="audit-grid">{Object.entries(audit.counts).map(([key, value]) => <div key={key}><span>{auditKeys[key] ? t(auditKeys[key]) : key}</span><strong>{formatNumber(value)}</strong></div>)}</div><div className="hash-record"><FileCheck2 size={16} /><span>{t('sourceHash')}</span><code>{audit.sourceSha256}</code></div></Section>
    <Section title={t('knownQuality')}><div className="quality-list">{Object.entries(audit.quality).map(([key, value]) => <div key={key}><span>{qualityKeys[key] ? t(qualityKeys[key]) : key}</span><strong>{typeof value === 'object' ? `${Object.keys(value).length}` : typeof value === 'boolean' ? t(value ? 'yes' : 'no') : String(value)}</strong></div>)}</div><div className="limitation-note"><AlertTriangle size={16} /><p>{t('qualityWarning')}</p></div></Section>
    <Section title={t('historicalRoadCheck')}><div className="validation-callout"><Database size={20} /><div><strong>{t('matchedReports', { correct: audit.historicalRoadModelCheck.correct, total: audit.historicalRoadModelCheck.matchedReports })}</strong><p>{audit.historicalRoadModelCheck.model} · {t('anyPieceRule')}</p><small>{t('historicalSampleWarning')}</small></div></div></Section>
    <Section title={t('sourceRegister')}><ul className="source-list"><li>OpenStreetMap contributors / HOT — ODbL 1.0</li><li>Kontur Population 2026 — CC BY 4.0</li><li>UNOSAT FL20240825BGD — {t('licenseConflict')}</li><li>Copernicus DEM GLO-30 — {t('approximateTerrain')}</li><li>COD-AB Bangladesh — CC BY-IGO</li><li>DGHS Facility Registry — {t('registryTerms')}</li></ul><p>{t('sourceDocs')}</p></Section>
  </>;
}
