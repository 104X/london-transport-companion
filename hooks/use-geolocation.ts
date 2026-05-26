"use client";

import { useState } from "react";

interface GeolocationState {
  coords?: {
    latitude: number;
    longitude: number;
  };
  error?: string;
  loading: boolean;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({ loading: false });

  const requestLocation = () => {
    if (!("geolocation" in navigator)) {
      setState({ loading: false, error: "Geolocation is not available on this device." });
      return;
    }

    setState({ loading: true });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          loading: false,
          coords: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
        });
      },
      (error) => {
        setState({ loading: false, error: error.message });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  return { ...state, requestLocation };
}
