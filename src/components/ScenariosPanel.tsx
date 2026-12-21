import { useEffect, useRef, useState } from 'react';
import { Download, Redo2, RotateCcw, Save, Undo2, Upload } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { FloodFlag } from '../data/types';
import { parseSnapshot, snapshotConflict, type Snapshot } from '../domain/snapshot';
import { downloadText } from '../utils/export';
import { Badge, Section } from './UI';
import { useT } from '../i18n/useTranslation';
import type { MessageKey } from '../i18n/messages';

const modelFlags: Record<string, { peak: FloodFlag; late: FloodFlag }> = {
  satellite: { peak: 'sat_peak', late: 'sat_late' },
  depth: { peak: 'dep_peak', late: 'dep_late' },
  terrain: { peak: 'dem_peak', late: 'dem_late' },
};

export function ScenariosPanel() {
  const state = useAppStore();
  const t = useT();
  const fileInput = useRef<HTMLInputElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const model = Object.entries(modelFlags).find(([, flags]) => Object.values(flags).includes(state.scenario.floodFlag as FloodFlag))?.[0] ?? 'depth';
  const step = state.scenario.floodFlag === null ? 0 : state.scenario.floodFlag.endsWith('peak') ? 1 : 2;
  const [pendingSnapshot, setPendingSnapshot] = useState<Snapshot | null>(null);
  const [importError, setImportError] = useState('');
  const [observationErrorKey, setObservationErrorKey] = useState<MessageKey | null>(null);
  const observationError = observationErrorKey ? t(observationErrorKey) : '';
  const setObservationError = (key: MessageKey | null) => setObservationErrorKey(key);
  const [resetConfirm, setResetConfirm] = useState(false);
  useEffect(() => {
    if (!resetConfirm) return;
    (document.querySelector('[data-reset-dialog]') as HTMLElement | null)?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setResetConfirm(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); resetButton.current?.focus(); };
  }, [resetConfirm]);
  const [station, setStation] = useState('Muhuri at Parashuram');
  const [level, setLevel] = useState('');
  const [observedAt, setObservedAt] = useState('2024-08-24T12:00');
  const exportSnapshot = (): boolean => {
    const snapshot: Snapshot = {
      format: 'life-line-dispatch-snapshot', version: 1, exportedAt: new Date().toISOString(),
      dataset: { district: 'Feni', version: 1, sourceSha256: String(state.network?.provenance.sourceSha256 ?? '') },
      scenario: state.scenario, incidents: state.incidents, resources: state.resources,
      assignments: state.assignments, activity: state.activity, communities: state.communities,
      observations: state.observations, savedScenarios: state.savedScenarios,
    };
    try {
      if (state.network) parseSnapshot(JSON.stringify(snapshot), state.network);
      downloadText(`life-line-${Date.now()}.json`, JSON.stringify(snapshot, null, 2), 'application/json');
      return true;
    } catch (error) {
      setImportError(`${t('exportValidationFailed')} ${error instanceof Error ? error.message : ''}`);
      return false;
    }
  };
  const readSnapshot = async (file: File) => {
    try {
      setImportError('');
      const snapshot = parseSnapshot(await file.text(), state.network ?? undefined);
      if (snapshotConflict(snapshot, state.scenario, state)) setPendingSnapshot(snapshot);
      else state.importSnapshot(snapshot);
    } catch (error) { setImportError(`${t('snapshotError')} ${error instanceof Error ? error.message : ''}`); }
    if (fileInput.current) fileInput.current.value = '';
  };
  const replay = (nextStep: number, nextModel = model) => {
    const flag = nextStep === 0 ? null : nextStep === 1 ? modelFlags[nextModel].peak : modelFlags[nextModel].late;
    state.updateScenario({ floodFlag: flag, name: `${nextStep === 0 ? t('dryBaseline') : nextStep === 1 ? t('peakDates') : t('lateDates')} — ${t(nextModel === 'satellite' ? 'modelSatellite' : nextModel === 'depth' ? 'modelDepth' : 'modelTerrain')}` }, 'Historical replay step changed');
  };
  const floodLabel = (flag: FloodFlag | null) => !flag ? t('dryBaseline') : `${t(flag.startsWith('sat') ? 'modelSatellite' : flag.startsWith('dep') ? 'modelDepth' : 'modelTerrain')} · ${t(flag.endsWith('peak') ? 'peakDates' : 'lateDates')}`;
  return <>
    <div className="panel-intro"><h1>{t('scenarioLab')}</h1><p>{t('scenarioIntro')}</p></div>
    <Section title={t('historicalReplay')} description={t('historicalReplayDesc')}>
      <div className="segmented">{Object.keys(modelFlags).map((key) => <button key={key} className={model === key ? 'active' : ''} onClick={() => replay(step, key)}>{t(key === 'satellite' ? 'modelSatellite' : key === 'depth' ? 'modelDepth' : 'modelTerrain')}</button>)}</div>
      <input className="timeline-slider" type="range" min="0" max="2" step="1" value={step} onChange={(event) => replay(Number(event.target.value))} aria-label={t('replayStep')} />
      <div className="timeline-labels"><span>{t('dry')}</span><span>{t('peakDates')}</span><span>{t('lateDates')}</span></div>
      <div className="scenario-summary"><Badge tone="info">{floodLabel(state.scenario.floodFlag)}</Badge><strong>{state.scenario.name === 'Feni 2024 practice' ? t('practiceScenario') : state.scenario.name}</strong><span>{t('manualClosures', { count: state.scenario.closedRoads.length })} · {t('reopenings', { count: state.scenario.reopenedRoads.length })}</span></div>
    </Section>
    <Section title={t('scenarioControls')}>
      <label className="field">{t('vehicleProfile')}<select value={state.scenario.vehicle} onChange={(event) => state.updateScenario({ vehicle: event.target.value as typeof state.scenario.vehicle }, 'Vehicle profile changed')}><option value="ambulance">{t('motorAmbulance')}</option><option value="rescue">{t('rescueVehicle')}</option><option value="engineering">{t('engineeringVehicle')}</option><option value="relief">{t('reliefTransport')}</option><option value="foot">{t('walkingNetwork')}</option></select></label>
      <div className="button-grid"><button className="button secondary" disabled={!state.past.length} onClick={state.undo}><Undo2 size={15} />{t('undo')}</button><button className="button secondary" disabled={!state.future.length} onClick={state.redo}><Redo2 size={15} />{t('redo')}</button><button className="button secondary" onClick={state.resetScenario}><RotateCcw size={15} />{t('reset')}</button><button className="button secondary" onClick={state.saveScenario}><Save size={15} />{t('saveCopy')}</button></div>
      {state.savedScenarios.length > 0 && <div className="saved-list">{state.savedScenarios.map((scenario) => <button key={scenario.id} onClick={() => state.updateScenario(scenario, 'Saved scenario loaded')}>{scenario.name}<Badge>{floodLabel(scenario.floodFlag)}</Badge></button>)}</div>}
    </Section>
    <Section title={t('offlineHandover')} description={t('offlineHandoverDesc')}>
      <div className="button-grid"><button className="button primary" onClick={exportSnapshot} disabled={!state.network}><Download size={15} />{t('exportSnapshot')}</button><button className="button secondary" onClick={() => fileInput.current?.click()}><Upload size={15} />{t('importSnapshot')}</button></div>
      <input ref={fileInput} hidden type="file" accept="application/json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readSnapshot(file); }} />
      {importError && <div className="error-box" role="alert">{importError}</div>}
      {pendingSnapshot && <div className="conflict-box"><strong>{t('conflictDetected')}</strong><p>{t('conflictExplanation')}</p><button className="button secondary" onClick={() => { state.importSnapshot({ ...pendingSnapshot, scenario: { ...pendingSnapshot.scenario, id: crypto.randomUUID(), name: pendingSnapshot.scenario.name } }); setPendingSnapshot(null); }}>{t('importCopy')}</button><button className="button danger" onClick={() => { state.importSnapshot(pendingSnapshot); setPendingSnapshot(null); }}>{t('replaceCurrent')}</button><button className="button text" onClick={() => setPendingSnapshot(null)}>{t('cancel')}</button></div>}
    </Section>
    <Section title={t('manualRiver')} description={t('manualRiverDesc')}>
      <form noValidate onSubmit={(event) => { event.preventDefault(); const numericLevel = Number(level); const timestamp = new Date(observedAt); if (!station.trim()) { setObservationError('stationRequired'); return; } if (!level || !Number.isFinite(numericLevel) || numericLevel < 0) { setObservationError('invalidWaterLevel'); return; } if (Number.isNaN(timestamp.getTime())) { setObservationError('invalidObservationTime'); return; } state.addObservation({ id: crypto.randomUUID(), station: station.trim(), levelM: numericLevel, observedAt: timestamp.toISOString(), source: 'manual' }); setLevel(''); setObservationError(null); }}>
        <label className="field">{t('station')}<input value={station} maxLength={200} onChange={(event) => setStation(event.target.value)} required /></label>
        <label className="field">{t('waterLevel')}<input type="number" step="0.01" min="0" max="1000" value={level} onChange={(event) => setLevel(event.target.value)} required /></label>
        <label className="field">{t('observedAt')}<input type="datetime-local" value={observedAt} onChange={(event) => setObservedAt(event.target.value)} required /></label>
        {observationError && <div className="error-box" role="alert">{observationError}</div>}
        <button className="button primary" type="submit">{t('addObservation')}</button>
      </form>
      {state.observations.map((item) => <div className="observation" key={item.id}><strong>{item.station}: {item.levelM.toFixed(2)} m</strong><span>{new Date(item.observedAt).toLocaleString(state.language === 'bn' ? 'bn-BD' : 'en-GB')} · {t('manual')}</span></div>)}
    </Section>
    <Section title={t('resetWorkspace')} description={t('resetWorkspaceDesc')}>
      {!resetConfirm ? <button ref={resetButton} className="button danger" onClick={() => setResetConfirm(true)}>{t('resetWorkspace')}</button> : <div className="conflict-box" role="alertdialog" data-reset-dialog tabIndex={-1} aria-label={t('resetWorkspace')}><strong>{t('resetConfirmation')}</strong><p>{t('resetConfirmationDetail')}</p><div className="button-grid"><button className="button secondary" onClick={() => { if (exportSnapshot()) state.resetOperations(); setResetConfirm(false); }}>{t('exportAndReset')}</button><button className="button danger" onClick={() => { state.resetOperations(); setResetConfirm(false); }}>{t('resetWithoutExport')}</button><button className="button text" onClick={() => setResetConfirm(false)}>{t('cancel')}</button></div></div>}
    </Section>
  </>;
}
