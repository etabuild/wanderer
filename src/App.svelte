<script lang="ts">
  import { onMount } from 'svelte';
  import Map from './lib/Map.svelte';
  import Controls from './lib/Controls.svelte';
  import ShareModal from './lib/ShareModal.svelte';
  import { compressRoute, decompressRoute } from './lib/utils/share';
  import { generateMockRoute } from './lib/utils/mock';

  // --- Reactive States (Svelte 5 Runes) ---
  let coords: [number, number][] = $state([]);
  let currentLocation: [number, number] | null = $state(null);
  
  let isRecording = $state(false);
  let isPaused = $state(false);
  let isPlaying = $state(false);
  
  let playbackCoords: [number, number][] = $state([]);
  let distance = $state(0); // in meters
  
  let shareUrl = $state('');
  let showShareModal = $state(false);

  let gpsWatcherId: number | null = null;
  let mockInterval: number | null = null;

  // --- Haversine Distance Calculation ---
  function calculateDistance(coord1: [number, number], coord2: [number, number]): number {
    const R = 6371e3; // Earth radius in meters
    const lat1 = (coord1[0] * Math.PI) / 180;
    const lat2 = (coord2[0] * Math.PI) / 180;
    const deltaLat = ((coord2[0] - coord1[0]) * Math.PI) / 180;
    const deltaLon = ((coord2[1] - coord1[1]) * Math.PI) / 180;

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(deltaLon / 2) *
        Math.sin(deltaLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // in meters
  }

  // --- URL Share Parameters Parsing on Mount ---
  $effect(() => {
    // Check if URL has a compressed route
    const params = new URLSearchParams(window.location.search);
    const compressedRoute = params.get('route');

    if (compressedRoute) {
      const decoded = decompressRoute(compressedRoute);
      if (decoded && decoded.coords.length > 0) {
        playbackCoords = decoded.coords;
        isPlaying = true;
      }
    }

    // Try to get initial current location once on launch
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          currentLocation = [pos.coords.latitude, pos.coords.longitude];
        },
        (err) => console.log('Initial location lookup failed:', err),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
  });

  // --- Action Handlers ---

  // Start Drawing Route
  function startRecording() {
    clearRoute();
    isRecording = true;
    isPaused = false;
    isPlaying = false;
    distance = 0;

    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    // Start watching physical GPS
    gpsWatcherId = navigator.geolocation.watchPosition(
      (position) => {
        // Filter out highly inaccurate coordinates (GPS noise)
        if (position.coords.accuracy > 30) return;

        const newCoord: [number, number] = [
          position.coords.latitude,
          position.coords.longitude
        ];

        currentLocation = newCoord;

        if (isRecording && !isPaused) {
          if (coords.length > 0) {
            const lastCoord = coords[coords.length - 1];
            const distIncrement = calculateDistance(lastCoord, newCoord);

            // Filter out tiny jitter/drift movements (static drift when standing still)
            if (distIncrement < 2.5) return;

            distance += distIncrement;
          }
          coords = [...coords, newCoord];
        }
      },
      (error) => {
        console.error('GPS tracking error:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }

  // Pause Recording
  function pauseRecording() {
    isPaused = true;
  }

  // Resume Recording
  function resumeRecording() {
    isPaused = false;
  }

  // Finish Recording & Generate Share URL
  function stopRecording() {
    // Stop GPS watching
    if (gpsWatcherId !== null) {
      navigator.geolocation.clearWatch(gpsWatcherId);
      gpsWatcherId = null;
    }

    // Stop mock animation if running
    if (mockInterval !== null) {
      clearInterval(mockInterval);
      mockInterval = null;
    }

    isRecording = false;
    isPaused = false;

    if (coords.length < 2) {
      alert('You need to draw a shape with at least 2 points before sharing!');
      return;
    }

    // Compress route and build share URL
    const compressed = compressRoute({ coords });
    
    // Clear URL search params first to build clean base origin URL
    const cleanOrigin = window.location.origin + window.location.pathname;
    shareUrl = `${cleanOrigin}?route=${compressed}`;
    showShareModal = true;
  }

  // Reset current drawing
  function clearRoute() {
    coords = [];
    distance = 0;
    shareUrl = '';
    playbackCoords = [];
    isPlaying = false;
  }

  // Playback completed callback
  function handlePlaybackComplete() {
    isPlaying = false;
  }

  // Trigger playback again manually
  function triggerPlayback() {
    if (coords.length > 0) {
      playbackCoords = coords;
      isPlaying = true;
    }
  }

  // --- Debug Simulator Trigger (Mock walk) ---
  function triggerMockWalk(shape: 'heart' | 'star' | 'infinity' | 'square') {
    clearRoute();
    isRecording = true;
    isPaused = false;

    // Use current location as center, or fallback to central Tokyo
    const center: [number, number] = currentLocation || [35.6762, 139.6503];
    const generatedPath = generateMockRoute(shape, center);

    let currentIndex = 0;
    distance = 0;

    // Simulate step-by-step walking
    mockInterval = window.setInterval(() => {
      if (currentIndex < generatedPath.length) {
        const newCoord = generatedPath[currentIndex];
        currentLocation = newCoord;

        if (coords.length > 0) {
          const lastCoord = coords[coords.length - 1];
          distance += calculateDistance(lastCoord, newCoord);
        }
        
        coords = [...coords, newCoord];
        currentIndex++;
      } else {
        // Finished simulation
        stopRecording();
      }
    }, 120); // Simulates walking fast
  }
</script>

<main class="app-layout">
  <!-- Map Engine Component -->
  <Map
    {coords}
    {currentLocation}
    {isRecording}
    {isPlaying}
    {playbackCoords}
    onPlaybackComplete={handlePlaybackComplete}
  />

  <!-- Control HUD Overlay -->
  <Controls
    {isRecording}
    {isPaused}
    hasCoords={coords.length > 0}
    {currentLocation}
    coordsCount={coords.length}
    {distance}
    {isPlaying}
    onStart={startRecording}
    onPause={pauseRecording}
    onResume={resumeRecording}
    onStop={stopRecording}
    onClear={clearRoute}
    onTriggerMock={triggerMockWalk}
    onTriggerPlay={triggerPlayback}
  />

  <!-- Completion & Share Modal Dialog -->
  <ShareModal
    isOpen={showShareModal}
    {shareUrl}
    onClose={() => showShareModal = false}
  />
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background-color: #0d0f12;
  }

  .app-layout {
    position: relative;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
  }
</style>
