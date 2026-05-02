import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPanel.css';

// Фікс розміру мапи — викликає invalidateSize при кожній зміні розміру контейнера
const MapResizer: React.FC = () => {
  const map = useMap();

  useEffect(() => {
    // Одразу при монтуванні
    map.invalidateSize();

    // Через 100мс (на випадок CSS transitions)
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    // Ще раз через 300мс (на випадок sticky/layout перерахунку)
    const t2 = setTimeout(() => map.invalidateSize(), 300);

    // ResizeObserver — перераховує при будь-якій зміні розміру контейнера
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(container);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
    };
  }, [map]);

  return null;
};

// Фікс іконки Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DISTRICT_POLYGONS: Record<string, [number, number][]> = {
  'Франківський': [
    [49.800702, 23.980848], [49.811610, 23.984283],
    [49.823950, 23.989306],[49.828338, 23.975606], [49.831660, 23.973289],[49.840185, 24.012084],
    [49.836557, 24.003566], [49.834131, 24.013876], [49.824829, 24.019884],
    [49.784353, 24.014095], [49.784280, 24.011644], [49.795806, 24.011472],
  ],
  'Сихівський': [
    [49.769390, 24.014651], [49.784244, 24.014651], [49.818259, 24.020831],
    [49.821581, 24.028899], [49.822024, 24.032675],
    [49.822135, 24.038855], [49.816930, 24.045722], [49.818480, 24.054305],
    [49.819920, 24.053961], [49.820695, 24.055592], [49.816043, 24.061000],
    [49.813717, 24.078166], [49.782360, 24.100482], [49.778813, 24.091727],
    [49.783133, 24.078510], [49.780354, 24.051878], [49.788234, 24.047438], 
    [49.785906, 24.040915], [49.787126, 24.034907], [49.768503, 24.031302],
  ],
  'Личаківський': [
    [49.820695, 24.055592], [49.825006, 24.049045],
    [49.826667, 24.043380], [49.829214, 24.036256], [49.829712, 24.038488], 
    [49.830764, 24.033939], [49.839954, 24.035913], [49.840009, 24.039260], 
    [49.843275, 24.041234], [49.844769, 24.038917], [49.846042, 24.048873],
    [49.848256, 24.048873], [49.848754, 24.045097], [49.848865, 24.042350], 
    [49.850913, 24.043895], [49.875705, 24.062080], [49.874020, 24.077388], 
    [49.869706, 24.076701], [49.870148, 24.087516], [49.863731, 24.089919], 
    [49.862181, 24.083739], [49.859194, 24.082366], [49.851778, 24.098846], 
    [49.846023, 24.096099], [49.842591, 24.103824], [49.842480, 24.118072], 
    [49.839270, 24.111892], [49.832959, 24.112922], [49.839270, 24.085971], 
    [49.837498, 24.085284], [49.831409, 24.093868], [49.831962, 24.074298],
    [49.827976, 24.073955], [49.820667, 24.092494], [49.810255, 24.085456], 
    [49.810366, 24.079963], [49.814021, 24.078075], [49.816265, 24.062201],
  ],
  'Галицький': [
    [49.840185, 24.012084],
    [49.836557, 24.003566], [49.834131, 24.013876], [49.824829, 24.019884], 
    [49.818259, 24.020831], [49.821581, 24.028899], [49.822024, 24.032675],
    [49.822135, 24.038855], [49.816930, 24.045722], [49.818480, 24.054305],
    [49.819920, 24.053961], [49.820695, 24.055592], [49.825006, 24.049045],
    [49.826667, 24.043380], [49.829214, 24.036256], [49.829712, 24.038488], 
    [49.830764, 24.033939], [49.839954, 24.035913], [49.840009, 24.039260], 
    [49.843275, 24.041234], [49.844769, 24.038917], [49.846042, 24.048873],
    [49.848256, 24.048873], [49.848754, 24.045097], [49.848865, 24.042350], 
    [49.850913, 24.043895], [49.852518, 24.041578], [49.850470, 24.029733], 
    [49.851577, 24.020292], [49.843441, 24.020807], [49.842508, 24.018146], 
  ],
  'Шевченківський': [
    [49.864314, 23.912177], [49.863539, 23.955093], [49.858670, 23.972602],
    [49.844323, 24.010425], [49.840185, 24.012084], [49.843453, 24.020487],
    [49.852293, 24.019873], [49.850777, 24.029116], [49.852447, 24.041740],
    [49.851859, 24.043966], [49.877568, 24.062732],
    [49.886667, 24.058642], [49.892971, 24.039759], [49.892528, 24.034438],
    [49.896841, 24.020533], [49.888547, 24.019503], [49.871955, 23.998046],
    [49.872176, 23.989291], [49.864652, 23.993754], [49.863988, 23.978476], 
    [49.873946, 23.983454], [49.883581, 23.949792], [49.877154, 23.942942], 
    [49.880915, 23.916506], [49.864652, 23.912902],
  ],
  'Залізничний': [
    [49.801865, 23.979297], [49.802973, 23.962131], [49.805189, 23.961444], [49.807405, 23.955951],
    [49.808956, 23.931403], [49.811171, 23.924880], [49.820475, 23.913722], [49.832767, 23.906169], 
    [49.839632, 23.922477], [49.845942, 23.923164], [49.853136, 23.915096], [49.864314, 23.912177], 
    [49.863539, 23.955093], [49.858670, 23.972602], [49.844323, 24.010425], [49.840185, 24.012084], 
    [49.831660, 23.973289], [49.828338, 23.975606], [49.823950, 23.989306], [49.801865, 23.979469],
  ],
};

