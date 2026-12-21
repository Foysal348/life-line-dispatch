import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, Building2, Database, FileText, Globe2, Languages, Map, Moon, Network, Search, Sun, Users, X } from 'lucide-react';
import { useAppStore, type View } from './store/useAppStore';
import { analyzeAccess, analyzeAlternative, StaleAnalysisError } from './workers/analysisClient';
import type { AlternativeRoute } from './engines/accessibility';
import { persistCurrentState } from './store/useAppStore';
import { savePreferences } from './data/preferences';
import { appPath } from './data/paths';
import { translate, type MessageKey } from './i18n/messages';
const MapView = lazy(() => import('./components/MapView').then((module) => ({ default: module.MapView })));
import { OverviewPanel } from './components/OverviewPanel';
import { CommunitiesPanel } from './components/CommunitiesPanel';
import { DispatchPanel } from './components/DispatchPanel';
import { InfrastructurePanel } from './components/InfrastructurePanel';
import { FacilitiesPanel } from './components/FacilitiesPanel';
import { ScenariosPanel } from './components/ScenariosPanel';
import { ReportsPanel } from './components/ReportsPanel';
import { DataQualityPanel } from './components/DataQualityPanel';
import { Badge, formatDistance, formatNumber } from './components/UI';
import { communitySectorId } from './engines/communities';
import { displayHospitalName, displayUpazila, normalizeEnglishPlaceName } from './i18n/placeNames';
import { displayFacilityKind, displayRoadKind } from './i18n/operational';

const navigation: Array<{ id: View; label: MessageKey; icon: typeof Map }> = [
  { id: 'overview', label: 'overview', icon: Map }, { id: 'communities', label: 'communities', icon: Users },
  { id: 'dispatch', label: 'dispatch', icon: Network }, { id: 'infrastructure', label: 'infrastructure', icon: Activity },
  { id: 'facilities', label: 'facilities', icon: Building2 }, { id: 'scenarios', label: 'scenarios', icon: Globe2 },
  { id: 'reports', label: 'reports', icon: FileText }, { id: 'quality', label: 'dataQuality', icon: Database },
];

