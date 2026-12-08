import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Pharmacy } from '../../types';
import { FreshnessBadge } from '../ui/FreshnessBadge';
import { PriceCell } from '../ui/PriceCell';
import { Navigation } from 'lucide-react';

// Custom icons based on pharmacy type and freshness
const createCustomIcon = (isPmbjp: boolean, freshness: string) => {
  const bgColor = isPmbjp ? '#059669' : freshness === 'FRESH' ? '#10b981' : freshness === 'AGING' ? '#f59e0b' : '#ef4444';
  const label = isPmbjp ? 'PMBJP' : 'Rx';

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${bgColor};
        color: white;
        border: 2px solid white;
        border-radius: 50%;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 11px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
        cursor: pointer;
      ">
        ${label}
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
};

function MapRecenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], 13);
  }, [lat, lng, map]);
  return null;
}

interface NearbyMapProps {
  center: [number, number];
  pharmacies: Pharmacy[];
  selectedPharmacy?: Pharmacy | null;
  onSelectPharmacy?: (pharmacy: Pharmacy) => void;
}

export const NearbyMap: React.FC<NearbyMapProps> = ({
  center,
  pharmacies,
  selectedPharmacy,
  onSelectPharmacy,
}) => {
  const mapCenter = selectedPharmacy ? [selectedPharmacy.lat, selectedPharmacy.lng] as [number, number] : center;

  return (
    <div className="w-full h-full min-h-[450px] rounded-3xl overflow-hidden border border-slate-200/90 shadow-card relative z-10 bg-white">
      <MapContainer
        center={mapCenter}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', minHeight: '450px' }}
      >
        <MapRecenter lat={mapCenter[0]} lng={mapCenter[1]} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* PostGIS spatial search radius ring */}
        <Circle
          center={center}
          radius={5000}
          pathOptions={{
            color: '#059669',
            weight: 1.5,
            opacity: 0.55,
            fillColor: '#10b981',
            fillOpacity: 0.08,
          }}
        />

        {/* User location marker */}
        <Marker
          position={center}
          icon={L.divIcon({
            className: 'user-location-marker',
            html: `
              <div style="
                background-color: #2563eb;
                width: 16px;
                height: 16px;
                border-radius: 50%;
                border: 3px solid white;
                box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.3);
              "></div>
            `,
            iconSize: [16, 16],
            iconAnchor: [8, 8],
          })}
        >
          <Popup>
            <div className="p-1 font-sans text-xs">
              <strong className="block font-semibold">Your Location</strong>
            </div>
          </Popup>
        </Marker>

        {/* Pharmacy markers */}
        {pharmacies.map((pharmacy) => (
          <Marker
            key={pharmacy.id}
            position={[pharmacy.lat, pharmacy.lng]}
            icon={createCustomIcon(pharmacy.isPmbjp, pharmacy.freshness)}
            eventHandlers={{
              click: () => onSelectPharmacy?.(pharmacy),
            }}
          >
            <Popup>
              <div className="p-2 space-y-2 max-w-xs font-sans">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <strong className="text-sm font-bold text-slate-900 block leading-tight">
                    {pharmacy.name}
                  </strong>
                  {pharmacy.isPmbjp && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      PMBJP Kendra
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-snug">{pharmacy.address}</p>

                <div className="flex items-center gap-2">
                  <FreshnessBadge freshness={pharmacy.freshness} />
                </div>

                {pharmacy.pricePaise && (
                  <div className="text-xs flex items-center justify-between">
                    <span className="text-slate-500">Available at:</span>
                    <PriceCell paise={pharmacy.pricePaise} size="md" />
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {pharmacy.distanceKm} km away
                  </span>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.lat},${pharmacy.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-md min-h-[36px]"
                  >
                    <Navigation className="w-3 h-3" aria-hidden="true" />
                    <span>Navigate</span>
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default NearbyMap;
