import '@videojs/html/video/player';
import '@videojs/html/video/neutral-skin';

export function mountNeutralVideo(mount, video) {
  if (!mount.isConnected || mount.firstElementChild !== video || !video.paused ||
      !customElements.get('video-player') || !customElements.get('video-neutral-skin')) return false;
  const player = document.createElement('video-player');
  player.setAttribute('aria-label', video.getAttribute('aria-label') || 'Board video');
  const skin = document.createElement('video-neutral-skin');
  const refresh = () => skin.style.setProperty('--media-controls-before-start',
    mount.matches(':hover, :focus-within') || matchMedia('(hover: none)').matches ? 'visible' : '');
  mount.addEventListener('pointerenter', refresh);
  mount.addEventListener('pointerleave', () => requestAnimationFrame(refresh));
  mount.addEventListener('focusin', refresh);
  mount.addEventListener('focusout', () => requestAnimationFrame(refresh));
  refresh();
  skin.append(video);
  player.append(skin);
  mount.append(player);
  video.controls = false;
  return true;
}
