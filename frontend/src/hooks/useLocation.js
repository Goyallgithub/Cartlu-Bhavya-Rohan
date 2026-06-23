import { useState, useEffect, useCallback } from 'react';

export function useLocation() {
  const [location, setLocation] = useState({ lat: null, lng: null, error: null, loading: true });

  const requestLocation = useCallback(() => {
    setLocation((prev) => ({ ...prev, loading: true, error: null }));

    if (!navigator.geolocation) {
      setLocation({ lat: 28.6139, lng: 77.209, error: 'Geolocation not supported. Using Delhi default.', loading: false });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          error: null,
          loading: false,
        });
      },
      (err) => {
        setLocation({
          lat: 28.6139,
          lng: 77.209,
          error: err.message || 'Location permission denied. Using Delhi default.',
          loading: false,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  return { ...location, refresh: requestLocation };
}
