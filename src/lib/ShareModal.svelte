<script lang="ts">
  import { X, Copy, Check, Share2, Award } from '@lucide/svelte';

  // Svelte 5 Props
  interface Props {
    isOpen: boolean;
    shareUrl: string;
    onClose: () => void;
  }

  let { isOpen = false, shareUrl = '', onClose }: Props = $props();

  let copied = $state(false);

  // Copy to clipboard fallback
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
      setTimeout(() => copied = false, 2000);
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  }

  // Native Web Share API
  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Walking Art',
          text: 'Look at the amazing GPS art I drew by walking! Click to see the route draw on the map!',
          url: shareUrl
        });
      } catch (err) {
        console.log('User cancelled or native share failed:', err);
      }
    } else {
      // Fallback: Trigger copy
      handleCopy();
    }
  }
</script>

{#if isOpen}
  <div class="modal-backdrop fade-in" onclick={onClose}>
    <!-- Prevent modal clicks from closing it -->
    <div class="glass-modal slide-up" onclick={(e) => e.stopPropagation()}>
      
      <!-- Close button -->
      <button class="close-btn" onclick={onClose}>
        <X size={20} />
      </button>

      <!-- Icon header -->
      <div class="modal-header">
        <div class="award-icon-container">
          <Award size={36} class="award-icon" />
        </div>
        <h2>Walking Art Completed!</h2>
        <p>Your walking shape is ready to be shared with friends.</p>
      </div>

      <!-- URL display container -->
      <div class="url-container">
        <input type="text" readonly value={shareUrl} class="url-input" />
        <button class="btn-action copy-btn {copied ? 'success' : ''}" onclick={handleCopy}>
          {#if copied}
            <Check size={18} />
            <span>Copied!</span>
          {:else}
            <Copy size={18} />
            <span>Copy Link</span>
          {/if}
        </button>
      </div>

      <!-- Action Footer -->
      <div class="modal-actions">
        <button class="btn-share-native" onclick={handleNativeShare}>
          <Share2 size={20} />
          <span>Share to LINE / SNS</span>
        </button>
      </div>

      <!-- Secondary info -->
      <div class="modal-footer-info">
        <span>Anyone with the link can watch your route animate on the map. No app install or sign-up required!</span>
      </div>

    </div>
  </div>
{/if}

<style>
  /* Backdrop overlay */
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(8, 10, 12, 0.7);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    z-index: 1000;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    box-sizing: border-box;
    font-family: system-ui, -apple-system, sans-serif;
  }

  /* Modal Card */
  .glass-modal {
    background: rgba(22, 28, 36, 0.85);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
    border-radius: 24px;
    width: 100%;
    max-width: 420px;
    padding: 32px 24px;
    box-sizing: border-box;
    position: relative;
    color: #f8fafc;
  }

  /* Close Button */
  .close-btn {
    position: absolute;
    top: 18px;
    right: 18px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.05);
    color: #94a3b8;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    transform: rotate(90deg);
  }

  /* Header elements */
  .modal-header {
    text-align: center;
    margin-bottom: 28px;
  }

  .award-icon-container {
    width: 72px;
    height: 72px;
    background: rgba(0, 240, 255, 0.1);
    border: 2px solid rgba(0, 240, 255, 0.2);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 16px auto;
    box-shadow: 0 0 20px rgba(0, 240, 255, 0.2);
  }

  :global(.award-icon) {
    color: #00f0ff;
    animation: bounceAward 2.5s infinite ease-in-out;
  }

  @keyframes bounceAward {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }

  .modal-header h2 {
    font-size: 20px;
    font-weight: 800;
    margin: 0 0 8px 0;
    letter-spacing: 0.5px;
    background: linear-gradient(135deg, #ffffff 40%, #00f0ff 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .modal-header p {
    font-size: 13px;
    color: #94a3b8;
    margin: 0;
    line-height: 1.5;
  }

  /* URL link sharing field */
  .url-container {
    display: flex;
    background: rgba(8, 10, 12, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 6px;
    align-items: center;
    gap: 8px;
    margin-bottom: 20px;
  }

  .url-input {
    flex: 1;
    background: none;
    border: none;
    outline: none;
    color: #cbd5e1;
    font-size: 12px;
    padding: 8px 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }

  .btn-action {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #e2e8f0;
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    transition: all 0.2s ease;
  }

  .btn-action:hover {
    background: rgba(255, 255, 255, 0.15);
    transform: translateY(-1px);
  }

  .btn-action.success {
    background: rgba(34, 197, 94, 0.2);
    border-color: #22c55e;
    color: #22c55e;
  }

  /* Native Share Button */
  .btn-share-native {
    width: 100%;
    border: none;
    background: linear-gradient(135deg, #00f0ff 0%, #0072ff 100%);
    color: #ffffff;
    padding: 14px 20px;
    font-size: 15px;
    font-weight: 800;
    border-radius: 12px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    box-shadow: 0 4px 20px rgba(0, 240, 255, 0.35);
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .btn-share-native:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 25px rgba(0, 240, 255, 0.55);
  }

  .btn-share-native:active {
    transform: translateY(0);
  }

  /* Secondary footer text */
  .modal-footer-info {
    text-align: center;
    font-size: 10.5px;
    line-height: 1.4;
    color: #64748b;
    margin-top: 24px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    padding-top: 16px;
  }

  /* Animations */
  .fade-in {
    animation: backdropFadeIn 0.25s ease-out forwards;
  }

  .slide-up {
    animation: modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes backdropFadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes modalSlideUp {
    from { opacity: 0; transform: translateY(30px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
