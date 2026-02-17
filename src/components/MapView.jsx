import React, { useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import { transportHubs, COLORS, calculateDistance } from '../data/hubData';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

async function getRoadRoute(map, start, end, color) {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.code !== 'Ok' || !data.routes.length) throw new Error('No route');
    const route = data.routes[0];
    const line = L.geoJSON(route.geometry, {
      style: { color, weight: 5, opacity: 0.9, className: 'routing-line' }
    }).addTo(map);
    return { line, duration: Math.round(route.duration / 60), distance: route.distance / 1000 };
  } catch {
    const line = L.polyline([start, end], {
      color, weight: 3, dashArray: '8, 8', opacity: 0.6
    }).addTo(map);
    return { line, duration: null, distance: calculateDistance(start[0], start[1], end[0], end[1]) };
  }
}

export default function MapView({
  triggerAnalysis,
  onPropertyPlaced,
  onResultsReady,
  onRoutingStatus,
  onMapClick,
  activeHubIds,       // Set of hub ids currently shown as routes
  isAnalysisActive,   // bool: hide non-selected hubs when true
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const isInitializedRef = useRef(false);
  const propertyMarkerRef = useRef(null);
  const routeLinesRef = useRef([]);
  const hubMarkersRef = useRef([]);  // [{hub, marker}]
  const onMapClickRef = useRef(onMapClick);

  useEffect(() => { onMapClickRef.current = onMapClick; }, [onMapClick]);

  const onPropertyPlacedRef = useRef(onPropertyPlaced);
  const onResultsReadyRef   = useRef(onResultsReady);
  const onRoutingStatusRef  = useRef(onRoutingStatus);
  useEffect(() => { onPropertyPlacedRef.current = onPropertyPlaced; }, [onPropertyPlaced]);
  useEffect(() => { onResultsReadyRef.current   = onResultsReady;   }, [onResultsReady]);
  useEffect(() => { onRoutingStatusRef.current  = onRoutingStatus;  }, [onRoutingStatus]);

  // ── Init map once ─────────────────────────────────────────────
  useEffect(() => {
    if (isInitializedRef.current || !mapContainerRef.current) return;
    isInitializedRef.current = true;

    const satelliteBase = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles &copy; Esri', maxZoom: 19 }
    );
    const hybridOverlay = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Labels &copy; Esri', maxZoom: 19 }
    );
    const lightLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      { maxZoom: 19, attribution: '&copy; CARTO' }
    );
    const satelliteHybrid = L.layerGroup([satelliteBase, hybridOverlay]);

    const map = L.map(mapContainerRef.current, {
      center: [33.5731, -7.5898],
      zoom: 7,
      zoomControl: false,
      attributionControl: false,
      layers: [satelliteHybrid],
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.layers(
      { 'Satellite Hybrid': satelliteHybrid, 'Clean Light': lightLayer },
      null,
      { position: 'topright' }
    ).addTo(map);

    // Create all hub markers
    const markers = [];
    transportHubs.forEach(hub => {
      const marker = L.circleMarker(hub.coords, {
        radius: 6,
        fillColor: COLORS[hub.type],
        color: '#fff',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9,
      }).addTo(map);
      marker.bindTooltip(
        `<b>${hub.name}</b><br><span style="text-transform:uppercase;font-size:10px;font-weight:700;">${hub.city}</span>`,
        { direction: 'top', offset: [0, -5], className: 'custom-map-tooltip' }
      );
      markers.push({ hub, marker });
    });
    hubMarkersRef.current = markers;

    map.on('click', (e) => onMapClickRef.current(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        isInitializedRef.current = false;
      }
    };
  }, []);

  // ── Show/hide hub markers based on analysis state ─────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    hubMarkersRef.current.forEach(({ hub, marker }) => {
      if (!isAnalysisActive) {
        // No analysis active — show all
        if (!map.hasLayer(marker)) marker.addTo(map);
      } else {
        // Analysis active — show only the selected hubs
        if (activeHubIds && activeHubIds.has(hub.id)) {
          if (!map.hasLayer(marker)) marker.addTo(map);
        } else {
          if (map.hasLayer(marker)) map.removeLayer(marker);
        }
      }
    });
  }, [isAnalysisActive, activeHubIds]);

  // ── Run analysis ──────────────────────────────────────────────
  const runAnalysis = useCallback(async (lat, lng) => {
    const map = mapRef.current;
    if (!map) return;

    if (propertyMarkerRef.current) {
      map.removeLayer(propertyMarkerRef.current);
      propertyMarkerRef.current = null;
    }
    routeLinesRef.current.forEach(l => { try { map.removeLayer(l); } catch (_) {} });
    routeLinesRef.current = [];

    const marker = L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'custom-property-icon',
        html: '<div class="property-marker"></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 24],
      }),
    }).addTo(map);
    propertyMarkerRef.current = marker;
    onPropertyPlacedRef.current({ lat, lng });

    const nearestHubs = transportHubs.reduce((acc, hub) => {
      const d = calculateDistance(lat, lng, hub.coords[0], hub.coords[1]);
      if (!acc[hub.type] || d < acc[hub.type].distance) {
        acc[hub.type] = { ...hub, distance: d };
      }
      return acc;
    }, {});

    const sortedHubs = Object.values(nearestHubs).sort((a, b) => a.distance - b.distance);

    onRoutingStatusRef.current(true);
    const routeResults = await Promise.all(
      sortedHubs.map(hub => getRoadRoute(map, [lat, lng], hub.coords, COLORS[hub.type]))
    );
    onRoutingStatusRef.current(false);

    routeLinesRef.current = routeResults.map(r => r.line);

    const enriched = sortedHubs.map((hub, i) => ({
      ...hub,
      duration: routeResults[i].duration,
      roadDistance: routeResults[i].distance,
      lineRef: routeResults[i].line,
      mapRef: map,
    }));

    onResultsReadyRef.current(enriched);
    map.flyTo([lat, lng], 11, { duration: 1.5 });
  }, []);

  useEffect(() => {
    if (!triggerAnalysis) return;
    runAnalysis(triggerAnalysis.lat, triggerAnalysis.lng);
  }, [triggerAnalysis, runAnalysis]);

  return (
    <div
      ref={mapContainerRef}
      style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, zIndex: 0 }}
    />
  );
}