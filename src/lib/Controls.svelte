<script lang="ts">
  import {
    Play,
    Pause,
    Square,
    Navigation,
    Share2,
    Trash2,
    Sparkles,
    Eye,
    Compass
  } from '@lucide/svelte';

  // Svelte 5 Props
  interface Props {
    isRecording: boolean;
    isPaused: boolean;
    hasCoords: boolean;
    currentLocation: [number, number] | null;
    coordsCount: number;
    distance: number; // in meters
    isPlaying: boolean;
    
    // Actions
    onStart: () => void;
    onPause: () => void;
    onResume: () => void;
    onStop: () => void;
    onClear: () => void;
    onTriggerMock: (shape: 'heart' | 'star' | 'infinity' | 'square') => void;
    onTriggerPlay: () => void;
  }

  let {
    isRecording = false,
    isPaused = false,
    hasCoords = false,
    currentLocation = null,
    coordsCount = 0,
    distance = 0,
    isPlaying = false,
    onStart,
    onPause,
    onResume,
    onStop,
    onClear,
    onTriggerMock,
    onTriggerPlay
  }: Props = $props();

  let showMockMenu = $state(false);

  // Format distance cleanly
  const formattedDistance = $derived(
    distance >= 1000 
      ? `${(distance / 1000).toFixed(2)} km`
      : `${Math.round(distance)} m`
  );
</script>