const DISTRICT_NAME_MAP: Record<string, string> = {
  'Frankivsky':     'Франківський',
  'Sykhiv':         'Сихівський',
  'Lychakivsky':    'Личаківський',
  'Halychyna':      'Галицький',
  'Shevchenkivsky': 'Шевченківський',
  'Zaliznychnyi':   'Залізничний',
};

const DISTRICT_COLORS: Record<string, string> = {
  'Франківський':   '#6366f1',
  'Сихівський':     '#3b82f6',
  'Личаківський':   '#8b5cf6',
  'Галицький':      '#06b6d4',
  'Шевченківський': '#10b981',
  'Залізничний':    '#f59e0b',
};

const customIcon = L.divIcon({
  className: '',
  html: `<div class="custom-marker">📍</div>`,
  iconSize:   [32, 32],
  iconAnchor: [16, 32],
});

interface Props {
  mode: 'has-flat' | 'looking';
  selectedDistricts: string[];
}

const ClickHandler: React.FC<{ onMapClick: (pos: [number, number]) => void }> = ({ onMapClick }) => {
  useMapEvents({
    click(e) { onMapClick([e.latlng.lat, e.latlng.lng]); },
  });
  return null;
};

const MapPanel: React.FC<Props> = ({ mode, selectedDistricts }) => {
  const [markerPos, setMarkerPos] = useState<[number, number] | null>(null);
  const [address,   setAddress]   = useState<string>('');
  const [isLight,   setIsLight]   = useState(() => document.body.classList.contains('light'));

  useEffect(() => {
    const obs = new MutationObserver(() => {
      setIsLight(document.body.classList.contains('light'));
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const mappedDistricts = selectedDistricts.map(d => DISTRICT_NAME_MAP[d] ?? d);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      const data = await res.json();
      const addr = data.address;
      const street = addr.road || addr.pedestrian || '';
      const house  = addr.house_number ? `, ${addr.house_number}` : '';
      setAddress(`${street}${house}`);
    } catch {
      setAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
  };

  const handleMapClick = (pos: [number, number]) => {
    if (mode !== 'has-flat') return;
    setMarkerPos(pos);
    reverseGeocode(pos[0], pos[1]);
  };

  return (
    <div className="map-panel">
      <div className="map-panel-header">
        <div className="map-panel-icon">🗺️</div>
        <div>
          <h2 className="map-panel-title">
            {mode === 'has-flat' ? 'Your Location' : 'Search Area'}
          </h2>
          <p className="map-panel-sub">
            {mode === 'has-flat'
              ? 'Click on map to set your apartment location'
              : 'Selected districts are highlighted'}
          </p>
        </div>
      </div>

      {mode === 'has-flat' && markerPos && (
        <div className="map-address-badge">
          📍 {address || 'Визначення адреси...'}
        </div>
      )}

      {mode === 'looking' && mappedDistricts.length > 0 && (
        <div className="map-legend">
          {mappedDistricts.map(d => (
            <div key={d} className="map-legend-item">
              <span
                className="map-legend-dot"
                style={{ background: DISTRICT_COLORS[d] ?? '#6366f1' }}
              />
              {d}
            </div>
          ))}
        </div>
      )}

      <div className="map-container-wrap">
        <MapContainer
          center={[49.8397, 24.0297]}
          zoom={13}
          className="leaflet-map"
          zoomControl={true}
        >
          <MapResizer />
          <TileLayer
            key={isLight ? 'light' : 'dark'}
            url={isLight
              ? "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"}
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          />

          <ClickHandler onMapClick={handleMapClick} />

          {mode === 'has-flat' && markerPos && (
            <Marker position={markerPos} icon={customIcon}>
              <Popup>{address || 'Ваша квартира'}</Popup>
            </Marker>
          )}

          {mode === 'looking' && mappedDistricts.map(district => {
            const coords = DISTRICT_POLYGONS[district];
            if (!coords) return null;
            const color = DISTRICT_COLORS[district] ?? '#6366f1';
            return (
              <Polygon
                key={district}
                positions={coords}
                pathOptions={{
                  color,
                  fillColor:   color,
                  fillOpacity: 0.18,
                  weight:      2,
                  opacity:     0.8,
                }}
              >
                <Popup>{district}</Popup>
              </Polygon>
            );
          })}
        </MapContainer>
      </div>

      {mode === 'has-flat' && !markerPos && (
        <p className="map-hint">👆 Натисніть на мапу щоб позначити свою квартиру</p>
      )}
    </div>
  );
};

export default MapPanel;