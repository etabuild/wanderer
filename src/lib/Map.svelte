<script lang="ts">
  import { onMount } from 'svelte';
  import L from 'leaflet';
  import 'leaflet/dist/leaflet.css';

  // Svelte 5 Props
  interface Props {
    coords?: [number, number][];
    currentLocation?: [number, number] | null;
    isRecording?: boolean;
    isPlaying?: boolean;
    playbackCoords?: [number, number][];
    onPlaybackComplete?: () => void;
  }

  let {
    coords = [],
    currentLocation = null,
    isRecording = false,
    isPlaying = false,
    playbackCoords = [],
    onPlaybackComplete
  }: Props = $props();

  let mapContainer: HTMLDivElement;
  let map: L.Map | null = null;
  let currentMarker: L.Marker | null = null;

  // Polyline layers for neon glow effect (User's live route)
  let liveGlowBg: L.Polyline | null = null;
  let liveGlowMd: L.Polyline | null = null;
  let liveGlowCore: L.Polyline | null = null;

  // Polyline layers for neon glow effect (Shared route playback)
  let playGlowBg: L.Polyline | null = null;
  let playGlowMd: L.Polyline | null = null;
  let playGlowCore: L.Polyline | null = null;

  // Animation variables
  let animationIndex = 0;
  let animationInterval: number | null = null;
  let playedCoords: [number, number][] = $state([]);

  // Pulse icon using SVG for standard Leaflet marker replacement (fixes bundler asset issues and looks awesome)
  const pulseIcon = L.divIcon({
    className: 'custom-pulse-marker',
    html: `
      <div class="pulse-ring"></div>
      <div class="pulse-dot"></div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  // Initialize Map
  $effect(() => {
    if (!mapContainer) return;

    // Create Map (Default centered at Tokyo if no GPS yet)
    const initialCenter = currentLocation || [35.6762, 139.6503];
    map = L.map(mapContainer, {
      zoomControl: false,
      attributionControl: false
    }).setView(initialCenter, 16);

    // Add CartoDB Dark Matter tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 20
    }).addTo(map);

    // Add customized zoom control at bottom right
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);

    // Initialize Polyline layers with multi-layered neon glowing styles
    const liveGroup = L.featureGroup().addTo(map);
    liveGlowBg = L.polyline([], { color: '#00f0ff', weight: 14, opacity: 0.15, lineCap: 'round', lineJoin: 'round' }).addTo(liveGroup);
    liveGlowMd = L.polyline([], { color: '#00f0ff', weight: 7, opacity: 0.5, lineCap: 'round', lineJoin: 'round' }).addTo(liveGroup);
    liveGlowCore = L.polyline([], { color: '#ffffff', weight: 2.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(liveGroup);

    const playGroup = L.featureGroup().addTo(map);
    playGlowBg = L.polyline([], { color: '#ff007f', weight: 14, opacity: 0.15, lineCap: 'round', lineJoin: 'round' }).addTo(playGroup);
    playGlowMd = L.polyline([], { color: '#ff007f', weight: 7, opacity: 0.5, lineCap: 'round', lineJoin: 'round' }).addTo(playGroup);
    playGlowCore = L.polyline([], { color: '#ffffff', weight: 2.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(playGroup);

    return () => {
      if (map) {
        map.remove();
        map = null;
      }
    };
  });

  // Track Current Location Marker
  $effect(() => {
    if (!map) return;

    if (currentLocation) {
      const [lat, lon] = currentLocation;
      
      if (!currentMarker) {
        currentMarker = L.marker([lat, lon], { icon: pulseIcon }).addTo(map);
      } else {
        currentMarker.setLatLng([lat, lon]);
      }

      // If map has no other graphics or is not recording/playing, pan to current location
      if (coords.length === 0 && !isPlaying) {
        map.panTo([lat, lon]);
      }
    } else {
      if (currentMarker) {
        currentMarker.remove();
        currentMarker = null;
      }
    }
  });

  // Track Live Drawing Coordinates
  $effect(() => {
    if (!map) return;

    const currentCoords = coords;
    
    // Update live polyline layers
    if (liveGlowBg && liveGlowMd && liveGlowCore) {
      liveGlowBg.setLatLngs(currentCoords);
      liveGlowMd.setLatLngs(currentCoords);
      liveGlowCore.setLatLngs(currentCoords);

      // Fit bounds if recording and has coordinates
      if (isRecording && currentCoords.length > 1) {
        const bounds = L.latLngBounds(currentCoords);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
      }
    }
  });

  // Handle Playback Animation for Shared Route
  $effect(() => {
    if (!map) return;

    if (isPlaying && playbackCoords.length > 0) {
      // Clear any previous animations
      stopPlayback();

      // Reset live path display during playback
      if (liveGlowBg && liveGlowMd && liveGlowCore) {
        liveGlowBg.setLatLngs([]);
        liveGlowMd.setLatLngs([]);
        liveGlowCore.setLatLngs([]);
      }

      // Focus map bounds on the playback route
      const bounds = L.latLngBounds(playbackCoords);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });

      // Start animation
      animationIndex = 0;
      playedCoords = [];
      
      const intervalMs = Math.max(10, Math.min(100, 3000 / playbackCoords.length)); // adaptive speed

      animationInterval = window.setInterval(() => {
        if (animationIndex < playbackCoords.length) {
          playedCoords = [...playedCoords, playbackCoords[animationIndex]];
          
          if (playGlowBg && playGlowMd && playGlowCore) {
            playGlowBg.setLatLngs(playedCoords);
            playGlowMd.setLatLngs(playedCoords);
            playGlowCore.setLatLngs(playedCoords);
          }
          
          animationIndex++;
        } else {
          stopPlayback();
          if (onPlaybackComplete) onPlaybackComplete();
        }
      }, intervalMs);
    } else if (!isPlaying) {
      stopPlayback();
      
      // Clear playback lines
      if (playGlowBg && playGlowMd && playGlowCore) {
        playGlowBg.setLatLngs([]);
        playGlowMd.setLatLngs([]);
        playGlowCore.setLatLngs([]);
      }
    }

    return () => {
      stopPlayback();
    };
  });

  function stopPlayback() {
    if (animationInterval !== null) {
      clearInterval(animationInterval);
      animationInterval = null;
    }
  }
</script>

<div class="map-wrapper">
  <div bind:this={mapContainer} class="map-container"></div>
</div>

<style>
  .map-wrapper {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
    overflow: hidden;
  }

  .map-container {
    width: 100%;
    height: 100%;
    background-color: #0d0f12;
  }

  /* Pulse Marker CSS (Injected globally via Leaflet class names) */
  :global(.custom-pulse-marker) {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  :global(.pulse-dot) {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background-color: #00f0ff;
    box-shadow: 0 0 10px #00f0ff, 0 0 20px #00f0ff;
    z-index: 2;
  }

  :global(.pulse-ring) {
    position: absolute;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid #00f0ff;
    opacity: 0.8;
    animation: markerPulse 1.8s infinite ease-out;
    z-index: 1;
  }

  @keyframes markerPulse {
    0% {
      transform: scale(0.4);
      opacity: 1;
    }
    100% {
      transform: scale(1.5);
      opacity: 0;
    }
  }

  /* Make leaflet zoom controls fit the dark premium theme */
  :global(.leaflet-bar) {
    border: none !important;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4) !important;
    border-radius: 12px !important;
    overflow: hidden;
    backdrop-filter: blur(12px);
  }

  :global(.leaflet-bar a) {
    background-color: rgba(20, 24, 30, 0.85) !important;
    color: #e2e8f0 !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important;
    transition: all 0.2s ease;
  }

  :global(.leaflet-bar a:hover) {
    background-color: rgba(0, 240, 255, 0.2) !important;
    color: #00f0ff !important;
  }
</style>
