import React, { useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import { soundEngine } from '../utils/soundEngine';
import { Volume2, VolumeX, Music, X, Minimize2, Maximize2, Radio } from 'lucide-react';

export interface MediaEmbed {
  provider: 'youtube' | 'spotify';
  embedUrl: string;
  title: string;
}

export function parseMediaEmbedUrl(raw: string): MediaEmbed | null {
  const input = raw.trim();
  if (!input) return null;

  try {
    const url = new URL(input.startsWith('http') ? input : `https://${input}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube
    if (host === 'youtu.be') {
      const vid = url.pathname.replace('/', '').trim();
      if (vid) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(vid)}?autoplay=1`,
          title: 'YouTube Track',
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const listId = url.searchParams.get('list');
      const vid = url.searchParams.get('v');
      if (listId && !vid) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&autoplay=1`,
          title: 'YouTube Playlist',
        };
      }
      if (vid) {
        const listSuffix = listId ? `&list=${encodeURIComponent(listId)}` : '';
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(vid)}?autoplay=1${listSuffix}`,
          title: 'YouTube Video',
        };
      }
    }

    // Spotify
    if (host === 'open.spotify.com') {
      const parts = url.pathname.split('/').filter(Boolean);
      // Handle optional /intl-xx/ prefix
      const cleanParts = parts[0]?.startsWith('intl-') ? parts.slice(1) : parts;
      const type = cleanParts[0];
      const id = cleanParts[1];
      if ((type === 'track' || type === 'playlist' || type === 'album') && id) {
        return {
          provider: 'spotify',
          embedUrl: `https://open.spotify.com/embed/${type}/${encodeURIComponent(id)}?utm_source=generator&theme=0`,
          title: `Spotify ${type.toUpperCase()}`,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

const QUICK_PRESETS: { label: string; url: string; badge: string }[] = [
  {
    label: 'Synthwave Gaming Mix',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    badge: 'YT',
  },
  {
    label: 'Lofi Hip Hop Beats',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    badge: 'YT',
  },
  {
    label: 'Spotify Synthwave Arcade',
    url: 'https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM',
    badge: 'SPOTIFY',
  },
];

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMedia: MediaEmbed | null;
  onSelectMedia: (media: MediaEmbed | null) => void;
  t: TranslationDict;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  isOpen,
  onClose,
  activeMedia,
  onSelectMedia,
  t,
}) => {
  const initial = soundEngine.getSettings();
  const [muted, setMuted] = useState(initial.muted);
  const [sfxEnabled, setSfxEnabled] = useState(initial.sfxEnabled);
  const [sfxVol, setSfxVol] = useState(Math.round(initial.sfxVolume * 100));
  const [bgmEnabled, setBgmEnabled] = useState(initial.bgmEnabled);
  const [bgmVol, setBgmVol] = useState(Math.round(initial.bgmVolume * 100));
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleToggleMute = () => {
    soundEngine.unlockAudio();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleSfx = () => {
    soundEngine.unlockAudio();
    const next = !sfxEnabled;
    setSfxEnabled(next);
    soundEngine.setSfxEnabled(next);
    if (next) soundEngine.playPodPickup();
  };

  const handleSfxVol = (val: number) => {
    soundEngine.unlockAudio();
    setSfxVol(val);
    soundEngine.setSfxVolume(val / 100);
  };

  const handleToggleBgm = () => {
    soundEngine.unlockAudio();
    const next = soundEngine.toggleChiptuneBgm(!bgmEnabled);
    setBgmEnabled(next);
  };

  const handleBgmVol = (val: number) => {
    soundEngine.unlockAudio();
    setBgmVol(val);
    soundEngine.setBgmVolume(val / 100);
  };

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseMediaEmbedUrl(urlInput);
    if (!parsed) {
      setUrlError('URL inválida. Usa youtube.com/watch?v=..., youtu.be/... o open.spotify.com/...');
      return;
    }
    setUrlError(null);
    onSelectMedia(parsed);
    setUrlInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-lg pixel-box-green bg-[#0f172a] p-4 sm:p-5 relative">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-[#22c55e]" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.audio.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Global Mute */}
          <div className="flex items-center justify-between bg-[#090d16] border border-slate-700 p-2.5">
            <span className="font-bold text-slate-200 flex items-center gap-2">
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#22c55e]" />
              )}
              {t.audio.muteAll}
            </span>
            <button
              type="button"
              onClick={handleToggleMute}
              className={`pixel-btn px-3 py-1 font-bold border cursor-pointer ${
                muted
                  ? 'bg-rose-500 border-rose-300 text-white'
                  : 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
              }`}
            >
              {muted ? 'MUTED' : 'ACTIVE'}
            </button>
          </div>

          {/* 16-Bit SFX Volume */}
          <div className="bg-[#090d16] border border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">{t.audio.sfxLabel}</span>
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                  sfxEnabled
                    ? 'border-[#22c55e] bg-[#22c55e]/20 text-[#22c55e]'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                {sfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sfxVol}
              onChange={(e) => handleSfxVol(Number(e.target.value))}
              className="w-full accent-[#22c55e] cursor-pointer"
            />
          </div>

          {/* Internal 16-Bit Chiptune BGM */}
          <div className="bg-[#090d16] border border-slate-700 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">{t.audio.chiptuneLabel}</span>
              <button
                type="button"
                onClick={handleToggleBgm}
                className={`px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                  bgmEnabled
                    ? 'border-[#9333ea] bg-[#9333ea]/30 text-purple-200'
                    : 'border-slate-700 bg-slate-800 text-slate-400'
                }`}
              >
                {bgmEnabled ? 'PLAYING' : 'OFF'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={bgmVol}
              onChange={(e) => handleBgmVol(Number(e.target.value))}
              className="w-full accent-[#9333ea] cursor-pointer"
            />
          </div>

          {/* Connect YouTube / Spotify */}
          <div className="bg-[#090d16] border-2 border-[#9333ea]/60 p-3 space-y-2.5">
            <div className="font-pixel text-[10px] text-purple-300 flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-[#22c55e]" />
              <span>{t.audio.mediaTitle}</span>
            </div>

            <form onSubmit={handleLoadUrl} className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder={t.audio.mediaPlaceholder}
                className="flex-1 bg-slate-900 border border-slate-700 focus:border-[#22c55e] outline-none px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="pixel-btn bg-[#22c55e] border border-emerald-300 text-[#090d16] px-3 py-1.5 font-bold cursor-pointer"
              >
                {t.audio.loadMedia}
              </button>
            </form>

            {urlError && <div className="text-[11px] text-rose-400">{urlError}</div>}

            <div>
              <div className="text-[10px] text-slate-400 mb-1.5">{t.audio.quickPresets}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const parsed = parseMediaEmbedUrl(preset.url);
                      if (parsed) {
                        onSelectMedia({ ...parsed, title: preset.label });
                      }
                    }}
                    className="p-2 border border-slate-700 bg-slate-900 hover:border-[#22c55e] text-left cursor-pointer"
                  >
                    <span className="text-[9px] font-bold px-1 py-0.5 bg-[#9333ea]/30 text-purple-200">
                      {preset.badge}
                    </span>
                    <div className="text-[10px] font-bold text-white mt-1 truncate">
                      {preset.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {activeMedia && (
              <div className="text-[11px] text-[#22c55e] flex items-center justify-between pt-1">
                <span>▶ {activeMedia.title}</span>
                <button
                  type="button"
                  onClick={() => onSelectMedia(null)}
                  className="text-rose-400 underline cursor-pointer"
                >
                  {t.audio.closePlayer}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface PersistentMediaPlayerProps {
  media: MediaEmbed | null;
  onClose: () => void;
  t: TranslationDict;
}

export const PersistentMediaPlayer: React.FC<PersistentMediaPlayerProps> = ({
  media,
  onClose,
  t,
}) => {
  const [minimized, setMinimized] = useState(false);
  if (!media) return null;

  return (
    <div className="fixed bottom-3 right-3 z-40 w-72 sm:w-80 pixel-box-purple bg-[#090d16] shadow-2xl">
      <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#0f172a] border-b border-slate-800 text-[10px]">
        <span className="font-bold text-[#22c55e] truncate">
          🎵 {media.title}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            className="text-slate-300 hover:text-white cursor-pointer"
            title={t.audio.minimize}
          >
            {minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-rose-400 cursor-pointer"
            title={t.audio.closePlayer}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className={minimized ? 'h-0 overflow-hidden' : 'h-40'}>
        <iframe
          src={media.embedUrl}
          title={media.title}
          width="100%"
          height="160"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="border-0 w-full h-full"
        />
      </div>
    </div>
  );
};