<div class="controls-overlay">
  <!-- Top Header / App Title -->
  <div class="glass-panel header-panel">
    <div class="brand">
      <div class="pulse-indicator {isRecording && !isPaused ? 'active' : ''}"></div>
      <h1>Walking Art</h1>
    </div>
    <div class="gps-status {currentLocation ? 'gps-ok' : ''}">
      <Compass size={14} class="status-icon" />
      <span>{currentLocation ? 'GPS ACTIVE' : 'WAITING FOR GPS'}</span>
    </div>
  </div>

  <!-- Realtime Stats Bar -->
  {#if isRecording || hasCoords}
    <div class="glass-panel stats-panel">
      <div class="stat-item">
        <span class="stat-label">DISTANCE</span>
        <span class="stat-value">{formattedDistance}</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <span class="stat-label">WAYPOINTS</span>
        <span class="stat-value">{coordsCount}</span>
      </div>
    </div>
  {/if}

  <!-- Main Bottom Controls -->
  <div class="bottom-controls">
    
    <!-- Simulation / Mock Menu Trigger -->
    {#if !isRecording && !isPlaying}
      <div class="mock-trigger-container">
        <button 
          class="btn btn-secondary btn-icon" 
          onclick={() => showMockMenu = !showMockMenu}
          title="Simulate walking route"
        >
          <Sparkles size={20} />
          <span>{showMockMenu ? 'Close Simulator' : 'Mock Simulator'}</span>
        </button>

        {#if showMockMenu}
          <div class="glass-panel mock-dropdown fade-in">
            <span class="dropdown-title">Choose a Walking Route:</span>
            <button class="mock-option" onclick={() => { onTriggerMock('heart'); showMockMenu = false; }}>
              💖 Walking Heart
            </button>
            <button class="mock-option" onclick={() => { onTriggerMock('star'); showMockMenu = false; }}>
              ⭐ Walking Star
            </button>
            <button class="mock-option" onclick={() => { onTriggerMock('infinity'); showMockMenu = false; }}>
              ♾️ Walking Infinity
            </button>
            <button class="mock-option" onclick={() => { onTriggerMock('square'); showMockMenu = false; }}>
              ⏹️ Walking Square
            </button>
          </div>
        {/if}
      </div>
    {/if}

    <!-- Action Buttons Panel -->
    <div class="glass-panel action-panel">
      <!-- Recording / Track Action -->
      {#if !isRecording}
        <!-- Initial State: Start Walk -->
        {#if hasCoords && !isPlaying}
          <button class="btn btn-primary btn-play animate-pulse" onclick={onTriggerPlay}>
            <Eye size={20} />
            <span>Replay Route</span>
          </button>
          
          <button class="btn btn-success" onclick={onStart}>
            <Play size={20} />
            <span>Draw New Route</span>
          </button>
        {:else if isPlaying}
          <button class="btn btn-danger" onclick={onStop}>
            <Square size={20} />
            <span>Stop Replay</span>
          </button>
        {:else}
          <button class="btn btn-success btn-large" onclick={onStart}>
            <Play size={24} />
            <span>Start Walking Draw</span>
          </button>
        {/if}
      {:else}
        <!-- Active Recording Controls -->
        {#if !isPaused}
          <button class="btn btn-warning" onclick={onPause}>
            <Pause size={20} />
            <span>Pause</span>
          </button>
        {:else}
          <button class="btn btn-success" onclick={onResume}>
            <Play size={20} />
            <span>Resume</span>
          </button>
        {/if}

        <button class="btn btn-danger" onclick={onStop}>
          <Square size={20} />
          <span>Finish & Share</span>
        </button>
      {/if}

      <!-- Reset / Clear Action -->
      {#if hasCoords && !isRecording && !isPlaying}
        <button class="btn btn-danger btn-icon" onclick={onClear} title="Clear Current Route">
          <Trash2 size={20} />
        </button>
      {/if}
    </div>
  </div>
</div>

<style>
  .controls-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 10;
    pointer-events: none; /* Let clicks pass through to map */
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 16px;
    box-sizing: border-box;
    font-family: system-ui, -apple-system, sans-serif;
  }

  /* Shared Glassmorphism Panel Style */
  .glass-panel {
    pointer-events: auto; /* Re-enable clicks */
    background: rgba(20, 24, 30, 0.75);
    backdrop-filter: blur(16px) saturate(180%);
    -webkit-backdrop-filter: blur(16px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    border-radius: 16px;
    color: #f8fafc;
  }

  /* Top Header Component */
  .header-panel {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 18px;
    align-self: center;
    width: 100%;
    max-width: 480px;
    margin-top: env(safe-area-inset-top, 0px);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .brand h1 {
    font-size: 18px;
    font-weight: 700;
    margin: 0;
    letter-spacing: 0.5px;
    background: linear-gradient(135deg, #ffffff 30%, #a5f3fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .pulse-indicator {
    width: 8px;
    height: 8px;
    background-color: #ef4444;
    border-radius: 50%;
  }

  .pulse-indicator.active {
    background-color: #22c55e;
    box-shadow: 0 0 8px #22c55e;
    animation: blink 1.2s infinite ease-in-out;
  }

  @keyframes blink {
    0%, 100% { opacity: 0.3; }
    50% { opacity: 1; }
  }

  .gps-status {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    font-weight: 600;
    color: #94a3b8;
    background: rgba(255, 255, 255, 0.04);
    padding: 4px 8px;
    border-radius: 9999px;
    border: 1px solid rgba(255, 255, 255, 0.05);
  }

  :global(.status-icon) {
    animation: rotateCompass 4s infinite linear;
  }

  @keyframes rotateCompass {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .gps-status.gps-ok {
    color: #00f0ff;
    border-color: rgba(0, 240, 255, 0.2);
    background: rgba(0, 240, 255, 0.05);
    box-shadow: 0 0 10px rgba(0, 240, 255, 0.1);
  }

  /* Stats Overlay */
  .stats-panel {
    display: flex;
    justify-content: space-around;
    padding: 12px;
    align-self: center;
    width: 80%;
    max-width: 320px;
    margin-top: 10px;
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .stat-label {
    font-size: 9px;
    font-weight: 700;
    color: #64748b;
    letter-spacing: 1px;
    margin-bottom: 2px;
  }

  .stat-value {
    font-size: 16px;
    font-weight: 700;
    color: #f1f5f9;
  }

  .stat-divider {
    width: 1px;
    background-color: rgba(255, 255, 255, 0.08);
  }

  /* Bottom Panel Components */
  .bottom-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    width: 100%;
    max-width: 480px;
    align-self: center;
    margin-bottom: env(safe-area-inset-bottom, 0px);
  }

  .action-panel {
    display: flex;
    width: 100%;
    padding: 12px;
    gap: 10px;
    justify-content: center;
    box-sizing: border-box;
  }

  /* Mock Simulator Dropdown */
  .mock-trigger-container {
    position: relative;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .mock-dropdown {
    position: absolute;
    bottom: calc(100% + 8px);
    width: 90%;
    max-width: 300px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 100;
  }

  .dropdown-title {
    font-size: 11px;
    font-weight: 700;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
    display: block;
    text-align: center;
  }

  .mock-option {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.06);
    color: #e2e8f0;
    padding: 10px 14px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .mock-option:hover {
    background: rgba(0, 240, 255, 0.15);
    border-color: #00f0ff;
    color: #ffffff;
  }

  /* Button Base Styles */
  .btn {
    border: none;
    border-radius: 12px;
    padding: 12px 18px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: #ffffff;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    outline: none;
    flex: 1;
    pointer-events: auto;
  }

  .btn-large {
    padding: 16px 24px;
    font-size: 16px;
    border-radius: 16px;
  }

  .btn-icon {
    flex: 0 0 auto;
    width: 48px;
    height: 48px;
    padding: 0;
    border-radius: 12px;
  }

  /* Button Variations */
  .btn-success {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    box-shadow: 0 4px 15px rgba(16, 185, 129, 0.3);
  }

  .btn-success:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(16, 185, 129, 0.5);
  }

  .btn-success:active {
    transform: translateY(0);
  }

  .btn-danger {
    background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
    box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3);
  }

  .btn-danger:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(239, 68, 68, 0.5);
  }

  .btn-danger:active {
    transform: translateY(0);
  }

  .btn-warning {
    background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    box-shadow: 0 4px 15px rgba(245, 158, 11, 0.3);
  }

  .btn-warning:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(245, 158, 11, 0.5);
  }

  .btn-primary {
    background: linear-gradient(135deg, #ff007f 0%, #d80064 100%);
    box-shadow: 0 4px 15px rgba(255, 0, 127, 0.3);
  }

  .btn-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(255, 0, 127, 0.5);
  }

  .btn-secondary {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #e2e8f0;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }

  .btn-secondary:hover {
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.2);
    transform: translateY(-2px);
  }

  /* Micro-animations */
  .fade-in {
    animation: fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px) scale(0.95); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  .animate-pulse {
    animation: btnPulse 2s infinite cubic-bezier(0.4, 0, 0.6, 1);
  }

  @keyframes btnPulse {
    0%, 100% { opacity: 1; transform: translateY(0); }
    50% { opacity: 0.95; transform: translateY(-2px); box-shadow: 0 8px 25px rgba(255, 0, 127, 0.6); }
  }
</style>
