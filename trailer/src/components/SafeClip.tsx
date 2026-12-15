import React from 'react';
import {
  Audio,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {
  AUDIO,
  CLIP_FALLBACK_SPRITES,
  CLIPS,
  GECKO_SPRITES,
  type ClipKey,
} from '../manifest';
import { AVAILABLE_AUDIO, AVAILABLE_CLIPS } from '../mediaConfig';
import {
  CREAM,
  CRIMSON,
  DURATION_FRAMES,
  FONT_MONO,
  FONT_PIXEL,
  FPS,
  GECKO_GREEN,
  HARD_SHADOW,
  OBSIDIAN,
  PIXEL_BORDER,
} from '../theme';

export interface SafeClipProps {
  clipKey: ClipKey;
  fallbackLabel: string;
  accentColor?: string;
  style?: React.CSSProperties;
  videoStyle?: React.CSSProperties;
  startFrom?: number;
  muted?: boolean;
  volume?: number;
  playbackRate?: number;
}

const CLIP_GECKO_INDEX: Record<ClipKey, number> = {
  lands: 0,
  tokenFuel: 1,
  greenRace: 2,
  redCombat: 4,
  solanaSign: 3,
  walletPopup: 3,
  pvp: 5,
  backpackMobile: 0,
};

const formatTimecode = (frame: number): string => {
  const totalSeconds = Math.floor(frame / FPS);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const remFrames = frame % FPS;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(mins)}:${pad(secs)}:${pad(remFrames)}`;
};

export const SafeClip: React.FC<SafeClipProps> = ({
  clipKey,
  fallbackLabel,
  accentColor = GECKO_GREEN,
  style,
  videoStyle,
  startFrom,
  muted = true,
  volume = 0,
  playbackRate,
}) => {
  const frame = useCurrentFrame();
  const isAvailable = AVAILABLE_CLIPS[clipKey];
  const clipPath = CLIPS[clipKey];
  const isAudioEnabled = volume > 0 && !muted;

  if (isAvailable) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: OBSIDIAN,
          ...style,
        }}
      >
        <OffthreadVideo
          src={staticFile(clipPath)}
          muted={!isAudioEnabled}
          volume={isAudioEnabled ? volume : 0}
          startFrom={startFrom}
          playbackRate={playbackRate}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            imageRendering: 'pixelated',
            ...videoStyle,
          }}
        />
      </div>
    );
  }

  const backdropSrc = CLIP_FALLBACK_SPRITES[clipKey];
  const gecko = GECKO_SPRITES[CLIP_GECKO_INDEX[clipKey] % GECKO_SPRITES.length];
  const recVisible = Math.floor(frame / 15) % 2 === 0;
  const gridOffset = (frame * 2) % 32;
  const bgPanX = Math.sin(frame * 0.03) * 14;
  const geckoBounceY = Math.floor(frame / 8) % 2 === 0 ? 0 : -10;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: OBSIDIAN,
        border: '6px solid #000000',
        boxShadow: HARD_SHADOW,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* Real track sprite backdrop */}
      <Img
        src={staticFile(backdropSrc)}
        style={{
          position: 'absolute',
          inset: -20,
          width: 'calc(100% + 40px)',
          height: 'calc(100% + 40px)',
          objectFit: 'cover',
          imageRendering: 'pixelated',
          transform: `translateX(${bgPanX}px)`,
        }}
      />

      {/* Flat retro dark tint (no blur) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(11, 14, 20, 0.52)',
        }}
      />

      {/* Animated pixel grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(248, 250, 252, 0.08) 2px, transparent 2px),
            linear-gradient(to bottom, rgba(248, 250, 252, 0.08) 2px, transparent 2px)
          `,
          backgroundSize: '32px 32px',
          backgroundPosition: `${gridOffset}px ${gridOffset}px`,
        }}
      />

      {/* Crisp scanlines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0px, rgba(0, 0, 0, 0.22) 2px, transparent 2px, transparent 6px)',
          pointerEvents: 'none',
        }}
      />

      {/* Top HUD bar: REC indicator + timecode */}
      <div
        style={{
          position: 'absolute',
          top: 18,
          left: 18,
          right: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 2,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: '#000000',
            border: `4px solid ${accentColor}`,
            padding: '8px 14px',
            boxShadow: '4px 4px 0 #000000',
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              backgroundColor: recVisible ? CRIMSON : '#3A1118',
              border: '2px solid #000000',
            }}
          />
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 16,
              color: CREAM,
              letterSpacing: 2,
            }}
          >
            REC
          </span>
        </div>

        <div
          style={{
            backgroundColor: OBSIDIAN,
            border: PIXEL_BORDER,
            padding: '8px 14px',
            boxShadow: '4px 4px 0 #000000',
            fontFamily: FONT_MONO,
            fontWeight: 700,
            fontSize: 16,
            color: accentColor,
            letterSpacing: 1,
          }}
        >
          {formatTimecode(frame)}
        </div>
      </div>

      {/* Center arcade placeholder card with real Gecko sprite */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 28,
          zIndex: 2,
        }}
      >
        <div
          style={{
            backgroundColor: OBSIDIAN,
            border: '6px solid #000000',
            boxShadow: '8px 8px 0 #000000',
            maxWidth: '88%',
            minWidth: 320,
          }}
        >
          {/* Accent header strip */}
          <div
            style={{
              backgroundColor: accentColor,
              borderBottom: '4px solid #000000',
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <span
              style={{
                fontFamily: FONT_PIXEL,
                fontSize: 13,
                color: OBSIDIAN,
              }}
            >
              CAPTURE SLOT
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontWeight: 800,
                fontSize: 13,
                color: OBSIDIAN,
              }}
            >
              16-BIT PREVIEW
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '18px 22px',
            }}
          >
            {/* Real Gecko sprite */}
            <div
              style={{
                width: 84,
                height: 84,
                flexShrink: 0,
                backgroundColor: '#161D29',
                border: `4px solid ${accentColor}`,
                boxShadow: '4px 4px 0 #000000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Img
                src={staticFile(gecko.src)}
                style={{
                  width: 68,
                  height: 68,
                  objectFit: 'contain',
                  imageRendering: 'pixelated',
                  transform: `translateY(${geckoBounceY}px)`,
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  fontFamily: FONT_PIXEL,
                  fontSize: 22,
                  lineHeight: 1.35,
                  color: CREAM,
                  textShadow: '3px 3px 0 #000000',
                }}
              >
                {fallbackLabel}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  alignSelf: 'flex-start',
                  backgroundColor: '#161D29',
                  border: '3px solid #000000',
                  padding: '5px 10px',
                  fontFamily: FONT_MONO,
                  fontWeight: 700,
                  fontSize: 15,
                  color: accentColor,
                }}
              >
                {clipPath}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Corner pixel brackets */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 14,
          width: 24,
          height: 24,
          borderLeft: `5px solid ${accentColor}`,
          borderBottom: `5px solid ${accentColor}`,
          zIndex: 2,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          right: 14,
          width: 24,
          height: 24,
          borderRight: `5px solid ${accentColor}`,
          borderBottom: `5px solid ${accentColor}`,
          zIndex: 2,
        }}
      />
    </div>
  );
};

