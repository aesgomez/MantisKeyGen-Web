import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { LatLng } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.divIcon({
  html: `<div style="background-color: #3b82f6; width: 25px; height: 25px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 3px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
  iconSize: [25, 25],
  iconAnchor: [12, 24],
  className: 'custom-div-icon'
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapSelectorProps {
  latitude?: number;
  longitude?: number;
  onLocationChange: (lat: number, lng: number) => void;
  height?: string;
}

interface LocationMarkerProps {
  position: LatLng | null;
  onLocationChange: (lat: number, lng: number) => void;
}

const LocationMarker: React.FC<LocationMarkerProps> = ({ position, onLocationChange }) => {
  const map = useMapEvents({
    click(e) {
      onLocationChange(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom());
    }
  }, [position, map]);

  return position === null ? null : (
    <Marker position={position} />
  );
};

export const MapSelector: React.FC<MapSelectorProps> = ({ 
  latitude, 
  longitude, 
  onLocationChange, 
  height = "300px" 
}) => {
  const [position, setPosition] = useState<LatLng | null>(null);

  useEffect(() => {
    if (latitude !== undefined && longitude !== undefined && !isNaN(latitude) && !isNaN(longitude)) {
      setPosition(new LatLng(latitude, longitude));
    } else {
      setPosition(null);
    }
  }, [latitude, longitude]);

  const handleLocationChange = (lat: number, lng: number) => {
    const newPosition = new LatLng(lat, lng);
    setPosition(newPosition);
    onLocationChange(lat, lng);
  };

  // Default center (Madrid, Spain)
  const defaultCenter: [number, number] = [4.7109, -74.0721];
  const center: [number, number] = position ? [position.lat, position.lng] : defaultCenter;

  return (
    <div className="w-full border border-gray-300 rounded-lg overflow-hidden" style={{ height }}>
      <MapContainer
        center={center}
        zoom={position ? 15 : 6}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker 
          position={position} 
          onLocationChange={handleLocationChange}
        />
      </MapContainer>
      <div className="bg-gray-50 px-3 py-2 text-xs text-gray-600 border-t">
        <div className="flex items-center justify-between">
          <span>🗺️ Haga clic en el mapa para establecer la ubicación</span>
          {position && (
            <span className="font-mono">
              {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};