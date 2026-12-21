import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl, { Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Expand, Layers, Minus, Minimize, Plus, RotateCcw } from 'lucide-react';
import type { FeatureCollection, Geometry } from 'geojson';
import { useAppStore } from '../store/useAppStore';
import { effectiveClosedRoads } from '../engines/graph';
import { useT } from '../i18n/useTranslation';
import { displayHospitalName, displayUpazila } from '../i18n/placeNames';

const statusColors: Record<string, string> = {
  reachable: '#2f9e77', restored: '#0e9f9f', 'newly-disconnected': '#d64545',
  'previously-disconnected': '#8b5e83', 'no-road': '#8a94a6', unknown: '#d99a2b',
};

type MapStatus = 'loading' | 'ready' | 'error';

export function MapView() {
  const container = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const { network, boundaries, scenario, access, selectedAreaId, selectedRoadId, selectArea, selectRoad, selectHospital, theme, language } = useAppStore();
  const t = useT();
  const [layers, setLayers] = useState({ roads: true, population: true, boundaries: true, flood: true });
  const [showLayers, setShowLayers] = useState(false);
  const [status, setStatus] = useState<MapStatus>('loading');
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const closed = useMemo(() => network ? effectiveClosedRoads(network, scenario) : new Set<number>(), [network, scenario]);
  const accessByArea = useMemo(() => new Map(access?.areas.map((item) => [item.areaId, item]) ?? []), [access]);

  const roadData = useMemo<FeatureCollection<Geometry>>(() => ({
    type: 'FeatureCollection',
    features: network?.roads.map((road) => ({
      type: 'Feature', id: road.id,
      properties: { id: road.id, kind: road.kind, bridge: road.bridge, motor: road.motor, profile: scenario.vehicle, closed: closed.has(road.id), flood: scenario.floodFlag ? road.flags[scenario.floodFlag] : false },
      geometry: { type: 'LineString', coordinates: road.geometry },
    })) ?? [],
  }), [network, closed, scenario.floodFlag]);

  const areaData = useMemo<FeatureCollection<Geometry>>(() => ({
    type: 'FeatureCollection',
    features: network?.areas.map((area) => ({
      type: 'Feature', id: area.id,
      properties: { id: area.id, population: area.population, upazila: area.upazila, status: accessByArea.get(area.id)?.status ?? 'unknown' },
      geometry: { type: 'Polygon', coordinates: [area.polygon] },
    })) ?? [],
  }), [network, accessByArea]);

  const latest = useRef({ roadData, areaData, boundaries, layers, scenario, selectedAreaId, selectedRoadId, network, theme });
  latest.current = { roadData, areaData, boundaries, layers, scenario, selectedAreaId, selectedRoadId, network, theme };

  useEffect(() => {
    if (!container.current || !network || !boundaries) return;
    let disposed = false;
    let hasLoaded = false;
    setStatus('loading'); setError('');
    const webglProbe = document.createElement('canvas');
    if (!webglProbe.getContext('webgl2') && !webglProbe.getContext('webgl')) {
      setStatus('error'); setError(t('webglUnavailable'));
      return;
    }
    let instance: MapLibreMap;
    try {
      instance = new maplibregl.Map({
        container: container.current,
        style: { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': theme === 'dark' ? '#0f202b' : '#e8eef0' } }] },
        center: [91.41, 23.01], zoom: 9.2, minZoom: 7, maxZoom: 17, attributionControl: false,
      });
    } catch (reason) {
      setStatus('error'); setError(reason instanceof Error ? reason.message : 'Map initialization failed');
      return;
    }
    map.current = instance;
    instance.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '© OpenStreetMap contributors | Kontur | COD-AB | UNOSAT' }));

    const applySelection = () => {
      const current = latest.current;
      instance.setFilter('selected-road', ['==', ['get', 'id'], current.selectedRoadId ?? -1]);
      instance.setFilter('selected-area', ['==', ['get', 'id'], current.selectedAreaId ?? '']);
    };
    const applyLayers = () => {
      const current = latest.current;
      const visibility = (value: boolean) => value ? 'visible' : 'none';
      instance.setLayoutProperty('roads-line', 'visibility', visibility(current.layers.roads));
      instance.setLayoutProperty('selected-road', 'visibility', visibility(current.layers.roads));
      for (const id of ['area-fill', 'area-outline', 'selected-area']) instance.setLayoutProperty(id, 'visibility', visibility(current.layers.population));
      for (const id of ['boundary-fill', 'boundary-line']) instance.setLayoutProperty(id, 'visibility', visibility(current.layers.boundaries));
      instance.setLayoutProperty('flood-line', 'visibility', visibility(current.layers.flood && Boolean(current.scenario.floodFlag)));
    };
    const createMarkers = () => {
      markers.current.forEach((marker) => marker.remove()); markers.current = [];
      const current = latest.current;
      for (const feature of current.boundaries?.features ?? []) {
        const coordinates = feature.geometry.coordinates[0];
        const lons = coordinates.map((point) => point[0]); const lats = coordinates.map((point) => point[1]);
        const element = document.createElement('div'); element.className = 'upazila-marker'; element.textContent = displayUpazila(feature.properties.name, t); element.dataset.upazila = feature.properties.name; element.setAttribute('aria-hidden', 'true');
        markers.current.push(new maplibregl.Marker({ element }).setLngLat([(Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2]).addTo(instance));
      }
      for (const hospital of current.network?.hospitals ?? []) {
        if (hospital.kind !== 'district' && hospital.kind !== 'upazila') continue;
        const hospitalStatus = current.scenario.hospitalStatuses[hospital.id] ?? 'operational';
        const element = document.createElement('button');
        element.className = `hospital-marker status-${hospitalStatus}`;
        element.textContent = '+'; element.title = `${displayHospitalName(hospital, language, t)}: ${t(hospitalStatus)}`;
        element.dataset.hospitalId = hospital.id; element.dataset.status = hospitalStatus;
        element.setAttribute('aria-label', t('inspectFacility', { name: displayHospitalName(hospital, language, t), status: t(hospitalStatus) }));
        element.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); selectHospital(hospital.id); });
        markers.current.push(new maplibregl.Marker({ element }).setLngLat([hospital.lon, hospital.lat]).addTo(instance));
      }
    };
    instance.once('load', () => {
      hasLoaded = true;
      if (disposed) return;
      const current = latest.current;
      instance.addSource('boundaries', { type: 'geojson', data: current.boundaries! });
      instance.addSource('roads', { type: 'geojson', data: current.roadData });
      instance.addSource('areas', { type: 'geojson', data: current.areaData });
      instance.addLayer({ id: 'boundary-fill', type: 'fill', source: 'boundaries', paint: { 'fill-color': '#f8fafc', 'fill-opacity': 0.55 } });
      instance.addLayer({ id: 'boundary-line', type: 'line', source: 'boundaries', paint: { 'line-color': '#718096', 'line-width': 1.2, 'line-dasharray': [3, 2] } });
      instance.addLayer({ id: 'area-fill', type: 'fill', source: 'areas', paint: { 'fill-color': ['match', ['get', 'status'], ...Object.entries(statusColors).flat(), '#8a94a6'] as unknown as maplibregl.DataDrivenPropertyValueSpecification<string>, 'fill-opacity': 0.42 } });
      instance.addLayer({ id: 'area-outline', type: 'line', source: 'areas', paint: { 'line-color': '#ffffff', 'line-opacity': 0.35, 'line-width': 0.4 } });
      instance.addLayer({ id: 'roads-line', type: 'line', source: 'roads', filter: ['any', ['==', ['get', 'motor'], true], ['==', ['get', 'profile'], 'foot']], paint: {
        'line-color': ['case', ['get', 'closed'], '#d64545', ['get', 'bridge'], '#7253a3', ['get', 'motor'], '#607d8b', '#a8b0b8'],
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.8, 12, 2.2, 16, 5],
        'line-opacity': ['case', ['get', 'motor'], 0.9, 0.5],
      } });
      instance.addLayer({ id: 'flood-line', type: 'line', source: 'roads', filter: ['==', ['get', 'flood'], true], paint: { 'line-color': '#2388c9', 'line-width': 3, 'line-opacity': 0.4, 'line-dasharray': [2, 2] } });
      instance.addLayer({ id: 'selected-road', type: 'line', source: 'roads', filter: ['==', ['get', 'id'], -1], paint: { 'line-color': '#ffbf47', 'line-width': 7, 'line-opacity': 0.95 } });
      instance.addLayer({ id: 'selected-area', type: 'line', source: 'areas', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#102a43', 'line-width': 3 } });
      instance.on('click', 'roads-line', (event) => { const id = event.features?.[0].properties?.id; if (typeof id === 'number') selectRoad(id); });
      instance.on('click', 'area-fill', (event) => { const id = event.features?.[0].properties?.id; if (typeof id === 'string') selectArea(id); });
      for (const layer of ['roads-line', 'area-fill']) {
        instance.on('mouseenter', layer, () => { instance.getCanvas().style.cursor = 'pointer'; });
        instance.on('mouseleave', layer, () => { instance.getCanvas().style.cursor = ''; });
      }
      applySelection(); applyLayers(); createMarkers();
      instance.fitBounds(network.bbox, { padding: 34, maxZoom: 11, duration: 0 });
      instance.resize(); setStatus('ready');
    });
    instance.on('idle', () => {
      if (disposed || !container.current || !instance.getLayer('roads-line')) return;
      const roads = instance.queryRenderedFeatures(undefined, { layers: ['roads-line'] }).length;
      const areas = instance.getLayer('area-fill') ? instance.queryRenderedFeatures(undefined, { layers: ['area-fill'] }).length : 0;
      container.current.dataset.roadFeatures = String(roads);
      container.current.dataset.areaFeatures = String(areas);
    });
    instance.on('error', (event) => {
      if (disposed) return;
      if (!hasLoaded && !instance.loaded()) {
        setStatus('error'); setError(event.error?.message || 'Geographic rendering failed');
      } else if (hasLoaded) {
        setError(event.error?.message || 'A geographic update failed');
      }
    });
    let previousWidth = container.current?.getBoundingClientRect().width ?? 0;
    const observer = new ResizeObserver(() => {
      instance.resize();
      const nextWidth = container.current?.getBoundingClientRect().width ?? 0;
      if (Math.abs(nextWidth - previousWidth) > 100 && latest.current.network && instance.loaded()) {
        instance.fitBounds(latest.current.network.bbox, { padding: 24, maxZoom: 11, duration: 0 });
      }
      previousWidth = nextWidth;
    });
    observer.observe(container.current);
    return () => {
      disposed = true; observer.disconnect(); markers.current.forEach((marker) => marker.remove()); markers.current = [];
      instance.remove(); map.current = null;
    };
  }, [network, boundaries, retryKey]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || status !== 'ready') return;
    (instance.getSource('roads') as maplibregl.GeoJSONSource)?.setData(roadData);
    (instance.getSource('areas') as maplibregl.GeoJSONSource)?.setData(areaData);
  }, [roadData, areaData, status]);

  useEffect(() => {
    const instance = map.current; if (!instance || status !== 'ready') return;
    instance.setFilter('selected-road', ['==', ['get', 'id'], selectedRoadId ?? -1]);
    instance.setFilter('selected-area', ['==', ['get', 'id'], selectedAreaId ?? '']);
    if (selectedAreaId && network) {
      const area = network.areas.find((item) => item.id === selectedAreaId);
      if (area) instance.easeTo({ center: [area.lon, area.lat], zoom: Math.max(instance.getZoom(), 11), duration: 250 });
    }
    if (selectedRoadId !== null && network) {
      const road = network.roads[selectedRoadId];
      if (road) instance.easeTo({ center: road.geometry[Math.floor(road.geometry.length / 2)], zoom: Math.max(instance.getZoom(), 12), duration: 250 });
    }
  }, [selectedAreaId, selectedRoadId, network, status]);

  useEffect(() => {
    const instance = map.current; if (!instance || status !== 'ready') return;
    const visibility = (value: boolean) => value ? 'visible' : 'none';
    instance.setLayoutProperty('roads-line', 'visibility', visibility(layers.roads));
    instance.setLayoutProperty('selected-road', 'visibility', visibility(layers.roads));
    for (const id of ['area-fill', 'area-outline', 'selected-area']) instance.setLayoutProperty(id, 'visibility', visibility(layers.population));
    for (const id of ['boundary-fill', 'boundary-line']) instance.setLayoutProperty(id, 'visibility', visibility(layers.boundaries));
    instance.setLayoutProperty('flood-line', 'visibility', visibility(layers.flood && Boolean(scenario.floodFlag)));
    for (const marker of markers.current) {
      const element = marker.getElement();
      if (element.dataset.upazila) { element.textContent = displayUpazila(element.dataset.upazila, t); continue; }
      const hospitalId = element.dataset.hospitalId;
      if (!hospitalId) continue;
      const hospitalStatus = scenario.hospitalStatuses[hospitalId] ?? 'operational';
      const hospital = network?.hospitals.find((item) => item.id === hospitalId);
      element.dataset.status = hospitalStatus; element.className = `hospital-marker status-${hospitalStatus}`;
      if (hospital) {
        const name = displayHospitalName(hospital, language, t);
        element.title = `${name}: ${t(hospitalStatus)}`;
        element.setAttribute('aria-label', t('inspectFacility', { name, status: t(hospitalStatus) }));
      }
    }
  }, [layers, scenario.floodFlag, scenario.hospitalStatuses, status, language, network]);

  useEffect(() => {
    const onFullscreen = () => { setFullscreen(Boolean(document.fullscreenElement)); map.current?.resize(); };
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) setFullscreen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const toggleFullscreen = async () => {
    try {
      if (!shell.current) return;
      if (!document.fullscreenEnabled) { setFullscreen(!fullscreen); setTimeout(() => map.current?.resize(), 0); return; }
      if (document.fullscreenElement) await document.exitFullscreen(); else await shell.current.requestFullscreen();
      map.current?.resize();
    } catch {
      setFullscreen(!fullscreen); setTimeout(() => map.current?.resize(), 0);
    }
  };

  useEffect(() => {
    const instance = map.current; if (!instance || status !== 'ready') return;
    instance.setPaintProperty('background', 'background-color', theme === 'dark' ? '#0f202b' : '#e8eef0');
    instance.setPaintProperty('boundary-fill', 'fill-color', theme === 'dark' ? '#162c38' : '#f8fafc');
    instance.setPaintProperty('boundary-line', 'line-color', theme === 'dark' ? '#83a4b6' : '#718096');
    instance.setPaintProperty('area-outline', 'line-color', theme === 'dark' ? '#304b5a' : '#ffffff');
  }, [theme, status]);

  useEffect(() => {
    if (!fullscreen) return;
    const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [fullscreen]);

  return <div ref={shell} className={`map-shell${fullscreen && !document.fullscreenElement ? ' map-fallback-fullscreen' : ''}`} data-map-state={status}>
    <span id="map-keyboard-hint" className="sr-only">{t('keyboardMapHint')}</span>
    <div ref={container} className="map-canvas" role="region" aria-label={t('mapLabel')} aria-describedby="map-keyboard-hint" aria-busy={status === 'loading'} data-flood-flag={scenario.floodFlag ?? ''} data-closed-count={closed.size} data-selected-road-visible={layers.roads && selectedRoadId !== null ? 'true' : 'false'} />
    {status === 'loading' && <div className="map-state"><div className="loading-bar" /><strong>{t('loadingMap')}</strong></div>}
    {status === 'error' && <div className="map-state map-error" role="alert"><strong>{t('mapUnavailable')}</strong><p>{error || t('mapInitError')}</p><button className="button primary" onClick={() => setRetryKey((value) => value + 1)}><RotateCcw size={15} />{t('retryMap')}</button></div>}
    {error && status === 'ready' && <div className="map-warning" role="alert">{error}<button onClick={() => setError('')}>{t('dismiss')}</button></div>}
    <div className="map-tools">
      <button className="icon-button" disabled={status !== 'ready'} onClick={() => map.current?.zoomIn()} aria-label={t('zoomIn')}><Plus size={18} /></button>
      <button className="icon-button" disabled={status !== 'ready'} onClick={() => map.current?.zoomOut()} aria-label={t('zoomOut')}><Minus size={18} /></button>
      <button className="icon-button" disabled={status !== 'ready'} onClick={() => { if (window.innerWidth <= 850) { selectRoad(null); selectArea(null); } setShowLayers(!showLayers); }} aria-label={t('mapLayers')}><Layers size={18} /></button>
      <button className="icon-button" disabled={status !== 'ready'} onClick={() => void toggleFullscreen()} aria-label={fullscreen ? t('exitFullscreen') : t('fullscreen')}>{fullscreen ? <Minimize size={18} /> : <Expand size={18} />}</button>
    </div>
    {showLayers && <div className="layer-menu"><strong>{t('mapLayers')}</strong>{Object.entries(layers).map(([key, value]) => <label key={key}><input type="checkbox" checked={value} onChange={() => setLayers({ ...layers, [key]: !value })} />{t(key === 'roads' ? 'roadsLayer' : key === 'population' ? 'populationLayer' : key === 'boundaries' ? 'boundariesLayer' : 'floodLayer')}</label>)}</div>}
    <div className="map-legend"><span><i className="legend-road" />{t('openRoad')}</span><span><i className="legend-closed" />{t('closed')}</span><span><i className="legend-area" />{t('newlyDisconnected')}</span><span><i className="legend-unknown" />{t('unknownNoRoad')}</span></div>
  </div>;
}
