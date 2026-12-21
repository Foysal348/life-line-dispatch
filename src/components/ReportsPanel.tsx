import { useEffect, useState } from 'react';
import { Bot, Download, FileText, Printer, Send, WandSparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Incident } from '../engines/allocation';
import { extractIncidentLocally, type LocalIncidentDraft } from '../engines/incident-intake';
import { communitySectorId } from '../engines/communities';
import { displayUpazila } from '../i18n/placeNames';
import { downloadText, toCsv } from '../utils/export';
import { Badge, Section } from './UI';
import { useT } from '../i18n/useTranslation';
import type { MessageKey } from '../i18n/messages';

const activityKeys: Record<string, MessageKey> = {
  'Simulation initialized': 'simulation', 'Scenario updated': 'scenario', 'Road reopened': 'reopenRoad', 'Road closed': 'closeRoad',
  'Hospital status changed': 'publicFacilityStatus', Undo: 'undo', Redo: 'redo', 'Scenario reset': 'reset',
  'Resource assigned': 'assign', 'Assignment departed': 'departed', 'Assignment arrived': 'arrived', 'Assignment resolved': 'resolved',
  'Assignment cancelled': 'cancelled', 'Incident created': 'createIncident', 'Incident verified': 'verify',
  'Community contact verified': 'contactVerified', 'Snapshot imported': 'importSnapshot', 'Manual river observation added': 'addObservation',
  'Historical replay step changed': 'historicalReplay', 'Vehicle profile changed': 'vehicleProfile', 'Repair plan applied': 'apply',
};

type IntakeDraft = Omit<LocalIncidentDraft, 'source'> & { source: 'local-parser' | 'ai-assisted' };
type Availability = 'checking' | 'available' | 'unavailable';