interface VoiceoverSegment {
  id: string;
  from: number;
  startFrom: number;
  endAt?: number;
}

const VOICEOVER_SEGMENTS: readonly VoiceoverSegment[] = [
  // 1. Intro + 6 Lands + Pick Your Fuel (00:00–00:21 of voiceover)
  { id: 'vo-1-intro-lands-fuel', from: 15, startFrom: 0, endAt: 630 },
  // 2. Green & Red Market (00:21–00:30.5 of voiceover)
  { id: 'vo-2-green-red-market', from: 780, startFrom: 630, endAt: 915 },
  // 3. Same Track, Different Market (00:30.5–00:34.5 of voiceover)
  { id: 'vo-3-same-track-tagline', from: 1155, startFrom: 915, endAt: 1035 },
  // 4. Sign on Solana + PvP Escrow (00:34.5–00:42.5 of voiceover)
  { id: 'vo-4-solana-pvp', from: 1275, startFrom: 1035, endAt: 1275 },
  // 5. No Wallet + Desktop & Backpack Mobile (00:42.5–00:48.5 of voiceover)
  { id: 'vo-5-no-wallet-showcase', from: 1620, startFrom: 1275, endAt: 1455 },
  // 6. Outro CTA (00:48.5 to end of voiceover)
  { id: 'vo-6-outro-cta', from: 1980, startFrom: 1455 },
];

export const SafeAudio: React.FC = () => {
  const hasBgm = AVAILABLE_AUDIO.bgm;
  const hasVoiceover = AVAILABLE_AUDIO.voiceover;

  if (!hasBgm && !hasVoiceover) {
    return null;
  }

  const getBgmVolume = (f: number): number => {
    if (!hasVoiceover) {
      return interpolate(
        f,
        [0, 15, DURATION_FRAMES - 45, DURATION_FRAMES],
        [0, 0.4, 0.4, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
      );
    }

    return interpolate(
      f,
      [
        0, 15,
        // Seg 1 active [15..645], gap [645..780]
        645, 657, 768, 780,
        // Seg 2 active [780..1065], gap [1065..1155]
        1065, 1077, 1143, 1155,
        // Seg 3 [1155..1275] + Seg 4 [1275..1515] active, gap [1515..1620]
        1515, 1527, 1608, 1620,
        // Seg 5 active [1620..1800], gap [1800..1980]
        1800, 1812, 1968, 1980,
        // Seg 6 active [1980..2160], outro swell + 45f fade-out
        2160, 2178, DURATION_FRAMES - 45, DURATION_FRAMES,
      ],
      [
        0, 0.22,
        0.22, 0.4, 0.4, 0.22,
        0.22, 0.4, 0.4, 0.22,
        0.22, 0.4, 0.4, 0.22,
        0.22, 0.4, 0.4, 0.22,
        0.22, 0.4, 0.4, 0,
      ],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );
  };

  return (
    <>
      {hasBgm ? (
        <Audio
          src={staticFile(AUDIO.bgm)}
          loop
          volume={getBgmVolume}
        />
      ) : null}
      {hasVoiceover
        ? VOICEOVER_SEGMENTS.map((seg) => (
            <Sequence
              key={seg.id}
              from={seg.from}
              durationInFrames={
                seg.endAt !== undefined ? seg.endAt - seg.startFrom : undefined
              }
            >
              <Audio
                src={staticFile(AUDIO.voiceover)}
                startFrom={seg.startFrom}
                endAt={seg.endAt}
                volume={1.0}
              />
            </Sequence>
          ))
        : null}
    </>
  );
};