export default function App() {
  const state = useAppStore();
  const initialized = useRef(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [alternative, setAlternative] = useState<AlternativeRoute | null>(null);
  const [alternativeBusy, setAlternativeBusy] = useState(false);
  const [alternativeError, setAlternativeError] = useState('');
  const alternativeRequest = useRef(0);
  const t = (key: MessageKey, values?: Record<string, string | number>) => translate(state.language, key, values);

  useEffect(() => { if (!initialized.current) { initialized.current = true; void state.initialize(); } }, []);
  useEffect(() => {
    if (!state.network) return;
    let current = true;
    state.setAccess(null, true);
    analyzeAccess(state.scenario).then((result) => { if (current) state.setAccess(result); }).catch((error) => { if (current && !(error instanceof StaleAnalysisError)) state.setAnalysisError(error instanceof Error ? error.message : 'Analysis failed'); });
    return () => { current = false; };
  }, [state.network, state.scenario, state.analysisRevision]);
  useEffect(() => {
    let previous = useAppStore.getState();
    const flush = () => { void persistCurrentState().catch(() => useAppStore.setState({ notice: 'persistenceFailed' })); };
    const unsubscribe = useAppStore.subscribe((current) => {
      if (current.scenario !== previous.scenario || current.incidents !== previous.incidents || current.resources !== previous.resources || current.assignments !== previous.assignments || current.activity !== previous.activity || current.communities !== previous.communities || current.observations !== previous.observations || current.savedScenarios !== previous.savedScenarios) flush();
      previous = current;
    });
    const pagehide = () => flush();
    window.addEventListener('pagehide', pagehide);
    return () => { unsubscribe(); window.removeEventListener('pagehide', pagehide); };
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = state.theme; document.documentElement.lang = state.language; savePreferences(state.language, state.theme); }, [state.theme, state.language]);
  useEffect(() => { alternativeRequest.current += 1; setAlternative(null); setAlternativeError(''); setAlternativeBusy(false); }, [state.selectedAreaId, state.scenario]);
  useEffect(() => {
    if (!state.notice) return;
    const timeout = setTimeout(() => state.clearNotice(), 5000);
    return () => clearTimeout(timeout);
  }, [state.notice]);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => { if (searchOpen && searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [searchOpen]);
  useEffect(() => {
    const online = () => state.setOnline(true); const offline = () => state.setOnline(false);
    window.addEventListener('online', online); window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, []);

  const searchResults = useMemo(() => {
    if (!state.network || query.trim().length < 2) return [];
    const needle = query.trim().toLowerCase();
    const areas = state.network.areas.filter((area) => `${area.id} ${communitySectorId(area.id)} ${area.upazila} ${displayUpazila(area.upazila, t)}`.toLowerCase().includes(needle)).slice(0, 5).map((area) => ({ id: area.id, type: 'area' as const, title: `${displayUpazila(area.upazila, t)} · ${communitySectorId(area.id)}`, detail: t('estResidents', { count: formatNumber(area.population) }) }));
    const roads = state.network.roads.filter((road) => road.name && normalizeEnglishPlaceName(road.name).toLowerCase().includes(needle)).slice(0, 5).map((road) => ({ id: String(road.id), type: 'road' as const, title: normalizeEnglishPlaceName(road.name!), detail: `${t('road')} ${road.id} · ${displayRoadKind(road.kind, t)}` }));
    const hospitals = state.network.hospitals.filter((hospital) => `${displayHospitalName(hospital, state.language, t)} ${hospital.name} ${normalizeEnglishPlaceName(hospital.name)}`.toLowerCase().includes(needle)).slice(0, 5).map((hospital) => ({ id: hospital.id, type: 'hospital' as const, title: displayHospitalName(hospital, state.language, t), detail: displayFacilityKind(hospital.kind, t) }));
    return [...areas, ...roads, ...hospitals].slice(0, 8);
  }, [state.network, query, state.language]);

  if (state.loading) return <div className="loading-screen"><div className="brand-mark"><img src={appPath('brand/boat-small.svg')} alt="" /></div><h1>{t('appName')}</h1><p>{t('loadingNetwork')}</p><div className="loading-bar" /></div>;
  if (state.error) return <div className="loading-screen"><AlertTriangle size={36} /><h1>{t('startError')}</h1><p>{state.error}</p><button className="button primary" onClick={() => window.location.reload()}>{t('retryLocalReload')}</button></div>;

  const selectedRoad = state.selectedRoadId === null ? null : state.network?.roads[state.selectedRoadId];
  const selectedArea = state.network?.areas.find((area) => area.id === state.selectedAreaId);
  const selectedAccess = state.access?.areas.find((area) => area.areaId === state.selectedAreaId);
  const alternativeHospital = state.network?.hospitals.find((hospital) => hospital.id === selectedAccess?.alternativeHospitalId);
  const panel = state.view === 'overview' ? <OverviewPanel /> : state.view === 'communities' ? <CommunitiesPanel /> : state.view === 'dispatch' ? <DispatchPanel /> : state.view === 'infrastructure' ? <InfrastructurePanel /> : state.view === 'facilities' ? <FacilitiesPanel /> : state.view === 'scenarios' ? <ScenariosPanel /> : state.view === 'reports' ? <ReportsPanel /> : <DataQualityPanel />;

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><img src={appPath('brand/boat-small.svg')} alt="" /></div><div><strong>{t('appName')}</strong><span>{t('appSubtitle')}</span></div></div>
      <div ref={searchRef} className="global-search" onFocus={() => setSearchOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false); }} onKeyDown={(event) => { if (event.key === 'Escape') setSearchOpen(false); }}><Search size={17} /><input value={query} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }} placeholder={t('search')} aria-label={t('search')} />{query && <button onClick={() => { setQuery(''); setSearchOpen(false); }} aria-label={t('clearSearch')}><X size={15} /></button>}
        {searchOpen && query.trim().length >= 2 && searchResults.length === 0 && <div className="search-results no-results" role="status">{t('noSearchResults')}</div>}
        {searchOpen && searchResults.length > 0 && <div className="search-results">{searchResults.map((result) => <button key={`${result.type}-${result.id}`} onClick={() => { if (result.type === 'area') state.selectArea(result.id); if (result.type === 'road') state.selectRoad(Number(result.id)); if (result.type === 'hospital') state.selectHospital(result.id); setQuery(''); setSearchOpen(false); }}><span><strong>{result.title}</strong><small>{result.detail}</small></span><Badge>{t(result.type === 'area' ? 'area' : result.type === 'road' ? 'road' : 'hospital')}</Badge></button>)}</div>}
      </div>
      <div className="header-actions"><Badge tone="warning">{t('simulation')}</Badge><span className={`connection ${state.online ? 'online' : 'offline'}`}><i />{state.online ? t('online') : t('offline')}</span><button className="icon-button" data-testid="language-toggle" onClick={() => state.setLanguage(state.language === 'en' ? 'bn' : 'en')} title={t('language')}><Languages size={18} /><span>{state.language.toUpperCase()}</span></button><button className="icon-button" data-testid="theme-toggle" onClick={() => state.setTheme(state.theme === 'light' ? 'dark' : 'light')} title={t('theme')}>{state.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button></div>
    </header>
    <div className="app-content">
      <nav className="sidebar" aria-label={t('operationalViews')}>{navigation.map((item) => { const Icon = item.icon; return <button key={item.id} className={state.view === item.id ? 'active' : ''} aria-label={t(item.label)} title={t(item.label)} data-view={item.id} onClick={() => state.setView(item.id)}><Icon size={18} /><span>{t(item.label)}</span></button>; })}<div className="sidebar-foot"><BarChart3 size={16} /><span>{t('localEngine')}</span><small>{t('roadsCount')}</small></div></nav>
      <main className="workspace">
        <section className="operations-panel" tabIndex={0} aria-label={t('operationalViews')}>{state.analysisBusy && <div className="analysis-progress" />}{state.analysisError && <div className="error-box" role="alert"><strong>{t('analysisError')}</strong><p>{state.analysisError}</p><button className="button secondary" onClick={state.retryAnalysis}>{t('retryCalculation')}</button></div>}{panel}</section>
        <section className="map-workspace"><div className="map-header"><div><strong>{state.scenario.name === 'Feni 2024 practice' ? t('practiceScenario') : state.scenario.name}</strong><span>{t('networkDistance', { vehicle: t(state.scenario.vehicle === 'ambulance' ? 'motorAmbulance' : state.scenario.vehicle === 'rescue' ? 'rescueVehicle' : state.scenario.vehicle === 'engineering' ? 'engineeringVehicle' : state.scenario.vehicle === 'relief' ? 'reliefTransport' : 'walkingNetwork') })}</span></div><Badge tone="info">{state.analysisBusy ? t('calculating') : t('updatedMs', { ms: state.access?.elapsedMs.toFixed(0) ?? '—' })}</Badge></div><Suspense fallback={<div className="panel-loading">{t('loadingMap')}</div>}><MapView /></Suspense>
          {selectedRoad && <div className="selection-card"><button className="close" aria-label={t('close')} onClick={() => state.selectRoad(null)}><X size={16} /></button><span className="eyebrow">{t('road')} {selectedRoad.id} · {displayRoadKind(selectedRoad.kind, t)}</span><strong>{selectedRoad.name ?? t('unnamedRoad')}</strong><p>{formatDistance(selectedRoad.lengthM)} · {selectedRoad.bridge ? t('bridge') : t('road')} · {t('directionUnknown')}</p><div className="card-actions"><button className="button primary" onClick={() => state.toggleRoad(selectedRoad.id)}>{state.scenario.closedRoads.includes(selectedRoad.id) || (selectedRoad && state.scenario.floodFlag && selectedRoad.flags[state.scenario.floodFlag] && !state.scenario.reopenedRoads.includes(selectedRoad.id)) ? t('reopenRoad') : t('closeRoad')}</button><button className="button secondary" onClick={() => { const limited = selectedRoad && state.scenario.limitedRoads.includes(selectedRoad.id); state.updateScenario({ limitedRoads: limited ? state.scenario.limitedRoads.filter((id) => id !== selectedRoad.id) : [...state.scenario.limitedRoads, selectedRoad.id], mode: 'user-defined' }, limited ? 'Road restriction removed' : 'Road marked limited'); }}>{state.scenario.limitedRoads.includes(selectedRoad.id) ? t('removeLimited') : t('markLimited')}</button></div></div>}
          {selectedArea && <div className="selection-card area-selection"><button className="close" aria-label={t('close')} onClick={() => state.selectArea(null)}><X size={16} /></button><span className="eyebrow">{displayUpazila(selectedArea.upazila, t)} · {t('populationArea')}</span><strong>{t('estResidents', { count: formatNumber(selectedArea.population) })}</strong><p>{selectedAccess ? t(selectedAccess.status === 'no-road' ? 'unknownNoRoad' : selectedAccess.status === 'newly-disconnected' ? 'newlyDisconnected' : selectedAccess.status === 'reachable' || selectedAccess.status === 'restored' ? 'reachable' : 'unknown') : t('calculating')} · {formatDistance(selectedAccess?.distanceM ?? null)}</p>{selectedAccess?.serviceConstraint && <div className="info-box"><p>{selectedAccess.serviceConstraint === 'limited-services' ? t('limitedServices') : t('overloadedServices')}</p><p>{selectedAccess.alternativeHospitalId ? t('alternativeFacility', { id: alternativeHospital ? displayHospitalName(alternativeHospital, state.language, t) : t('unknown'), distance: formatDistance(selectedAccess.alternativeDistanceM) }) : t('noOperationalAlternative')}</p></div>}<div className="card-actions"><button className="button secondary" onClick={() => state.setView('communities')}>{t('openCommunityReview')}</button><button className="button primary" disabled={!selectedAccess?.reachable || alternativeBusy} title={!selectedAccess?.reachable ? t('alternativeDisabled') : undefined} onClick={() => {
  const request = ++alternativeRequest.current; setAlternativeBusy(true); setAlternativeError('');
  void analyzeAlternative(state.scenario, selectedArea.id).then((result) => {
    if (request !== alternativeRequest.current) return;
    setAlternative(result); if (!result) setAlternativeError(t('noAlternativeFound'));
  }).catch(() => { if (request === alternativeRequest.current) setAlternativeError(t('alternativeFailed'));   }).finally(() => { if (request === alternativeRequest.current) setAlternativeBusy(false); });
}}>{alternativeBusy ? t('checkingAlternative') : t('findAlternative')}</button></div>{alternativeError && <p className="error-box" role="alert">{alternativeError}</p>}{alternative && <p className="alternative-result">{t('alternativeResult', { distance: formatDistance(alternative.distanceM), count: alternative.roadIds.length, hospital: state.network?.hospitals.find((hospital) => hospital.id === alternative.hospitalId) ? displayHospitalName(state.network.hospitals.find((hospital) => hospital.id === alternative.hospitalId)!, state.language, t) : t('unknown') })}</p>}</div>}
        </section>
      </main>
    </div>
    {state.notice && <div className="toast" role="status"><span>{t(state.notice as MessageKey)}</span><button onClick={state.clearNotice} aria-label={t('dismiss')}><X size={16} /></button></div>}
  </div>;
}