export function ReportsPanel() {
  const { network, incidents, activity, access, scenario, addIncident, online, language } = useAppStore();
  const t = useT();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [areaId, setAreaId] = useState('');
  const [urgency, setUrgency] = useState(3);
  const [capability, setCapability] = useState('verification');
  const [draft, setDraft] = useState<IntakeDraft | null>(null);
  const [status, setStatus] = useState('');
  const [formError, setFormError] = useState('');
  const [availability, setAvailability] = useState<Availability>('checking');
  const selectedArea = network?.areas.find((area) => area.id === areaId) ?? null;

  useEffect(() => {
    if (!online) { setAvailability('unavailable'); return; }
    let current = true;
    fetch('/api/incident-intake', { headers: { Accept: 'application/json' } }).then(async (response) => {
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Unavailable');
      const result = await response.json();
      if (current) setAvailability(result.available === true ? 'available' : 'unavailable');
    }).catch(() => { if (current) setAvailability('unavailable'); });
    return () => { current = false; };
  }, [online]);

  useEffect(() => {
    if (![t('incidentCreated'), t('localDraftReceived'), t('aiReceived')].includes(status)) return;
    const timeout = setTimeout(() => setStatus(''), 5000);
    return () => clearTimeout(timeout);
  }, [status, language]);

  const localMatches = (targetAreaId: string | null, value: string) => {
    if (!targetAreaId) return [];
    const words = new Set(value.toLowerCase().split(/\W+/).filter(Boolean));
    return incidents.filter((incident) => {
      const other = new Set(incident.title.toLowerCase().split(/\W+/).filter(Boolean));
      const overlap = [...words].filter((word) => other.has(word)).length;
      return incident.areaId === targetAreaId && overlap >= 2;
    });
  };
  const withLocalReview = (parsed: IntakeDraft): IntakeDraft => {
    const matches = localMatches(parsed.areaId, text);
    const closed = /\b(closed|blocked|cut off)\b/i.test(text);
    const open = /\b(open|reopened|passable)\b/i.test(text);
    const contradictions = incidents.filter((incident) => incident.areaId === parsed.areaId && ((closed && /\b(open|reopened|passable)\b/i.test(incident.title)) || (open && /\b(closed|blocked|cut off)\b/i.test(incident.title))));
    return { ...parsed, duplicateCandidateIds: matches.map((item) => item.id), contradictoryCandidateIds: contradictions.map((item) => item.id) };
  };
  const parseLocally = () => {
    if (!network || !text.trim()) { setFormError(t('enterReport')); return; }
    const parsed = withLocalReview(extractIncidentLocally(network, text));
    setDraft(parsed); setAreaId(parsed.areaId ?? ''); setCapability(parsed.requiredCapabilities[0]);
    setStatus(t('localDraftReceived')); setFormError('');
  };
  const analyze = async () => {
    if (!network || !text.trim()) { setFormError(t('enterReport')); return; }
    if (availability !== 'available') { setStatus(t('aiServiceUnavailable')); return; }
    setStatus(t('requestingDraft')); setFormError('');
    try {
      const response = await fetch('/api/incident-intake', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ text, language: 'auto' }) });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('AI endpoint unavailable');
      const ai = await response.json();
      const local = extractIncidentLocally(network, text);
      setDraft(withLocalReview({ ...local, ...ai, source: 'ai-assisted' }));
      setAreaId(local.areaId ?? ''); setStatus(t('aiReceived'));
    } catch {
      setAvailability('unavailable'); setDraft(null); setStatus(t('aiServiceUnavailable'));
    }
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) { setFormError(t('titleRequired')); return; }
    if (!text.trim()) { setFormError(t('enterReport')); return; }
    if (!selectedArea) { setFormError(t('locationRequired')); return; }
    const incident: Incident = {
      id: crypto.randomUUID(), title: title.trim(), areaId: selectedArea.id, junction: selectedArea.junction,
      population: selectedArea.population, urgency: urgency as Incident['urgency'], createdAt: new Date().toISOString(),
      previousAssistance: false, requiredCapabilities: draft?.requiredCapabilities ?? [capability], status: 'draft', verified: false,
      source: draft?.source ?? 'manual', reportedPeople: draft?.reportedPeople ?? undefined,
      locationLabel: draft?.locationCandidate ?? selectedArea.upazila, damage: draft?.damage,
    };
    addIncident(incident); setTitle(''); setText(''); setAreaId(''); setDraft(null); setStatus(t('incidentCreated')); setFormError('');
  };
  const exportReport = () => {
    const rows = (access?.areas ?? []).map((item) => {
      const area = network?.areas.find((candidate) => candidate.id === item.areaId);
      return { [t('fullH3')]: item.areaId, [t('upazila')]: area?.upazila, [t('population')]: area?.population, [t('verificationRequired')]: item.status, [t('networkDistance', { vehicle: scenario.vehicle })]: item.distanceM, [t('hospital')]: item.hospitalId, [t('scenario')]: scenario.name, [t('dataConfidence')]: t('simulation') };
    });
    downloadText('life-line-access.csv', toCsv(rows), 'text/csv;charset=utf-8');
  };
  const incidentTitle = (id: string) => incidents.find((incident) => incident.id === id)?.title ?? id;
  return <>
    <div className="panel-intro"><h1>{t('reportsTitle')}</h1><p>{t('reportsIntro')}</p></div>
    <Section title={t('incidentIntake')} description={t('incidentIntakeDesc')}>
      <form className="incident-form" onSubmit={submit} noValidate>
        <label className="field">{t('shortTitle')}<input value={title} onChange={(event) => { setTitle(event.target.value); setFormError(''); }} required maxLength={160} aria-invalid={Boolean(formError) && !title.trim()} /></label>
        <label className="field">{t('fieldReport')}<textarea value={text} onChange={(event) => { setText(event.target.value); setFormError(''); }} rows={4} placeholder={t('fieldReportPlaceholder')} required aria-invalid={Boolean(formError) && !text.trim()} /></label>
        <label className="field">{t('populationArea')}<select value={areaId} onChange={(event) => setAreaId(event.target.value)} required><option value="">{t('selectArea')}</option>{network?.areas.map((area) => <option value={area.id} key={area.id}>{displayUpazila(area.upazila, t)} — {communitySectorId(area.id)}</option>)}</select></label>
        <div className="form-row"><label className="field">{t('urgency')}<select value={urgency} onChange={(event) => setUrgency(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></label><label className="field">{t('requiredCapability')}<select value={capability} onChange={(event) => setCapability(event.target.value)}><option value="verification">{t('verification')}</option><option value="medical">{t('medical')}</option><option value="medical-transport">{t('medicalTransport')}</option><option value="water-rescue">{t('waterRescue')}</option><option value="relief">{t('relief')}</option><option value="repair">{t('engineeringRepair')}</option></select></label></div>
        {formError && <div className="error-box" role="alert">{formError}</div>}
        <div className="button-grid"><button className="button secondary" type="button" onClick={parseLocally}><WandSparkles size={15} />{t('localParse')}</button><button className="button secondary" type="button" disabled={!online || availability !== 'available'} title={online ? availability === 'available' ? t('aiDraft') : t('aiServiceUnavailable') : t('aiConnectivity')} onClick={() => void analyze()}><Bot size={15} />{t('aiDraft')}</button><button className="button primary" type="submit"><Send size={15} />{t('createIncident')}</button></div>
      </form>
      {availability === 'unavailable' && online && <div className="info-box" role="status">{t('aiServiceUnavailable')}</div>}
      {status && <div className="info-box" role="status">{status}</div>}
      {draft && <div className="ai-draft"><div><Bot size={17} /><strong>{t('humanReview')}</strong><Badge tone="info">{t(draft.source === 'ai-assisted' ? 'aiAssisted' : 'localParser')}</Badge></div><p>{draft.summary}</p><dl><dt>{t('locationCandidate')}</dt><dd>{draft.locationCandidate ?? t('missing')}</dd><dt>{t('eventTime')}</dt><dd>{draft.eventTime ?? t('missing')}</dd><dt>{t('reportedPeople')}</dt><dd>{draft.reportedPeople ?? t('missing')}</dd><dt>{t('damage')}</dt><dd>{draft.damage.length ? draft.damage.join(', ') : t('noneIdentified')}</dd><dt>{t('missingInformation')}</dt><dd>{draft.missingFields.length ? draft.missingFields.map((key) => t(key === 'location-required' ? 'locationRequired' : 'eventTimeConfirmation')).join(', ') : t('noneIdentified')}</dd><dt>{t('duplicateCandidates')}</dt><dd>{draft.duplicateCandidateIds.map(incidentTitle).join(', ') || t('noneIdentified')}</dd><dt>{t('contradictionCandidates')}</dt><dd>{draft.contradictoryCandidateIds.map(incidentTitle).join(', ') || t('noneIdentified')}</dd></dl></div>}
    </Section>
    <Section title={t('situationReport')} description={t('situationReportDesc')}>
      <div className="button-grid"><button className="button primary" onClick={exportReport} disabled={!access} title={!access ? t('calculatingAccess') : undefined}><Download size={15} />{t('accessCsv')}</button><button className="button secondary" onClick={() => window.print()}><Printer size={15} />{t('print')}</button><button className="button secondary" onClick={() => downloadText('life-line-activity.csv', toCsv(activity.map((item) => ({ ...item }))), 'text/csv')}><FileText size={15} />{t('activityCsv')}</button></div>
      <div className="print-report"><img className="print-logo" src="/brand/logo-horizontal.svg" alt="Life Line Dispatch" /><h2>{t('appName')} — {t('situationReport')}</h2><p>{t('generated')}: {new Date().toISOString()}</p><p>{t('scenario')}: {scenario.name} ({scenario.mode})</p><p>{t('estimatedReachable')}: {access?.summary.reachablePopulation.toLocaleString(language === 'bn' ? 'bn-BD' : 'en-US') ?? t('calculating')}</p><p>{t('newlyDisconnected')}: {access?.summary.newlyDisconnectedPopulation.toLocaleString(language === 'bn' ? 'bn-BD' : 'en-US') ?? t('calculating')}</p><h3>{t('limitationsFollowup')}</h3><ul><li>{t('reportLimit1')}</li><li>{t('reportLimit2')}</li><li>{t('reportLimit3')}</li><li>{t('reportLimit4')}</li></ul></div>
    </Section>
    <Section title={t('activityHistory', { count: activity.length })}><div className="activity-list">{activity.map((item) => <div key={item.id}><Badge>{activityKeys[item.action] ? t(activityKeys[item.action]) : item.action}</Badge><span>{item.detail}</span><time>{new Date(item.timestamp).toLocaleString(language === 'bn' ? 'bn-BD' : 'en-GB')}</time></div>)}</div></Section>
  </>;
}
