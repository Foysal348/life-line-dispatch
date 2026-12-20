import { useState } from 'react';
import { Bot, Download, FileText, Printer, Send } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Incident } from '../engines/allocation';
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

interface AiDraft {
  summary: string;
  locationCandidate: string | null;
  eventTime: string | null;
  missingFields: string[];
  duplicateCandidateIds: string[];
  contradictoryCandidateIds: string[];
}

export function ReportsPanel() {
  const { network, incidents, activity, access, scenario, addIncident, online } = useAppStore();
  const t = useT();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [areaId, setAreaId] = useState('');
  const [urgency, setUrgency] = useState(3);
  const [capability, setCapability] = useState('verification');
  const [aiDraft, setAiDraft] = useState<AiDraft | null>(null);
  const [aiStatus, setAiStatus] = useState('');
  const selectedArea = network?.areas.find((area) => area.id === areaId) ?? network?.areas[0];
  const localMatches = (value: string) => {
    const words = new Set(value.toLowerCase().split(/\W+/).filter(Boolean));
    return incidents.filter((incident) => {
      const other = new Set(incident.title.toLowerCase().split(/\W+/).filter(Boolean));
      const overlap = [...words].filter((word) => other.has(word)).length;
      return incident.areaId === (selectedArea?.id ?? areaId) && overlap >= 2;
    });
  };
  const analyze = async () => {
    if (!text.trim()) { setAiStatus(t('enterReport')); return; }
    setAiStatus(t('requestingDraft'));
    try {
      const response = await fetch('/api/incident-intake', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, language: 'auto' }) });
      if (!response.ok) throw new Error('AI endpoint unavailable');
      const draft = await response.json() as AiDraft;
      setAiDraft(draft); setAiStatus(t('aiReceived'));
    } catch {
      const matches = localMatches(text);
      const closed = /\b(closed|blocked|cut off)\b/i.test(text);
      const open = /\b(open|reopened|passable)\b/i.test(text);
      const contradictions = incidents.filter((incident) => incident.areaId === selectedArea?.id && ((closed && /\b(open|reopened|passable)\b/i.test(incident.title)) || (open && /\b(closed|blocked|cut off)\b/i.test(incident.title))));
      setAiDraft({ summary: text, locationCandidate: selectedArea?.upazila ?? null, eventTime: null, missingFields: [t('eventTimeConfirmation')], duplicateCandidateIds: matches.map((item) => item.id), contradictoryCandidateIds: contradictions.map((item) => item.id) });
      setAiStatus(t('aiUnavailable'));
    }
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedArea || !title.trim()) return;
    const incident: Incident = {
      id: crypto.randomUUID(), title: title.trim(), areaId: selectedArea.id, junction: selectedArea.junction,
      population: selectedArea.population, urgency: urgency as Incident['urgency'], createdAt: new Date().toISOString(),
      previousAssistance: false, requiredCapabilities: [capability], status: 'draft', verified: false,
      source: aiDraft ? 'ai-reviewed' : 'manual',
    };
    addIncident(incident); setTitle(''); setText(''); setAiDraft(null); setAiStatus(t('incidentCreated'));
  };
  const exportReport = () => {
    const rows = (access?.areas ?? []).map((item) => {
      const area = network?.areas.find((candidate) => candidate.id === item.areaId);
      return { [t('fullH3')]: item.areaId, [t('upazila')]: area?.upazila, [t('population')]: area?.population, [t('verificationRequired')]: item.status, [t('networkDistance', { vehicle: scenario.vehicle })]: item.distanceM, [t('hospital')]: item.hospitalId, [t('scenario')]: scenario.name, [t('dataConfidence')]: t('simulation') };
    });
    downloadText('life-line-access.csv', toCsv(rows), 'text/csv;charset=utf-8');
  };
  return <>
    <div className="panel-intro"><h1>{t('reportsTitle')}</h1><p>{t('reportsIntro')}</p></div>
    <Section title={t('incidentIntake')} description={t('incidentIntakeDesc')}>
      <form className="incident-form" onSubmit={submit}>
        <label className="field">{t('shortTitle')}<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></label>
        <label className="field">{t('fieldReport')}<textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} placeholder={t('fieldReportPlaceholder')} /></label>
        <label className="field">{t('populationArea')}<select value={selectedArea?.id ?? ''} onChange={(event) => setAreaId(event.target.value)}>{network?.areas.map((area) => <option value={area.id} key={area.id}>{area.upazila} — {area.id}</option>)}</select></label>
        <div className="form-row"><label className="field">{t('urgency')}<select value={urgency} onChange={(event) => setUrgency(Number(event.target.value))}>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}</select></label><label className="field">{t('requiredCapability')}<select value={capability} onChange={(event) => setCapability(event.target.value)}><option value="verification">{t('verification')}</option><option value="medical">{t('medical')}</option><option value="medical-transport">{t('medicalTransport')}</option><option value="water-rescue">{t('waterRescue')}</option><option value="relief">{t('relief')}</option><option value="repair">{t('engineeringRepair')}</option></select></label></div>
        <div className="button-grid"><button className="button secondary" type="button" disabled={!online} title={online ? t('aiDraft') : t('aiConnectivity')} onClick={() => void analyze()}><Bot size={15} />{t('aiDraft')}</button><button className="button primary" type="submit"><Send size={15} />{t('createIncident')}</button></div>
      </form>
      {aiStatus && <div className="info-box">{aiStatus}</div>}
      {aiDraft && <div className="ai-draft"><div><Bot size={17} /><strong>{t('humanReview')}</strong></div><p>{aiDraft.summary}</p><dl><dt>{t('locationCandidate')}</dt><dd>{aiDraft.locationCandidate ?? t('missing')}</dd><dt>{t('eventTime')}</dt><dd>{aiDraft.eventTime ?? t('missing')}</dd><dt>{t('missingInformation')}</dt><dd>{aiDraft.missingFields.join(', ') || t('noneIdentified')}</dd><dt>{t('duplicateCandidates')}</dt><dd>{aiDraft.duplicateCandidateIds.join(', ') || t('noneIdentified')}</dd><dt>{t('contradictionCandidates')}</dt><dd>{aiDraft.contradictoryCandidateIds.join(', ') || t('noneIdentified')}</dd></dl></div>}
    </Section>
    <Section title={t('situationReport')} description={t('situationReportDesc')}>
      <div className="button-grid"><button className="button primary" onClick={exportReport} disabled={!access}><Download size={15} />{t('accessCsv')}</button><button className="button secondary" onClick={() => window.print()}><Printer size={15} />{t('print')}</button><button className="button secondary" onClick={() => downloadText('life-line-activity.csv', toCsv(activity.map((item) => ({ ...item }))), 'text/csv')}><FileText size={15} />{t('activityCsv')}</button></div>
      <div className="print-report"><img className="print-logo" src="/brand/logo-horizontal.svg" alt="Life Line Dispatch" /><h2>{t('appName')} — {t('situationReport')}</h2><p>{t('generated')}: {new Date().toISOString()}</p><p>{t('scenario')}: {scenario.name} ({scenario.mode})</p><p>{t('estimatedReachable')}: {access?.summary.reachablePopulation.toLocaleString('en-US') ?? t('calculating')}</p><p>{t('newlyDisconnected')}: {access?.summary.newlyDisconnectedPopulation.toLocaleString('en-US') ?? t('calculating')}</p><h3>{t('limitationsFollowup')}</h3><ul><li>{t('reportLimit1')}</li><li>{t('reportLimit2')}</li><li>{t('reportLimit3')}</li><li>{t('reportLimit4')}</li></ul></div>
    </Section>
    <Section title={t('activityHistory', { count: activity.length })}><div className="activity-list">{activity.map((item) => <div key={item.id}><Badge>{activityKeys[item.action] ? t(activityKeys[item.action]) : item.action}</Badge><span>{item.detail}</span><time>{new Date(item.timestamp).toLocaleString('en-GB')}</time></div>)}</div></Section>
  </>;
}
