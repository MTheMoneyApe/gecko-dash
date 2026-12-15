import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { PixelBlockWipe } from '../components/PixelBlockWipe';
import { SafeClip } from '../components/SafeClip';
import { TitleSlamCard } from '../components/TitleSlamCard';
import { SFX } from '../manifest';
import {
  CREAM,
  FONT_MONO,
  FONT_PIXEL,
  GOLD,
  HARD_SHADOW,
  NEON_GREEN,
  OBSIDIAN,
} from '../theme';

const SIGNING_DURATION = 105; // ~3.5s at 30fps

const SolanaSignView: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const walletPop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 13, stiffness: 220, mass: 0.75 },
  });

  const isVerified = frame >= SIGNING_DURATION;
  const verifiedPop = spring({
    frame: Math.max(0, frame - SIGNING_DURATION),
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.65 },
  });

  const pulseDot = Math.floor(frame / 10) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        padding: 28,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          border: `6px solid ${NEON_GREEN}`,
          outline: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          overflow: 'hidden',
        }}
      >
        {/* Background Solana sign gameplay clip (muted, cropped to hide top browser bar) */}
        <SafeClip
          clipKey="solanaSign"
          startFrom={120}
          muted
          volume={0}
          fallbackLabel="SOLANA SIGNING • 05-solana-sign.mp4"
          accentColor={NEON_GREEN}
          style={{ border: 'none', boxShadow: 'none', overflow: 'hidden' }}
          videoStyle={{
            transform: 'scale(1.08)',
            objectPosition: '50% 85%',
            transformOrigin: 'center bottom',
          }}
        />

        {/* Top-left signing / verified status chip */}
        <div
          style={{
            position: 'absolute',
            top: 28,
            left: 28,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: isVerified ? NEON_GREEN : OBSIDIAN,
            border: `4px solid ${isVerified ? '#000000' : GOLD}`,
            boxShadow: HARD_SHADOW,
            padding: '10px 20px',
            fontFamily: FONT_PIXEL,
            fontSize: 16,
            color: isVerified ? OBSIDIAN : GOLD,
            letterSpacing: 1.5,
            zIndex: 12,
          }}
        >
          {isVerified ? (
            '✓ RECORD VERIFIED'
          ) : (
            <>
              <div
                style={{
                  width: 12,
                  height: 12,
                  backgroundColor: pulseDot ? GOLD : '#4A3B12',
                  border: '2px solid #000000',
                }}
              />
              SIGNING...
            </>
          )}
        </div>

        {/* 0–105f (~3.5s): Floating chunky pixel-bordered wallet popup overlay on the right */}
        <Sequence from={0} durationInFrames={SIGNING_DURATION} layout="none">
          <div
            style={{
              position: 'absolute',
              right: 48,
              top: '50%',
              transform: `translateY(-50%) scale(${0.9 + walletPop * 0.1})`,
              opacity: walletPop,
              width: 380,
              backgroundColor: OBSIDIAN,
              border: `6px solid ${NEON_GREEN}`,
              outline: '6px solid #000000',
              boxShadow: '12px 12px 0 #000000',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              zIndex: 15,
            }}
          >
            {/* Chunky pixel window bar */}
            <div
              style={{
                backgroundColor: NEON_GREEN,
                borderBottom: '4px solid #000000',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 6 }}>
                <div
                  style={{
                    width: 12,
                    height: 12,
                    backgroundColor: OBSIDIAN,
                    border: '2px solid #000000',
                  }}
                />
                <div
                  style={{
                    width: 12,
                    height: 12,
                    backgroundColor: GOLD,
                    border: '2px solid #000000',
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontWeight: 800,
                  fontSize: 14,
                  color: OBSIDIAN,
                  letterSpacing: 1,
                }}
              >
                WALLET • SIGNING...
              </span>
            </div>

            {/* Real wallet popup recording (muted) */}
            <div
              style={{
                width: '100%',
                height: 540,
                backgroundColor: OBSIDIAN,
                overflow: 'hidden',
              }}
            >
              <SafeClip
                clipKey="walletPopup"
                startFrom={0}
                muted
                volume={0}
                fallbackLabel="WALLET POPUP • 05b-wallet-popup.mp4"
                accentColor={NEON_GREEN}
                style={{ border: 'none', boxShadow: 'none' }}
                videoStyle={{
                  objectFit: 'contain',
                  backgroundColor: OBSIDIAN,
                }}
              />
            </div>
          </div>
        </Sequence>

        {/* Triumphant 16-bit verify chime at exact frame ✓ RECORD VERIFIED appears (105f) */}
        <Sequence from={SIGNING_DURATION} durationInFrames={30}>
          <Audio src={staticFile(SFX.verifyChime)} volume={0.42} />
        </Sequence>

        {/* 105f+: Clean verified confirmation pill after wallet popup hides */}
        {isVerified ? (
          <div
            style={{
              position: 'absolute',
              right: 48,
              bottom: 32,
              transform: `translateY(${(1 - verifiedPop) * 24}px) scale(${0.9 + verifiedPop * 0.1})`,
              opacity: verifiedPop,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              backgroundColor: NEON_GREEN,
              border: '5px solid #000000',
              boxShadow: '8px 8px 0 #000000',
              padding: '18px 28px',
              zIndex: 15,
            }}
          >
            <span
              style={{
                fontFamily: FONT_PIXEL,
                fontSize: 22,
                color: OBSIDIAN,
                letterSpacing: 1.5,
              }}
            >
              ✓ RECORD VERIFIED
            </span>
          </div>
        ) : null}

        {/* Bottom-left verification pill */}
        <div
          style={{
            position: 'absolute',
            bottom: 32,
            left: 32,
            transform: `translateY(${(1 - pillPop) * 30}px)`,
            opacity: pillPop,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: OBSIDIAN,
            border: `5px solid ${NEON_GREEN}`,
            boxShadow: '8px 8px 0 #000000',
            padding: '18px 28px',
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              backgroundColor: NEON_GREEN,
              border: '3px solid #000000',
            }}
          />
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 20,
              color: CREAM,
              letterSpacing: 1.5,
              textShadow: '3px 3px 0 #000000',
            }}
          >
            SIGNMESSAGE VERIFIED • .SOL / .SKR
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const PvpArenaView: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 250, mass: 0.65 },
  });

  const isWagerModal = frame < 75;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        padding: 28,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          border: `6px solid ${GOLD}`,
          outline: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          overflow: 'hidden',
        }}
      >
        {/* 0–75f (2.5s): Token Wager modal (muted) */}
        <Sequence from={0} durationInFrames={75}>
          <SafeClip
            clipKey="pvp"
            startFrom={540}
            muted
            volume={0}
            fallbackLabel="TOKEN WAGER MODAL • 06-pvp.mp4"
            accentColor={GOLD}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </Sequence>

        {/* 75–180f (3.5s): PvP race (unmuted at 0.18) */}
        <Sequence from={75} durationInFrames={105}>
          <SafeClip
            clipKey="pvp"
            startFrom={1020}
            muted={false}
            volume={0.18}
            fallbackLabel="SOLANA PVP RACE • 06-pvp.mp4"
            accentColor={GOLD}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </Sequence>

        {/* Quick pixel-cut transition between Wager modal and PvP race */}
        <Sequence from={71} durationInFrames={8}>
          <PixelBlockWipe
            durationInFrames={8}
            color={GOLD}
            secondaryColor={OBSIDIAN}
            direction="left-to-right"
          />
        </Sequence>

        {/* Top-right PvP badge */}
        <div
          style={{
            position: 'absolute',
            top: 28,
            right: 28,
            backgroundColor: GOLD,
            border: '4px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '10px 22px',
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 18,
            color: OBSIDIAN,
            letterSpacing: 1.5,
            zIndex: 10,
          }}
        >
          {isWagerModal ? 'TOKEN WAGER • SOLANA ESCROW' : 'ON-CHAIN SOLANA ESCROW'}
        </div>

        {/* Bottom-left PvP callout pill */}
        <div
          style={{
            position: 'absolute',
            bottom: 32,
            left: 32,
            transform: `translateY(${(1 - pillPop) * 30}px)`,
            opacity: pillPop,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: OBSIDIAN,
            border: `5px solid ${GOLD}`,
            boxShadow: '8px 8px 0 #000000',
            padding: '18px 28px',
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              backgroundColor: GOLD,
              border: '3px solid #000000',
            }}
          />
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 21,
              color: CREAM,
              letterSpacing: 1.5,
              textShadow: '3px 3px 0 #000000',
            }}
          >
            2–5 PLAYER PVP • ESCROW WAGERS
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Scene5SolanaPvp: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* 0–40f: Slam title card */}
      <Sequence from={0} durationInFrames={44}>
        <TitleSlamCard
          text="SIGN ON SOLANA"
          bgColor={NEON_GREEN}
          textColor={OBSIDIAN}
          sublabel="VERIFIED SCORES • PVP ESCROW"
        />
      </Sequence>
      <Sequence from={0} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>

      {/* 40–180f (140f): Solana sign clip + 05b-wallet-popup overlay (0–105f) + verified beat (105–140f) */}
      <Sequence from={40} durationInFrames={142}>
        <SolanaSignView />
      </Sequence>

      {/* 34–46f: Wipe into Solana sign view */}
      <Sequence from={34} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={NEON_GREEN}
          secondaryColor={OBSIDIAN}
          direction="diagonal"
        />
      </Sequence>

      {/* 180–360f (180f): PvP arena clip (75f wager modal + 105f PvP race) */}
      <Sequence from={180} durationInFrames={180}>
        <PvpArenaView />
      </Sequence>

      {/* 174–186f: Wipe into PvP clip */}
      <Sequence from={174} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GOLD}
          secondaryColor={OBSIDIAN}
          direction="left-to-right"
        />
      </Sequence>
      <Sequence from={174} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>
    </AbsoluteFill>
  );
};
