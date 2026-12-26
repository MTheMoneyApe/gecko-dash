export type Locale = 'en' | 'es' | 'zh';

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en';
  const lang = (navigator.language || 'en').toLowerCase();
  if (lang.startsWith('es')) return 'es';
  if (lang.startsWith('zh')) return 'zh';
  return 'en';
}

export interface TranslationDict {
  nav: {
    home: string;
    play: string;
    garage: string;
    pvp: string;
    leaderboard: string;
    booster: string;
  };
  header: {
    subtitle: string;
    candyBalance: string;
    sandbox: string;
    howToPlay: string;
    liveTokenFuel: string;
    coingeckoLive: string;
    loadingPrices: string;
    selectFuelTitle: string;
    settingsTitle: string;
    mobileControls: string;
    swipe: string;
    buttons: string;
    showFpsLabel: string;
    showItemToastsLabel: string;
    masterVolumeLabel: string;
  };
  landing: {
    badge: string;
    heroSubtitle: string;
    heroDesc: string;
    pressStart: string;
    playFreeSubtitle: string;
    tokenFuelMicro: string;
    pvpArena: string;
    howToPlay: string;
    f2pTag: string;
    walletsTag: string;
    seekerTag: string;
    stepsTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    mechanicsTitle: string;
    mechanicsCount: string;
    mech1Title: string;
    mech1Desc: string;
    mech2Title: string;
    mech2Desc: string;
    mech3Title: string;
    mech3Desc: string;
    mech4Title: string;
    mech4Desc: string;
    rosterTitle: string;
    rosterHint: string;
    runWithGecko: string;
    wearablesTitle: string;
    officialCollab: string;
    equipFedoraBtn: string;
    landsTitle: string;
    landsHint: string;
    quickGarageTitle: string;
    quickGarageDesc: string;
    quickGarageCta: string;
    quickPvpTitle: string;
    quickPvpDesc: string;
    quickPvpCta: string;
    quickRankingTitle: string;
    quickRankingDesc: string;
    quickRankingCta: string;
  };
  howToPlay: {
    title: string;
    subtitle: string;
    close: string;
    readyBtn: string;
    b1Title: string;
    b1Desc: string;
    b2Title: string;
    b2Desc: string;
    b3Title: string;
    b3Desc: string;
    b4Title: string;
    b4Desc: string;
    b5Title: string;
    b5Desc: string;
    aboutTitle: string;
    aboutDesc: string;
    controlsTitle: string;
    controlsMobile: string;
    controlsPc: string;
    collectiblesTitle: string;
    insectsName: string;
    insectsDesc: string;
    candiesName: string;
    candiesDesc: string;
    podsName: string;
    podsDesc: string;
    turbosName: string;
    turbosDesc: string;
    itemsTitle: string;
    catAttack: string;
    catTrap: string;
    catDefense: string;
    avoidTitle: string;
    avoidDesc: string;
  };
  race: {
    titleRace: string;
    titleTraining: string;
    insectsLabel: string;
    alphaPodEmpty: string;
    alphaPodLabel: string;
    useItem: string;
    laneUp: string;
    laneDown: string;
    nitroBtn: string;
    endTraining: string;
    startRace: string;
    startTraining: string;
    runAgain: string;
    finishTitle: string;
    hit: string;
    blockedBy: string;
    blocked: string;
    hitBy: string;
    incoming: string;
    aiming: string;
    drop: string;
    throwAt: string;
    beetle: string;
    unlocked: string;
    utility: string;
    you: string;
    rival: string;
    ready: string;
    place: string;
    maxSpeed: string;
    trainingDone: string;
    trainAgain: string;
    raceNow: string;
    lockedNitro: string;
    signatures: string;
    wager: string;
    winner: string;
    paid: string;
    retryPayment: string;
    payWager: string;
    signRecord: string;
    signing: string;
    recordVerified: string;
    pvpWon: string;
    pvpLost: string;
    exitPvp: string;
    settleSol: string;
    practiceModeTitle: string;
    practiceModeDesc: string;
    canvasHintLanes: string;
    canvasHintInsects: string;
    canvasHintPod: string;
    coinGeckoImpactPos: string;
    coinGeckoImpactNeg: string;
  };
  garage: {
    title: string;
    subtitle: string;
    wearablesTitle: string;
    wearablesDesc: string;
    boostAndLook: string;
    lookOnly: string;
    equip: string;
    unequip: string;
    equipped: string;
    unlockInPods: string;
  };
  leaderboard: {
    title: string;
    subtitle: string;
    player: string;
    gecko: string;
    land: string;
    token: string;
    distance: string;
    score: string;
    verifiedWallet: string;
    playNow: string;
    searchPlaceholder: string;
    totalPlayers: string;
    noResults: string;
  };
  pvpView: {
    title: string;
    subtitle: string;
    openLobby: string;
    spectatorNote: string;
  };
  pvpExtra: {
    verifyBalance: string;
    checkingBalance: string;
    startNowWith: string;
    noWaitNote: string;
    fillAiBots: string;
  };
  appBar: {
    fedoraEquipped: string;
    fedoraPrompt: string;
    equipFedora: string;
  };
  audio: {
    button: string;
    title: string;
    muteAll: string;
    sfxLabel: string;
    chiptuneLabel: string;
    mediaTitle: string;
    mediaPlaceholder: string;
    loadMedia: string;
    quickPresets: string;
    minimize: string;
    closePlayer: string;
    invalidUrl: string;
  };
  tokenFuel: {
    title: string;
    refresh: string;
    refreshTitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    liveSource: string;
    updatedAgo: string;
    loading: string;
    greenEffect: string;
    redEffect: string;
    fallbackErr: string;
    notFoundErr: string;
  };
  candy: {
    dailyClaimed: string;
    claimDaily: string;
    dayPrefix: string;
    speedSuffix: string;
    sugarRushActive: string;
    trailLabel: string;
    sugarRushInactive: string;
    codePlaceholder: string;
    redeemBtn: string;
  };
  tracks: {
    title: string;
    subtitle: string;
    modeRace: string;
    modeTraining: string;
    landNftTag: string;
    nftLand: string;
    f2pBase: string;
    nativeGecko: string;
    traitsXp: string;
    xp2Active: string;
    boostLabel: string;
    rain: string;
    moreTurbos: string;
  };
  training: {
    title: string;
    localSession: string;
    landLabel: string;
    xp2Accel: string;
    traitsLabel: string;
    descPrefix: string;
    descAnd: string;
    sugarRushBonus: string;
    activeBtn: string;
    activateBtn: string;
  };
  garageExtra: {
    unlockDemoBtn: string;
    equippedPrefix: string;
  };
  bulletTime: {
    activeTitle: string;
    racersOnTrack: string;
    ahead: string;
    behind: string;
    saveForLater: string;
  };
  network: {
    devnet: string;
    mainnet: string;
    faucet: string;
    faucetSending: string;
    faucetOk: string;
    faucetErr: string;
    nonCustodialNote: string;
  };
  chat: {
    title: string;
    live: string;
    placeholder: string;
    send: string;
    collapse: string;
    expand: string;
    empty: string;
    hostBadge: string;
    racerBadge: string;
    spectatorBadge: string;
    systemBadge: string;
  };
  community: {
    telegramCommunity: string;
    findRivalsTg: string;
    telegramTooltip: string;
  };
  spectator: {
    liveBanner: string;
    controlsHidden: string;
    standings: string;
    playersCount: string;
    spectatorsCount: string;
  };
  graphics: {
    label: string;
    fullscreen: string;
    exitFullscreen: string;
  };
  controlsGuide: {
    swipeTitle: string;
    swipeDesc: string;
    holdTitle: string;
    holdDesc: string;
    tapTitle: string;
    tapDesc: string;
    desktopLine: string;
  };
  itemToast: {
    obtained: string;
    damagePrefix: string;
    throwBtn: string;
    useBtn: string;
  };
  roulette: {
    aimBtn: string;
    dropBtn: string;
    activateBtn: string;
  };
  finishBridge: {
    insectsEarned: string;
    goToGarage: string;
    garageReadyHint: string;
    viewRanking: string;
  };
  pvpStrip: {
    step1: string;
    step2: string;
    step3: string;
    devnetBadge: string;
    mainnetBadge: string;
  };
  mobileFlow: {
    rotateTitle: string;
    rotateSubtitle: string;
    playInPortrait: string;
    countdownGo: string;
    objectBtn: string;
  };
  pvpModal: {
    title: string;
    syncedDuel: string;
    tabHost: string;
    tabJoin: string;
    landLabel: string;
    durationLabel: string;
    nitroLabel: string;
    nitroAllowed: string;
    nitroDisabled: string;
    nftsTraitsLabel: string;
    nftsActive: string;
    nftsBalanced: string;
    duelModeLabel: string;
    friendlyMode: string;
    wagerMode: string;
    quickTokensLabel: string;
    tokenSearchPlaceholder: string;
    validateBtn: string;
    minSolRentNote: string;
    balancePrefix: string;
    verifyBalanceHint: string;
    verifyBalanceBtn: string;
    checkingBalanceBtn: string;
    wagerPerPlayer: string;
    platformFee: string;
    winnerNetPrize: string;
    mainnetAtomicNote: string;
    roomCodeLabel: string;
    copyInviteLinkBtn: string;
    linkCopiedBtn: string;
    slotLabel: string;
    waitingSlot: string;
    fillAiBotsLabel: string;
    startFromTwoNote: string;
    waitingForRivalBtn: string;
    startNowBtn: string;
    openRoomBtn: string;
    simulateDuelBtn: string;
    selectedLandLabel: string;
    summaryNitroAllowed: string;
    summaryNoNitro: string;
    summaryNftsActive: string;
    summaryBalancedMode: string;
    joinInputPlaceholder: string;
    connectBtn: string;
    connectingBtn: string;
    hostRulesTitle: string;
    summaryLand: string;
    summaryDuration: string;
    summaryNitro: string;
    summaryMode: string;
    wagerSummaryValue: string;
    playersInRoom: string;
    roleHost: string;
    roleRival: string;
    spectatorAssignedNotice: string;
    enterSpectatorBtn: string;
    inRoomWaitingBtn: string;
    registeringInRoomBtn: string;
    signAndAcceptBtn: string;
    retryConnectionBtn: string;
    searchingToken: string;
    tokenNoSplContract: string;
    tokenValidated: string;
    splMintDetected: string;
    tokenValidationFailed: string;
    connectWalletBalance: string;
    insufficientBalance: string;
    balanceVerified: string;
    solanaRpcError: string;
    connectWalletAirdrop: string;
    airdropReceived: string;
    airdropBusy: string;
    walletNeedsSignMessage: string;
    signatureCanceled: string;
    connectWalletEscrow: string;
    escrowDepositError: string;
    racerConnected: string;
    roomOpened: string;
    inviteLinkPrefix: string;
    invalidRoomCode: string;
    connectingStep1: string;
    connectingToRoom: string;
    syncingRoomStep3: string;
    rulesReceivedPrompt: string;
    inRoomWaitingHost: string;
    raceStartedSpectator: string;
    roomFullSpectator: string;
    sendingJoinToHost: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    nav: {
      home: 'HOME',
      play: 'PLAY',
      garage: 'GARAGE',
      pvp: 'PVP (UP TO 5)',
      leaderboard: 'RANKING',
      booster: 'BOOSTER',
    },
    header: {
      subtitle: '5-Lane Arcade Racer • Live Token Economy',
      candyBalance: 'Candy Balance',
      sandbox: 'DEMO SANDBOX:',
      howToPlay: 'HOW TO PLAY',
      liveTokenFuel: 'TOKEN FUEL',
      coingeckoLive: 'CoinGecko Live',
      loadingPrices: 'Loading live CoinGecko prices...',
      selectFuelTitle: 'Click to race with this Token Fuel',
      settingsTitle: 'SETTINGS',
      mobileControls: 'Mobile controls',
      swipe: 'Swipe',
      buttons: 'Buttons',
      showFpsLabel: 'Show FPS',
      showItemToastsLabel: 'Item notifications (Toasts)',
      masterVolumeLabel: 'Master Volume',
    },
    landing: {
      badge: 'SOLANA × COINGECKO LONG TAIL HACKATHON',
      heroSubtitle: '16-BIT SOLANA ARCADE RACER • LIVE TOKEN ECONOMY',
      heroDesc:
        'Race across 5 neon lanes, dodge obstacles, catch insects, and challenge other players in fast 1-minute matches.',
      pressStart: '▶ PLAY FREE NOW (NO WALLET)',
      playFreeSubtitle: 'No wallet · 60 seconds',
      tokenFuelMicro: 'Green boosts speed and Nitro · Red increases risk and awards up to ×1.75 points',
      pvpArena: '⚔️ CHALLENGE FRIENDS (PVP)',
      howToPlay: '? HOW TO PLAY',
      f2pTag: '100% Playable Free without Wallet',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: 'Solana Seeker Mobile Ready',
      stepsTitle: 'HOW IT WORKS IN 3 STEPS',
      step1Title: '1. PICK YOUR GECKO & TRACK FREE',
      step1Desc:
        'Start right away in Free-to-Play mode or connect a Solana wallet to unlock NFT Geckos and save verified scores.',
      step2Title: '2. RACE 5 LANES & USE TURBOS',
      step2Desc:
        'Switch between 5 lanes, catch insects for energy, trigger Nitro, and open CoinGecko Alpha Pods for items.',
      step3Title: '3. CLIMB THE RANKING OR BATTLE',
      step3Desc:
        'Beat the 60-second Global Ranking or open a 2–5 player PvP room with friends (friendly or Solana token wagers).',
      mechanicsTitle: 'CORE ARCADE FEATURES',
      mechanicsCount: '4 INTEGRATED SYSTEMS',
      mech1Title: 'LIVE TOKEN FUEL',
      mech1Desc:
        'Green boosts speed and Nitro · Red increases risk and awards up to ×1.75 points',
      mech2Title: '6 UNIFIED LANDS',
      mech2Desc:
        'Candy Street (Free) + 5 themed Lands (Race + Training). Training in a Land matching your Gecko traits grants 2x XP and permanent stats.',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        'Spinning emerald-gold pods grant Red Candle Missiles, Rug-Pull Bananas, shields, magnets, and rare wearables.',
      mech4Title: 'ONCHAIN PVP & PASS',
      mech4Desc:
        'P2P duels with Host-locked rules, Solana liquid token wagers verified onchain, and race records cryptographically signed with signMessage.',
      rosterTitle: 'GECKO ROSTER',
      rosterHint: 'Click any Gecko to race',
      runWithGecko: '▶ RACE WITH THIS GECKO',
      wearablesTitle: 'WEARABLES & ALPHA COLLECTIBLES',
      officialCollab: 'OFFICIAL COLLAB • @LaFamilia_so',
      equipFedoraBtn: '🎩 EQUIP LA FAMILIA FEDORA',
      landsTitle: 'THE 6 UNIFIED LANDS (TRACK + TRAINING)',
      landsHint: 'Select a Land to start',
      quickGarageTitle: 'GARAGE & HATS',
      quickGarageDesc: 'Equip La Familia Fedora, upgrade speed & shield, and customize your runner.',
      quickGarageCta: 'OPEN GARAGE →',
      quickPvpTitle: 'PVP ESCROW ARENA',
      quickPvpDesc: '1v1 on-chain Solana duels with verified upfront deposit and instant payout.',
      quickPvpCta: 'ENTER PVP →',
      quickRankingTitle: '.SKR / .SOL RANKING',
      quickRankingDesc: 'Global leaderboard, verified signMessage runs, and distance records.',
      quickRankingCta: 'VIEW RANKING →',
    },
    howToPlay: {
      title: 'HOW TO PLAY GECKO DASH',
      subtitle: 'Master the 5 neon lanes in under 1 minute',
      close: 'CLOSE',
      readyBtn: 'GOT IT — LET’S RACE!',
      b1Title: '1. Play Free or with Wallet',
      b1Desc:
        'Jump straight into a race with no wallet required, or connect Phantom / Backpack / Solflare to save verified records and join PvP.',
      b2Title: '2. 5-Lane Controls (PC & Mobile)',
      b2Desc:
        'Switch lanes with ↑/↓ or W/S on PC (UP/DOWN buttons on mobile), activate Turbo with Shift / NITRO, and fire items with E / Enter / ITEM.',
      b3Title: '3. Token Fuel (Live Speed)',
      b3Desc:
        'Pick SOL, BONK, WIF, JUP, POPCAT, or any Solana token. Green +24h% boosts speed & Nitro; red -24h% activates Degen point multipliers.',
      b4Title: '4. Insects, Alpha Pods & Bullet Time',
      b4Desc:
        'Catch insects for points & energy. Grab spinning Alpha Pods to enter Bullet Time and target rivals (1–4) or activate a shield.',
      b5Title: '5. Race, Training & PvP (2–5 Players)',
      b5Desc:
        'Race mode lasts 60s for the Global Ranking. Training mode levels up your Gecko (2x XP on matching Land). PvP supports 2–5 players.',
      aboutTitle: 'WHAT IS GECKO DASH?',
      aboutDesc:
        'A fast 60-second 5-lane arcade racer powered by live Solana token prices. Dodge hazards, grab power-ups, and outrun rivals.',
      controlsTitle: 'CONTROLS',
      controlsMobile: 'Mobile: Swipe up/down to switch lanes · Hold screen for Nitro · Tap item button to use',
      controlsPc: 'PC: ↑/↓ or W/S to switch lanes · Shift for Nitro · E or Enter to use item',
      collectiblesTitle: 'WHAT TO COLLECT ON TRACK',
      insectsName: 'Insects',
      insectsDesc: 'Captured insects recharge Nitro, add points and grant training XP.',
      candiesName: 'Candies',
      candiesDesc: 'Claim +10 🍬 daily in the Garage (or via the 🍬 counter in the header) and earn more after races. Spend them there on Sugar Rush (speed, XP and score) or the La Familia Fedora hat.',
      podsName: 'Alpha Pods [?]',
      podsDesc: 'Spinning emerald boxes that grant attack, trap, or defense items.',
      turbosName: 'Turbo Pads',
      turbosDesc: 'Neon floor arrows that trigger an instant burst of speed.',
      itemsTitle: 'ALPHA POD ITEMS',
      catAttack: 'Attack: Red Candle Missiles & Green Pumps to slow down rivals ahead.',
      catTrap: 'Trap: Rug-Pull Bananas dropped behind you to spin out chasers.',
      catDefense: 'Defense: Diamond Shields, Coin Magnets & Ghost Cloak protection.',
      avoidTitle: 'WHAT TO AVOID',
      avoidDesc: 'Dodge red barriers, oil slicks, and rival projectiles — hitting them slows you down and breaks your combo.',
    },
    race: {
      titleRace: '2D RACE (01:00)',
      titleTraining: 'TRAINING LAND (FREE)',
      insectsLabel: 'INSECTS',
      alphaPodEmpty: 'Alpha Pod empty',
      alphaPodLabel: 'ALPHA POD',
      useItem: 'ITEM',
      laneUp: 'UP',
      laneDown: 'DOWN',
      nitroBtn: 'NITRO',
      endTraining: 'FINISH TRAINING',
      startRace: 'START RACE (01:00)',
      startTraining: 'START TRAINING LAND',
      runAgain: 'RACE AGAIN',
      finishTitle: 'FINISH',
      hit: '🎯 Hit {name} (−{speed} km/h)',
      blockedBy: '🛡️ {name} blocked the attack',
      blocked: '🛡️ Attack blocked!',
      hitBy: '⚠️ Hit by {name} (−25 km/h)',
      incoming: '⚠️ INCOMING ATTACK',
      aiming: '⚡ Bullet Time · Choose a target',
      drop: '🍌 {item} dropped in your lane',
      throwAt: '🎯 {item} launched at {name}',
      beetle: '🪲 Emerald Beetle +50 PTS',
      unlocked: 'Wearable unlocked',
      utility: 'Defense / utility',
      you: 'YOU',
      rival: 'RIVAL',
      ready: 'READY!',
      place: 'PLACE',
      maxSpeed: 'MAX SPEED',
      trainingDone: 'TRAINING SAVED',
      trainAgain: 'KEEP TRAINING',
      raceNow: 'RACE',
      lockedNitro: 'NITRO OFF (PVP)',
      signatures: 'Signatures',
      wager: 'Wager',
      winner: 'winner',
      paid: 'Payment confirmed',
      retryPayment: 'RETRY PAYMENT',
      payWager: 'SIGN AND PAY WAGER',
      signRecord: 'SIGN RECORD ONCHAIN',
      signing: 'SIGNING...',
      recordVerified: 'RECORD VERIFIED',
      pvpWon: 'YOU WON THE PVP DUEL!',
      pvpLost: 'RIVAL VICTORY',
      exitPvp: 'EXIT PVP',
      settleSol: 'SETTLE SOL WAGER',
      practiceModeTitle: 'PRACTICE MODE (NO ON-CHAIN MOVEMENT)',
      practiceModeDesc: 'Create a room with 2 real wallets to settle on-chain wagers.',
      canvasHintLanes: '[↑ / ↓] 5 LANES',
      canvasHintInsects: 'INSECTS = +ENERGY',
      canvasHintPod: 'BOX [?] = POWER',
      coinGeckoImpactPos: 'SPEED & NITRO',
      coinGeckoImpactNeg: 'RISK MODE x{mult} PTS',
    },
    garage: {
      title: 'GECKO GARAGE (F2P vs CULTURAL NFTs)',
      subtitle: 'Each Gecko has native traits that grant 2x XP on its home Land.',
      wearablesTitle: 'WEARABLES & COLLECTIBLES',
      wearablesDesc: 'Unlock rare wearables from CoinGecko Alpha Pods on track and equip 1 on',
      boostAndLook: 'Boost + Look',
      lookOnly: 'Look Only',
      equip: 'Equip',
      unequip: 'Unequip',
      equipped: 'EQUIPPED',
      unlockInPods: 'Drop in Alpha Pods',
    },
    leaderboard: {
      title: 'GLOBAL RANKING & VERIFIED RECORDS',
      subtitle: 'All registered runs with Solana wallet signMessage verification & .skr/.sol domains.',
      player: 'PLAYER',
      gecko: 'GECKO',
      land: 'LAND',
      token: 'FUEL',
      distance: 'DISTANCE',
      score: 'SCORE',
      verifiedWallet: 'VERIFIED WALLET',
      playNow: 'GO TO RACE',
      searchPlaceholder: 'Search by wallet, .skr or .sol domain, Gecko...',
      totalPlayers: 'REGISTERED PLAYERS',
      noResults: 'No players match that search.',
    },
    pvpView: {
      title: 'PVP ARENA — MULTIPLAYER & SPECTATOR',
      subtitle: 'Challenge up to 5 racers or duel 1v1 with Solana token wagers.',
      openLobby: 'OPEN PVP LOBBY',
      spectatorNote: 'Spectator mode & 5-player room sync ready for live matches.',
    },
    pvpExtra: {
      verifyBalance: 'VERIFY BALANCE',
      checkingBalance: 'Checking balance...',
      startNowWith: 'START NOW WITH CURRENT',
      noWaitNote: 'You can start anytime from 2 players (no need to wait for 5)',
      fillAiBots: 'Fill empty slots with AI Geckos',
    },
    appBar: {
      fedoraEquipped: '🎩 La Familia Fedora equipped (BOOST + LOOK)',
      fedoraPrompt: 'Equip La Familia Fedora for boost + style',
      equipFedora: '🎩 EQUIP LA FAMILIA FEDORA',
    },
    audio: {
      button: 'AUDIO / MUSIC',
      title: '16-BIT AUDIO & MUSIC PLAYER',
      muteAll: 'MUTE ALL',
      sfxLabel: '16-Bit SFX Volume',
      chiptuneLabel: 'Internal Chiptune BGM',
      mediaTitle: 'CONNECT YOUTUBE / SPOTIFY',
      mediaPlaceholder: 'Paste YouTube or Spotify URL (track, playlist, album)...',
      loadMedia: 'Load',
      quickPresets: 'Quick Gaming / Synthwave Playlists:',
      minimize: 'Minimize',
      closePlayer: 'Close',
      invalidUrl: 'Invalid URL. Use youtube.com/watch?v=..., youtu.be/... or open.spotify.com/...',
    },
    tokenFuel: {
      title: 'TOKEN FUEL',
      refresh: 'Refresh',
      refreshTitle: 'Refresh live prices',
      searchPlaceholder: 'Ticker (e.g. BONK) or Solana Mint Address...',
      searchBtn: 'Search',
      liveSource: 'Live Data · CoinGecko API',
      updatedAgo: 'Updated {s}s ago',
      loading: 'Loading live CoinGecko data...',
      greenEffect: 'Token in Green: +Top Speed & fast Nitro recharge',
      redEffect: 'Degen Volatility: x{mult} risk points multiplier',
      fallbackErr: 'Could not connect to CoinGecko. Retrying shortly.',
      notFoundErr: 'Token "{q}" not found.',
    },
    candy: {
      dailyClaimed: 'Daily Claimed (+{pct}% Speed)',
      claimDaily: '🍬 Claim Daily Candy (+{pct}% Speed)',
      dayPrefix: 'Day',
      speedSuffix: 'Speed',
      sugarRushActive: 'SUGAR RUSH ACTIVE',
      trailLabel: 'Trail',
      sugarRushInactive: 'Sugar Rush inactive — Claim Candy or redeem a code',
      codePlaceholder: 'CODE (E.G. GECKO2026)',
      redeemBtn: 'Redeem',
    },
    tracks: {
      title: '6 UNIFIED LANDS (TRACK + TRAINING LAND)',
      subtitle: 'Each Land is 1 unified Circuit & Training Room NFT. Pick your mode before racing:',
      modeRace: 'RACE (1:00)',
      modeTraining: 'TRAINING LAND (FREE)',
      landNftTag: 'LAND NFT (TRACK + TRAINING)',
      nftLand: 'NFT LAND',
      f2pBase: 'F2P BASE',
      nativeGecko: 'Native Gecko:',
      traitsXp: '2x XP Traits:',
      xp2Active: '2X XP ACTIVE',
      boostLabel: 'Boost:',
      rain: 'Rain',
      moreTurbos: '+Turbos',
    },
    training: {
      title: 'TRAINING LAND STATS',
      localSession: 'LocalStorage Session',
      landLabel: 'Land:',
      xp2Accel: '2X XP + ACCELERATED BOOST',
      traitsLabel: 'Traits:',
      descPrefix: 'Train in free-roam mode to level up',
      descAnd: 'and',
      sugarRushBonus: ' (Sugar Rush active: +50% extra XP)',
      activeBtn: 'TRAINING LAND ACTIVE ON TRACK',
      activateBtn: 'ACTIVATE TRAINING LAND ON TRACK',
    },
    garageExtra: {
      unlockDemoBtn: 'Unlock in NFT Holder Demo',
      equippedPrefix: 'Equipped:',
    },
    bulletTime: {
      activeTitle: 'BULLET TIME — SELECT TARGET',
      racersOnTrack: 'RACERS ON TRACK',
      ahead: 'ahead',
      behind: 'behind',
      saveForLater: '[ESC] SAVE FOR LATER',
    },
    network: {
      devnet: 'DEVNET',
      mainnet: 'MAINNET',
      faucet: '+1 DEVNET SOL (FAUCET)',
      faucetSending: 'AIRDROPPING...',
      faucetOk: '+1 DEVNET SOL received!',
      faucetErr: 'Devnet faucet rate-limited. Try again shortly.',
      nonCustodialNote:
        'Non-custodial PvP: matches use signMessage agreements + direct onchain settlement (SystemProgram.transfer / SPL) with no intermediary escrow contract.',
    },
    chat: {
      title: 'LIVE STREAM CHAT',
      live: 'LIVE',
      placeholder: 'Send a message or reaction...',
      send: 'SEND',
      collapse: 'Hide Chat',
      expand: 'Show Chat',
      empty: 'No messages yet. Drop a reaction!',
      hostBadge: 'HOST',
      racerBadge: 'RACER',
      spectatorBadge: 'SPECTATOR',
      systemBadge: 'FEED',
    },
    community: {
      telegramCommunity: 'TELEGRAM COMMUNITY',
      findRivalsTg: '💬 Find rivals on Telegram',
      telegramTooltip: 'Gecko Dash Official Telegram',
    },
    spectator: {
      liveBanner: 'LIVE SPECTATOR MODE',
      controlsHidden: 'Watching live room standings — racing controls disabled',
      standings: 'LIVE STANDINGS',
      playersCount: 'PLAYERS',
      spectatorsCount: 'SPECTATORS',
    },
    graphics: {
      label: 'GRAPHICS',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit Fullscreen',
    },
    controlsGuide: {
      swipeTitle: '↕️ SWIPE UP / DOWN',
      swipeDesc: 'Change lanes',
      holdTitle: '👆 HOLD NITRO',
      holdDesc: 'Nitro Boost',
      tapTitle: '🎯 TAP ITEM',
      tapDesc: 'Launch item',
      desktopLine: '↑ / ↓ Lanes · SHIFT Nitro · E Item',
    },
    itemToast: {
      obtained: 'ITEM OBTAINED!',
      damagePrefix: '⚔️ DMG:',
      throwBtn: '🎯 THROW',
      useBtn: '⚡ USE',
    },
    roulette: {
      aimBtn: '🎯 AIM',
      dropBtn: '🍌 DROP',
      activateBtn: '🛡️ ACTIVATE',
    },
    finishBridge: {
      insectsEarned: 'insects captured',
      goToGarage: 'GO TO GARAGE →',
      garageReadyHint: 'Equip your rewards in the Garage',
      viewRanking: 'VIEW RANKING',
    },
    pvpStrip: {
      step1: '1. Escrow deposit',
      step2: '2. Live 1v1 race',
      step3: '3. Automatic payout to winner',
      devnetBadge: 'DEVNET · FREE TESTS',
      mainnetBadge: 'MAINNET · REAL SOL',
    },
    mobileFlow: {
      rotateTitle: 'Rotate your phone to race 🔄',
      rotateSubtitle: 'Landscape mode gives you full 5-lane vision.',
      playInPortrait: 'Play in portrait',
      countdownGo: 'GO!',
      objectBtn: 'ITEM',
    },
    pvpModal: {
      title: 'PVP ARENA MODE (5P • SOLANA P2P)',
      syncedDuel: 'SYNCHRONIZED DUEL',
      tabHost: 'Create Room (Host)',
      tabJoin: 'Join Room (Rival)',
      landLabel: 'Land (Track):',
      durationLabel: 'Race Duration:',
      nitroLabel: 'Nitro Boost:',
      nitroAllowed: 'Allowed',
      nitroDisabled: 'Disabled',
      nftsTraitsLabel: 'NFTs & Traits:',
      nftsActive: 'Active',
      nftsBalanced: 'Balanced (No NFTs)',
      duelModeLabel: 'Duel Mode:',
      friendlyMode: 'Friendly Duel (Free)',
      wagerMode: 'Token Wager',
      quickTokensLabel: 'Quick:',
      tokenSearchPlaceholder: 'SPL Token or Mint Address...',
      validateBtn: 'Validate',
      minSolRentNote: 'Minimum 0.002 SOL to cover rent-exempt for new Solana wallets',
      balancePrefix: 'Balance:',
      verifyBalanceHint: 'Verify your on-chain balance',
      verifyBalanceBtn: 'Verify Balance',
      checkingBalanceBtn: 'Checking...',
      wagerPerPlayer: 'Wager per player:',
      platformFee: 'Platform fee (5%):',
      winnerNetPrize: 'Net prize to winner (95%):',
      mainnetAtomicNote:
        '⚠️ Mainnet P2P uses direct atomic settlement (95% winner / 5% Treasury) without an escrow contract: both players must approve the transfer at the end.',
      roomCodeLabel: 'ROOM CODE:',
      copyInviteLinkBtn: 'COPY DUEL LINK',
      linkCopiedBtn: 'LINK COPIED',
      slotLabel: 'SLOT',
      waitingSlot: 'Waiting...',
      fillAiBotsLabel: 'Fill empty slots with AI Geckos',
      startFromTwoNote: 'No need to wait for 5 — start from 2/5',
      waitingForRivalBtn: 'WAITING FOR 1+ RIVAL (1/5)...',
      startNowBtn: 'START NOW ({count}/{max})',
      openRoomBtn: 'OPEN ROOM ({code})',
      simulateDuelBtn: 'TEST DUEL (SIM RIVAL)',
      selectedLandLabel: 'Selected land:',
      summaryNitroAllowed: 'Nitro Allowed',
      summaryNoNitro: 'No Nitro',
      summaryNftsActive: 'NFTs Active',
      summaryBalancedMode: 'Balanced Mode',
      joinInputPlaceholder: 'Paste 6-letter code or ?pvp= link...',
      connectBtn: 'Connect',
      connectingBtn: 'Connecting...',
      hostRulesTitle: 'HOST RULES ({code})',
      summaryLand: 'Land:',
      summaryDuration: 'Duration:',
      summaryNitro: 'Nitro:',
      summaryMode: 'Mode:',
      wagerSummaryValue: 'Wager {amount} {symbol} (≈ ${usd} USD)',
      playersInRoom: 'PLAYERS IN ROOM ({count}/{max}):',
      roleHost: 'Host',
      roleRival: 'Rival',
      spectatorAssignedNotice:
        'Slot 6+ or race in progress — You joined in automatic SPECTATOR MODE.',
      enterSpectatorBtn: 'ENTER AS LIVE SPECTATOR',
      inRoomWaitingBtn: '✅ IN ROOM ({count}/{max}) — WAITING FOR HOST',
      registeringInRoomBtn: 'JOINING ROOM...',
      signAndAcceptBtn: 'SIGN & ACCEPT DUEL',
      retryConnectionBtn: 'RETRY CONNECTION',
      searchingToken: 'Searching liquidity & decimals on CoinGecko / Solana...',
      tokenNoSplContract: 'Token found without a verified SPL contract on Solana.',
      tokenValidated: 'Token validated: {symbol} ({decimals} decimals • {price})',
      splMintDetected: 'SPL mint detected ({decimals} decimals).',
      tokenValidationFailed: 'Could not validate token on CoinGecko.',
      connectWalletBalance: 'Connect your Solana wallet to check on-chain balance.',
      insufficientBalance:
        'Insufficient balance: you have {balance} {symbol} and {required} is required.',
      balanceVerified: 'Balance verified: {balance} {symbol} available.',
      solanaRpcError: 'Solana RPC error: {detail}',
      connectWalletAirdrop: 'Connect your wallet first to receive +0.5 DEVNET SOL.',
      airdropReceived: '+0.5 DEVNET SOL received!',
      airdropBusy: 'RPC faucet busy — Wallet copied, open https://faucet.solana.com',
      walletNeedsSignMessage:
        'Your wallet must support message signing (signMessage) to wager.',
      signatureCanceled: 'Agreement signature canceled.',
      connectWalletEscrow: 'Connect your wallet to deposit into Escrow.',
      escrowDepositError: 'Error depositing wager into Escrow.',
      racerConnected: 'Racer connected! ({count}/{max})',
      roomOpened:
        'Room {code} open (1/5). Share the link to invite up to 4 rivals and spectators.',
      inviteLinkPrefix: 'Link: {link}',
      invalidRoomCode: 'Enter a valid room code (6 characters) or ?pvp= link.',
      connectingStep1: '1/3 Connecting...',
      connectingToRoom: 'Connecting to room {code}...',
      syncingRoomStep3: '3/3 Syncing room...',
      rulesReceivedPrompt:
        'Rules received. Press SIGN & ACCEPT DUEL to join the grid.',
      inRoomWaitingHost:
        '✅ IN ROOM ({count}/{max}) — Waiting for Host to press START',
      raceStartedSpectator:
        'Race already started. You joined in automatic Spectator Mode.',
      roomFullSpectator:
        'Room full (5/5 racers). You joined in automatic Spectator Mode.',
      sendingJoinToHost: 'Sending registration to Host... awaiting confirmation...',
    },
  },
  es: {
    nav: {
      home: 'INICIO',
      play: 'JUGAR',
      garage: 'GARAGE',
      pvp: 'PVP (HASTA 5)',
      leaderboard: 'RANKING',
      booster: 'BOOSTER',
    },
    header: {
      subtitle: 'Arcade de 5 Carriles • Economía en Vivo',
      candyBalance: 'Balance Candy',
      sandbox: 'DEMO SANDBOX:',
      howToPlay: 'CÓMO JUGAR',
      liveTokenFuel: 'TOKEN FUEL',
      coingeckoLive: 'CoinGecko Live',
      loadingPrices: 'Cargando precios reales de CoinGecko...',
      selectFuelTitle: 'Haz clic para correr con este Token Fuel',
      settingsTitle: 'AJUSTES',
      mobileControls: 'Controles móviles',
      swipe: 'Swipe',
      buttons: 'Botones',
      showFpsLabel: 'Mostrar FPS',
      showItemToastsLabel: 'Notificaciones de ítems (Toasts)',
      masterVolumeLabel: 'Volumen general',
    },
    landing: {
      badge: 'SOLANA × COINGECKO LONG TAIL HACKATHON',
      heroSubtitle: '16-BIT SOLANA ARCADE RACER • ECONOMÍA EN VIVO',
      heroDesc:
        'Corre por 5 carriles neón, esquiva obstáculos, caza insectos y reta a otros jugadores en partidas rápidas de 1 minuto.',
      pressStart: '▶ JUGAR GRATIS AHORA (SIN WALLET)',
      playFreeSubtitle: 'Sin wallet · 60 segundos',
      tokenFuelMicro: 'Verde: más velocidad y Nitro · Rojo: mayor riesgo y hasta ×1,75 puntos',
      pvpArena: '⚔️ RETAR AMIGOS (PVP)',
      howToPlay: '? CÓMO JUGAR',
      f2pTag: '100% Jugable Gratis sin Wallet',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: 'Solana Seeker Mobile Ready',
      stepsTitle: 'CÓMO FUNCIONA EN 3 PASOS',
      step1Title: '1. ELIGE TU GECKO Y PISTA GRATIS',
      step1Desc:
        'Empieza al instante sin wallet o conecta Phantom/Backpack para usar Geckos NFT y guardar tus récords verificados.',
      step2Title: '2. CORRE POR 5 CARRILES Y USA TURBOS',
      step2Desc:
        'Cambia entre 5 carriles, caza insectos para cargar energía, activa Nitro y recoge Alpha Pods para lanzar objetos.',
      step3Title: '3. SUBE EN EL RANKING O COMPITE CON AMIGOS',
      step3Desc:
        'Supera el Ranking Global de 60 segundos o abre una sala PvP de 2 a 5 jugadores (amistosa o con apuesta en Solana).',
      mechanicsTitle: 'FUNCIONES PRINCIPALES',
      mechanicsCount: '4 SISTEMAS INTEGRADOS',
      mech1Title: 'LIVE TOKEN FUEL',
      mech1Desc:
        'Verde: más velocidad y Nitro · Rojo: mayor riesgo y hasta ×1,75 puntos',
      mech2Title: '6 TIERRAS UNIFICADAS',
      mech2Desc:
        'Candy Street (Gratis) + 5 Tierras temáticas (Carrera + Entrenamiento). Entrenar en la Tierra afín a tu Gecko da x2 XP.',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        'Cápsulas esmeralda y doradas con Misiles Vela Roja, Bananas Rug-Pull, escudos, imanes y accesorios exclusivos.',
      mech4Title: 'PVP ONCHAIN Y PASAPORTE',
      mech4Desc:
        'Duelos P2P en tiempo real con reglas del Host, apuestas en SOL/SPL verificadas onchain y récords firmados con signMessage.',
      rosterTitle: 'ROSTER DE GECKOS',
      rosterHint: 'Haz clic en cualquiera para correr',
      runWithGecko: '▶ CORRER CON ESTE GECKO',
      wearablesTitle: 'WEARABLES Y COLECCIONABLES ALPHA',
      officialCollab: 'COLABORACIÓN OFICIAL • @LaFamilia_so',
      equipFedoraBtn: '🎩 EQUIPAR LA FAMILIA FEDORA',
      landsTitle: 'LAS 6 TIERRAS (CIRCUITO + TRAINING LAND)',
      landsHint: 'Elige una Tierra para iniciar',
      quickGarageTitle: 'GARAJE Y SOMBREROS',
      quickGarageDesc: 'Equipa La Familia Fedora, mejora velocidad/escudo y personaliza tu corredor.',
      quickGarageCta: 'ABRIR GARAJE →',
      quickPvpTitle: 'ARENA PVP CON ESCROW',
      quickPvpDesc: 'Retos 1v1 on-chain en Solana con depósito verificado y pago automático.',
      quickPvpCta: 'ENTRAR A PVP →',
      quickRankingTitle: 'RANKING .SKR / .SOL',
      quickRankingDesc: 'Clasificación global, carreras firmadas con signMessage y récords de distancia.',
      quickRankingCta: 'VER RANKING →',
    },
    howToPlay: {
      title: 'CÓMO JUGAR A GECKO DASH',
      subtitle: 'Domina los 5 carriles neón en menos de 1 minuto',
      close: 'CERRAR',
      readyBtn: '¡ENTENDIDO — A CORRER!',
      b1Title: '1. Juega gratis o con Wallet',
      b1Desc:
        'Juega al instante sin wallet o conecta Phantom / Backpack / Solflare para guardar récords verificados y competir en PvP.',
      b2Title: '2. Controles en 5 Carriles (PC y Móvil)',
      b2Desc:
        'Cambia de carril con ↑/↓ o W/S en PC (botones SUBIR/BAJAR en móvil), activa Turbo con Shift / NITRO y lanza objetos con E / Enter / OBJETO.',
      b3Title: '3. Token Fuel (Velocidad en vivo)',
      b3Desc:
        'Elige SOL, BONK, WIF, JUP, POPCAT o cualquier token de Solana. En verde (+24h) da más velocidad y Nitro; en rojo (-24h) multiplica tus puntos.',
      b4Title: '4. Insectos, Alpha Pods y Cámara Lenta',
      b4Desc:
        'Caza insectos para sumar puntos y energía. Recoge cubos Alpha Pod para activar Cámara Lenta, elegir objetivo (1–4) o activar escudo.',
      b5Title: '5. Carreras, Entrenamiento y PvP (2–5 jugadores)',
      b5Desc:
        'Modo Carrera dura 60s para el Ranking Global. Entrenamiento sube nivel y stats (x2 XP si coincide el trait). PvP soporta de 2 a 5 jugadores.',
      aboutTitle: '¿QUÉ ES GECKO DASH?',
      aboutDesc:
        'Un arcade de carreras en 5 carriles de 60 segundos impulsado por precios en vivo de tokens de Solana. Esquiva peligros, recoge mejoras y supera a tus rivales.',
      controlsTitle: 'CONTROLES',
      controlsMobile: 'Móvil: Desliza arriba/abajo para cambiar de carril · Mantén pulsado para Nitro · Toca el botón de ítem para usarlo',
      controlsPc: 'PC: ↑/↓ o W/S para cambiar de carril · Shift para Nitro · E o Enter para usar ítem',
      collectiblesTitle: 'QUÉ RECOGER EN LA PISTA',
      insectsName: 'Insectos',
      insectsDesc: 'Los insectos capturados recargan Nitro, suman puntos y dan XP de entrenamiento.',
      candiesName: 'Candies',
      candiesDesc: 'Reclama +10 🍬 al día en el Garaje (o desde el contador 🍬 de la cabecera) y gana más tras las carreras. Gástalos allí en Sugar Rush (velocidad, XP y puntuación) o en el sombrero La Familia Fedora.',
      podsName: 'Alpha Pods [?]',
      podsDesc: 'Cajas esmeralda giratorias que otorgan ítems de ataque, trampa o defensa.',
      turbosName: 'Turbos',
      turbosDesc: 'Flechas de neón en el suelo que activan un impulso instantáneo de velocidad.',
      itemsTitle: 'ÍTEMS DE ALPHA POD',
      catAttack: 'Ataque: Misiles Vela Roja y Green Pumps para frenar a los rivales que van delante.',
      catTrap: 'Trampa: Bananas Rug-Pull que sueltas detrás para hacer patinar a quienes te persiguen.',
      catDefense: 'Defensa: Escudos Diamante, Imanes de monedas y Capa Fantasma de protección.',
      avoidTitle: 'QUÉ EVITAR',
      avoidDesc: 'Esquiva barreras rojas, manchas de aceite y proyectiles rivales — chocar con ellos te frena y rompe tu combo.',
    },
    race: {
      titleRace: 'CARRERA 2D (01:00)',
      titleTraining: 'TRAINING LAND (LIBRE)',
      insectsLabel: 'INSECTOS',
      alphaPodEmpty: 'Alpha Pod vacío',
      alphaPodLabel: 'ALPHA POD',
      useItem: 'OBJETO',
      laneUp: 'SUBIR',
      laneDown: 'BAJAR',
      nitroBtn: 'NITRO',
      endTraining: 'TERMINAR ENTRENAMIENTO',
      startRace: 'INICIAR CARRERA (01:00)',
      startTraining: 'INICIAR TRAINING LAND',
      runAgain: 'CORRER DE NUEVO',
      finishTitle: 'META',
      hit: '🎯 Impacto a {name} (−{speed} km/h)',
      blockedBy: '🛡️ {name} bloqueó el ataque',
      blocked: '🛡️ ¡Ataque bloqueado!',
      hitBy: '⚠️ Impacto de {name} (−25 km/h)',
      incoming: '⚠️ ATAQUE ENTRANTE',
      aiming: '⚡ Cámara lenta · Elige objetivo',
      drop: '🍌 {item} en tu carril',
      throwAt: '🎯 {item} contra {name}',
      beetle: '🪲 Escarabajo Esmeralda +50 PTS',
      unlocked: 'Accesorio desbloqueado',
      utility: 'Defensa / utilidad',
      you: 'TÚ',
      rival: 'RIVAL',
      ready: '¡LISTO!',
      place: 'POSICIÓN',
      maxSpeed: 'VELOCIDAD MÁX.',
      trainingDone: '¡ENTRENAMIENTO CONSOLIDADO!',
      trainAgain: 'SEGUIR ENTRENANDO',
      raceNow: 'IR A CARRERA',
      lockedNitro: 'NITRO DESACTIVADO (PVP)',
      signatures: 'Firmas',
      wager: 'Apuesta',
      winner: 'ganador',
      paid: 'Pago confirmado',
      retryPayment: 'REINTENTAR PAGO',
      payWager: 'FIRMAR Y PAGAR APUESTA',
      signRecord: 'FIRMAR RÉCORD ONCHAIN',
      signing: 'FIRMANDO...',
      recordVerified: 'RÉCORD VERIFICADO',
      pvpWon: '¡GANASTE EL DUELO PVP!',
      pvpLost: 'VICTORIA DEL RIVAL',
      exitPvp: 'SALIR DE PVP',
      settleSol: 'LIQUIDAR APUESTA SOLANA',
      practiceModeTitle: 'MODO PRÁCTICA (SIN MOVIMIENTO ON-CHAIN)',
      practiceModeDesc: 'Crea una sala con 2 wallets reales para liquidar apuestas on-chain.',
      canvasHintLanes: '[↑ / ↓] 5 CARRILES',
      canvasHintInsects: 'INSECTOS = +ENERGÍA',
      canvasHintPod: 'CAJA [?] = PODER',
      coinGeckoImpactPos: 'VELOCIDAD & NITRO',
      coinGeckoImpactNeg: 'MODO RIESGO x{mult} PUNTOS',
    },
    garage: {
      title: 'GARAGE DE GECKOS (F2P vs NFTs CULTURALES)',
      subtitle: 'Cada Gecko tiene traits nativos que otorgan XP x2 en su Tierra natal.',
      wearablesTitle: 'WEARABLES Y COLECCIONABLES',
      wearablesDesc: 'Desbloquea wearables en CoinGecko Alpha Pods en pista y equipa 1 en',
      boostAndLook: 'Boost + Apariencia',
      lookOnly: 'Solo Apariencia',
      equip: 'Equipar',
      unequip: 'Desequipar',
      equipped: 'EQUIPADO',
      unlockInPods: 'Salen en Alpha Pods',
    },
    leaderboard: {
      title: 'RANKING GLOBAL Y RÉCORDS VERIFICADOS',
      subtitle: 'Todos los jugadores registrados con firma signMessage y dominios .skr / .sol.',
      player: 'JUGADOR',
      gecko: 'GECKO',
      land: 'TIERRA',
      token: 'TOKEN',
      distance: 'DISTANCIA',
      score: 'SCORE',
      verifiedWallet: 'WALLET VERIFICADA',
      playNow: 'IR A CORRER',
      searchPlaceholder: 'Buscar por wallet, dominio .skr o .sol, Gecko...',
      totalPlayers: 'JUGADORES REGISTRADOS',
      noResults: 'No se encontraron jugadores con esa búsqueda.',
    },
    pvpView: {
      title: 'ARENA PVP — MULTIJUGADOR Y ESPECTADOR',
      subtitle: 'Reta hasta a 5 corredores o juega duelos 1v1 con tokens de Solana.',
      openLobby: 'ABRIR LOBBY PVP',
      spectatorNote: 'Modo espectador y sincronización de salas hasta 5 jugadores listo.',
    },
    pvpExtra: {
      verifyBalance: 'VERIFICAR SALDO',
      checkingBalance: 'Verificando saldo...',
      startNowWith: 'INICIAR AHORA CON LOS QUE HAY',
      noWaitNote: 'Puedes iniciar en cualquier momento desde 2 jugadores (sin esperar a 5)',
      fillAiBots: 'Rellenar cupos vacíos con Geckos IA',
    },
    appBar: {
      fedoraEquipped: '🎩 La Familia Fedora equipada (BOOST + LOOK)',
      fedoraPrompt: 'Equipa La Familia Fedora para boost + estilo',
      equipFedora: '🎩 EQUIPAR LA FAMILIA FEDORA',
    },
    audio: {
      button: 'AUDIO / MÚSICA',
      title: 'AUDIO 16-BIT Y REPRODUCTOR DE MÚSICA',
      muteAll: 'SILENCIAR TODO',
      sfxLabel: 'Volumen SFX 16-Bit',
      chiptuneLabel: 'Música Chiptune Interna',
      mediaTitle: 'CONECTAR YOUTUBE / SPOTIFY',
      mediaPlaceholder: 'Pega enlace de YouTube o Spotify (canción, playlist, álbum)...',
      loadMedia: 'Cargar',
      quickPresets: 'Playlists rápidas Gaming / Synthwave:',
      minimize: 'Minimizar',
      closePlayer: 'Cerrar',
      invalidUrl: 'URL inválida. Usa youtube.com/watch?v=..., youtu.be/... o open.spotify.com/...',
    },
    tokenFuel: {
      title: 'TOKEN FUEL',
      refresh: 'Refrescar',
      refreshTitle: 'Refrescar precios en vivo',
      searchPlaceholder: 'Ticker (ej. BONK) o Mint Address de Solana...',
      searchBtn: 'Buscar',
      liveSource: 'Datos en vivo · CoinGecko API',
      updatedAgo: 'Actualizado hace {s}s',
      loading: 'Cargando datos en vivo de CoinGecko...',
      greenEffect: 'Token en Verde: +Velocidad Punta y recarga rápida de Nitro',
      redEffect: 'Degen Volatility: Multiplicador x{mult} de puntos por riesgo',
      fallbackErr: 'No se pudo conectar con CoinGecko. Reintentando pronto.',
      notFoundErr: 'No se encontró el token "{q}".',
    },
    candy: {
      dailyClaimed: 'Reclamado Hoy (+{pct}% Velocidad)',
      claimDaily: '🍬 Reclamar Candy Diario (+{pct}% Velocidad)',
      dayPrefix: 'Día',
      speedSuffix: 'Velocidad',
      sugarRushActive: 'SUGAR RUSH ACTIVO',
      trailLabel: 'Estela',
      sugarRushInactive: 'Sugar Rush inactivo — Reclama Candy o canjea un código',
      codePlaceholder: 'CÓDIGO (EJ. GECKO2026)',
      redeemBtn: 'Canjear',
    },
    tracks: {
      title: '6 TIERRAS UNIFICADAS (TRACK + TRAINING LAND)',
      subtitle: 'Cada Tierra es 1 solo NFT de Circuito y Sala de Training. Elige modo antes de correr:',
      modeRace: 'CARRERA (1:00)',
      modeTraining: 'TRAINING LAND (LIBRE)',
      landNftTag: 'LAND NFT (TRACK + TRAINING)',
      nftLand: 'NFT LAND',
      f2pBase: 'F2P BASE',
      nativeGecko: 'Gecko Natal:',
      traitsXp: 'Traits XP x2:',
      xp2Active: 'XP x2 ACTIVO',
      boostLabel: 'Boost:',
      rain: 'Lluvia',
      moreTurbos: '+Turbos',
    },
    training: {
      title: 'TRAINING LAND STATS',
      localSession: 'LocalStorage Sesión',
      landLabel: 'Tierra:',
      xp2Accel: 'XP x2 + MEJORA ACELERADA',
      traitsLabel: 'Traits x2:',
      descPrefix: 'Entrena en pista libre para subir',
      descAnd: 'y',
      sugarRushBonus: ' (Sugar Rush activo: +50% XP extra)',
      activeBtn: 'TRAINING LAND ACTIVO EN PISTA',
      activateBtn: 'ACTIVAR TRAINING LAND EN PISTA',
    },
    garageExtra: {
      unlockDemoBtn: 'Desbloquear en Demo NFT Holder',
      equippedPrefix: 'Equipado:',
    },
    bulletTime: {
      activeTitle: 'CÁMARA LENTA — ELIGE OBJETIVO',
      racersOnTrack: 'CORREDORES EN PISTA',
      ahead: 'delante',
      behind: 'detrás',
      saveForLater: '[ESC] GUARDAR PARA DESPUÉS',
    },
    network: {
      devnet: 'DEVNET',
      mainnet: 'MAINNET',
      faucet: '+1 DEVNET SOL (FAUCET)',
      faucetSending: 'SOLICITANDO...',
      faucetOk: '¡+1 DEVNET SOL recibido!',
      faucetErr: 'Faucet de Devnet limitado. Intenta en unos segundos.',
      nonCustodialNote:
        'PvP no custodial: las partidas usan acuerdos firmados con signMessage + liquidación directa onchain (SystemProgram.transfer / SPL) sin contrato escrow intermedio.',
    },
    chat: {
      title: 'CHAT EN VIVO (STREAM)',
      live: 'EN VIVO',
      placeholder: 'Envía un mensaje o reacción...',
      send: 'ENVIAR',
      collapse: 'Ocultar Chat',
      expand: 'Abrir Chat',
      empty: 'Aún no hay mensajes. ¡Manda una reacción!',
      hostBadge: 'HOST',
      racerBadge: 'RACER',
      spectatorBadge: 'ESPECTADOR',
      systemBadge: 'FEED',
    },
    community: {
      telegramCommunity: 'COMUNIDAD TELEGRAM',
      findRivalsTg: '💬 Buscar rivales en Telegram',
      telegramTooltip: 'Comunidad oficial de Telegram',
    },
    spectator: {
      liveBanner: 'MODO ESPECTADOR EN VIVO',
      controlsHidden: 'Viendo posiciones de la sala en vivo — controles desactivados',
      standings: 'POSICIONES EN VIVO',
      playersCount: 'JUGADORES',
      spectatorsCount: 'ESPECTADORES',
    },
    graphics: {
      label: 'GRÁFICOS',
      fullscreen: 'Pantalla completa',
      exitFullscreen: 'Salir de pantalla completa',
    },
    controlsGuide: {
      swipeTitle: '↕️ DESLIZA ARRIBA / ABAJO',
      swipeDesc: 'Cambia de carril',
      holdTitle: '👆 MANTÉN NITRO',
      holdDesc: 'Activa Nitro',
      tapTitle: '🎯 TOCA OBJETO',
      tapDesc: 'Usa tu ítem',
      desktopLine: '↑ / ↓ Carriles · SHIFT Nitro · E Ítem',
    },
    itemToast: {
      obtained: '¡ÍTEM OBTENIDO!',
      damagePrefix: '⚔️ DAÑO:',
      throwBtn: '🎯 LANZAR',
      useBtn: '⚡ USAR',
    },
    roulette: {
      aimBtn: '🎯 APUNTAR',
      dropBtn: '🍌 SOLTAR',
      activateBtn: '🛡️ ACTIVAR',
    },
    finishBridge: {
      insectsEarned: 'insectos capturados',
      goToGarage: 'IR AL GARAJE →',
      garageReadyHint: 'Equipa tus recompensas en el Garaje',
      viewRanking: 'VER RANKING',
    },
    pvpStrip: {
      step1: '1. Depósito en Escrow',
      step2: '2. Carrera 1v1 en vivo',
      step3: '3. Pago automático al ganador',
      devnetBadge: 'DEVNET · PRUEBAS GRATIS',
      mainnetBadge: 'MAINNET · SOL REAL',
    },
    mobileFlow: {
      rotateTitle: 'Gira tu teléfono para correr 🔄',
      rotateSubtitle: 'El modo horizontal te da visión completa de los 5 carriles.',
      playInPortrait: 'Jugar en vertical',
      countdownGo: '¡YA!',
      objectBtn: 'OBJETO',
    },
    pvpModal: {
      title: 'MODO PVP ARENA (5P • SOLANA P2P)',
      syncedDuel: 'DUELO SINCRONIZADO',
      tabHost: 'Crear Sala (Host)',
      tabJoin: 'Unirse a Sala (Rival)',
      landLabel: 'Tierra (Circuito):',
      durationLabel: 'Tiempo de Carrera:',
      nitroLabel: 'Nitro Boost:',
      nitroAllowed: 'Permitido',
      nitroDisabled: 'Prohibido',
      nftsTraitsLabel: 'NFTs & Traits:',
      nftsActive: 'Activos',
      nftsBalanced: 'Igualado (Sin NFTs)',
      duelModeLabel: 'Modalidad del Duelo:',
      friendlyMode: 'Duelo Amistoso (Gratis)',
      wagerMode: 'Apuesta de Tokens',
      quickTokensLabel: 'Rápidos:',
      tokenSearchPlaceholder: 'Token SPL o Mint Address...',
      validateBtn: 'Validar',
      minSolRentNote: 'Mínimo 0.002 SOL para cubrir el rent-exempt de wallets nuevas en Solana',
      balancePrefix: 'Saldo:',
      verifyBalanceHint: 'Verifica tu saldo onchain',
      verifyBalanceBtn: 'Verificar Saldo',
      checkingBalanceBtn: 'Verificando...',
      wagerPerPlayer: 'Apuesta por jugador:',
      platformFee: 'Comisión de plataforma (5%):',
      winnerNetPrize: 'Premio neto al ganador (95%):',
      mainnetAtomicNote:
        '⚠️ Mainnet P2P usa liquidación atómica directa (95% ganador / 5% Treasury) sin contrato escrow: requiere que ambos jugadores aprueben el envío al finalizar.',
      roomCodeLabel: 'CÓDIGO DE SALA:',
      copyInviteLinkBtn: 'COPIAR ENLACE DE DUELO',
      linkCopiedBtn: 'ENLACE COPIADO',
      slotLabel: 'SLOT',
      waitingSlot: 'Esperando...',
      fillAiBotsLabel: 'Rellenar cupos vacíos con Geckos IA',
      startFromTwoNote: 'No hace falta esperar a 5 — inicia desde 2/5',
      waitingForRivalBtn: 'ESPERANDO AL MENOS 1 RIVAL (1/5)...',
      startNowBtn: 'INICIAR AHORA ({count}/{max})',
      openRoomBtn: 'ABRIR SALA ({code})',
      simulateDuelBtn: 'PROBAR DUELO (SIMULAR RIVAL)',
      selectedLandLabel: 'Tierra elegida:',
      summaryNitroAllowed: 'Nitro Permitido',
      summaryNoNitro: 'Sin Nitro',
      summaryNftsActive: 'NFTs Activos',
      summaryBalancedMode: 'Modo Igualado',
      joinInputPlaceholder: 'Pega código de 6 letras o enlace ?pvp=...',
      connectBtn: 'Conectar',
      connectingBtn: 'Conectando...',
      hostRulesTitle: 'REGLAS DEL HOST ({code})',
      summaryLand: 'Tierra:',
      summaryDuration: 'Tiempo:',
      summaryNitro: 'Nitro:',
      summaryMode: 'Modalidad:',
      wagerSummaryValue: 'Apuesta {amount} {symbol} (≈ ${usd} USD)',
      playersInRoom: 'JUGADORES EN SALA ({count}/{max}):',
      roleHost: 'Host',
      roleRival: 'Rival',
      spectatorAssignedNotice:
        'Cupo 6+ o carrera en curso — Entraste en MODO ESPECTADOR automático.',
      enterSpectatorBtn: 'ENTRAR COMO ESPECTADOR EN VIVO',
      inRoomWaitingBtn: '✅ DENTRO DE LA SALA ({count}/{max}) — ESPERANDO AL HOST',
      registeringInRoomBtn: 'REGISTRANDO EN SALA...',
      signAndAcceptBtn: 'FIRMAR Y ACEPTAR DUELO',
      retryConnectionBtn: 'REINTENTAR CONEXIÓN',
      searchingToken: 'Buscando liquidez y decimales en CoinGecko / Solana...',
      tokenNoSplContract: 'Token encontrado sin contrato SPL verificado en Solana.',
      tokenValidated: 'Token validado: {symbol} ({decimals} decimales • {price})',
      splMintDetected: 'Mint SPL detectado ({decimals} decimales).',
      tokenValidationFailed: 'No se pudo validar el token en CoinGecko.',
      connectWalletBalance: 'Conecta tu wallet de Solana para verificar saldo onchain.',
      insufficientBalance:
        'Saldo insuficiente: tienes {balance} {symbol} y se requieren {required}.',
      balanceVerified: 'Saldo verificado: {balance} {symbol} disponibles.',
      solanaRpcError: 'Error RPC Solana: {detail}',
      connectWalletAirdrop: 'Conecta tu wallet primero para recibir +0.5 DEVNET SOL.',
      airdropReceived: '+0.5 DEVNET SOL recibido!',
      airdropBusy: 'Faucet RPC ocupado — Wallet copiada, abre https://faucet.solana.com',
      walletNeedsSignMessage:
        'Tu wallet debe soportar firma de mensajes (signMessage) para apostar.',
      signatureCanceled: 'Firma de contrato cancelada.',
      connectWalletEscrow: 'Conecta tu wallet para depositar en Escrow.',
      escrowDepositError: 'Error depositando apuesta en Escrow.',
      racerConnected: '¡Corredor conectado! ({count}/{max})',
      roomOpened:
        'Sala {code} abierta (1/5). Comparte el enlace para invitar hasta 4 rivales y espectadores.',
      inviteLinkPrefix: 'Enlace: {link}',
      invalidRoomCode: 'Ingresa un código de sala válido (6 caracteres) o enlace ?pvp=',
      connectingStep1: '1/3 Conectando...',
      connectingToRoom: 'Conectando a sala {code}...',
      syncingRoomStep3: '3/3 Sincronizando sala...',
      rulesReceivedPrompt:
        'Reglas recibidas. Pulsa FIRMAR Y ACEPTAR DUELO para entrar a la parrilla.',
      inRoomWaitingHost:
        '✅ DENTRO DE LA SALA ({count}/{max}) — Esperando que el Host pulse INICIAR',
      raceStartedSpectator:
        'La carrera ya inició. Entraste en Modo Espectador automático.',
      roomFullSpectator:
        'Sala llena (5/5 corredores). Entraste en Modo Espectador automático.',
      sendingJoinToHost: 'Enviando registro al Host... esperando confirmación...',
    },
  },
  zh: {
    nav: {
      home: '首页',
      play: '开始游戏',
      garage: '车库',
      pvp: 'PVP (最多5人)',
      leaderboard: '排行榜',
      booster: '金库',
    },
    header: {
      subtitle: '5 赛道街机赛车 • 实时代币经济',
      candyBalance: '糖果余额',
      sandbox: '演示沙盒:',
      howToPlay: '玩法指南',
      liveTokenFuel: '代币燃料',
      coingeckoLive: 'CoinGecko 实时',
      loadingPrices: '正在加载 CoinGecko 实时价格...',
      settingsTitle: '设置',
      mobileControls: '移动控制',
      swipe: '滑动',
      buttons: '按钮',
      showFpsLabel: '显示 FPS',
      showItemToastsLabel: '道具弹窗提示 (Toasts)',
      masterVolumeLabel: '总音量',
      selectFuelTitle: '点击选择该代币作为燃料出战',
    },
    landing: {
      badge: 'SOLANA × COINGECKO 长尾黑客松',
      heroSubtitle: '16位 SOLANA 街机赛车 • 实时代币经济',
      heroDesc:
        '在5条霓虹赛道上疾驰，躲避障碍、捕捉昆虫，并在1分钟极速对决中挑战其他玩家。',
      pressStart: '▶ 立即免费游玩（无需钱包）',
      playFreeSubtitle: '无需钱包 · 60 秒',
      tokenFuelMicro: '上涨提升速度和氮气恢复 · 下跌风险更高，积分最高 ×1.75',
      pvpArena: '⚔️ 挑战好友 (PVP)',
      howToPlay: '? 玩法指南',
      f2pTag: '无需钱包 100% 免费畅玩',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: '支持 Solana Seeker 手机',
      stepsTitle: '3 步快速上手',
      step1Title: '1. 免费选择你的壁虎与赛道',
      step1Desc:
        '无需钱包即可立即开跑，或连接 Phantom / Backpack 解锁 NFT 壁虎并保存链上认证战绩。',
      step2Title: '2. 5 赛道竞速与氮气加速',
      step2Desc:
        '在5条赛道间灵活变道，捕捉昆虫充能，触发氮气冲刺并拾取 Alpha Pods 发射道具。',
      step3Title: '3. 冲击排行榜或好友对决',
      step3Desc:
        '挑战60秒全球排行榜，或创建 2–5 人 PvP 房间（支持友谊赛或 Solana 代币对决）。',
      mechanicsTitle: '核心玩法特色',
      mechanicsCount: '4 大集成系统',
      mech1Title: '实时代币燃料',
      mech1Desc:
        '上涨提升速度和氮气恢复 · 下跌风险更高，积分最高 ×1.75',
      mech2Title: '6 大统一领地',
      mech2Desc:
        '糖果街 (免费) + 5 个主题领地（竞速 + 训练）。在匹配壁虎特性的领地训练可获得双倍 XP。',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        '赛道上的翠绿金色能量舱可开出红蜡烛导弹、Rug 香蕉皮、护盾、磁铁以及稀有配饰。',
      mech4Title: '链上 PVP 与通行证',
      mech4Desc:
        '房主锁定规则的 P2P 对决、Solana 代币链上结算，以及使用 signMessage 加密签名的战绩认证。',
      rosterTitle: '壁虎阵容',
      rosterHint: '点击任意壁虎立即出战',
      runWithGecko: '▶ 使用该壁虎出战',
      wearablesTitle: '穿戴装备与 ALPHA 收藏品',
      officialCollab: '官方联名 • @LaFamilia_so',
      equipFedoraBtn: '🎩 装备 LA FAMILIA 礼帽',
      landsTitle: '6 大领地 (赛道 + 训练场)',
      landsHint: '选择领地开始竞速',
      quickGarageTitle: '车库与帽子装扮',
      quickGarageDesc: '装备 La Familia 礼帽，升级速度与护盾，定制专属壁虎车手。',
      quickGarageCta: '进入车库 →',
      quickPvpTitle: 'PVP 托管竞技场',
      quickPvpDesc: 'Solana 链上 1v1 对决，预存托管自动验证与即时结算。',
      quickPvpCta: '进入 PVP →',
      quickRankingTitle: '.SKR / .SOL 排行榜',
      quickRankingDesc: '全球积分榜、signMessage 链上验证战绩与距离纪录。',
      quickRankingCta: '查看榜单 →',
    },
    howToPlay: {
      title: 'GECKO DASH 玩法指南',
      subtitle: '1分钟轻松掌握 5 赛道霓虹竞速',
      close: '关闭',
      readyBtn: '明白了 — 立即开跑！',
      aboutTitle: 'Gecko Dash 是什么？',
      aboutDesc: '60 秒、5 条霓虹赛道的街机竞速：实时 CoinGecko 行情影响你的速度与氮气，对战智能机器人或在 Solana 托管下进行 1v1 PvP。',
      controlsTitle: '操作',
      controlsMobile: '手机：上/下滑动 = 换 1 条赛道 · 长按 = 氮气 · 点按钮 = 使用/投掷道具',
      controlsPc: '电脑：↑/↓ 或 W/S 换道 · 按住 Shift 氮气 · E/Enter 使用道具',
      collectiblesTitle: '赛道上的收集物',
      insectsName: '昆虫',
      insectsDesc: '捕获昆虫可补充氮气、增加积分并获得训练经验。',
      candiesName: 'CoinGecko 糖果',
      candiesDesc: '在车库（或点击顶部 🍬 计数）每天领取 +10 🍬，赛后还能获得更多。可在车库花费于 Sugar Rush（速度、经验和积分加成）或 La Familia Fedora 帽子。',
      podsName: 'Alpha 箱 [?]',
      podsDesc: '触发马里奥赛车式轮盘，随机获得道具。',
      turbosName: '加速板 (>>)',
      turbosDesc: '经过时立即加速。',
      itemsTitle: '道具目录',
      catAttack: '攻击',
      catTrap: '陷阱',
      catDefense: '防御/辅助',
      avoidTitle: '需要避开',
      avoidDesc: '赛道障碍、Rug-Pull 香蕉陷阱，以及带有 ⚠️ 来袭警告的敌方攻击：换道躲避或用护盾抵挡。',
      b1Title: '1. 免费游玩或连接钱包',
      b1Desc:
        '无需钱包即可立即畅玩，或连接 Phantom / Backpack / Solflare 保存链上战绩并参与 PvP 对决。',
      b2Title: '2. 5 赛道操控（电脑与手机）',
      b2Desc:
        '电脑端使用 ↑/↓ 或 W/S 变道（手机端使用上/下按钮），Shift / NITRO 开启加速，E / Enter / 道具 释放道具。',
      b3Title: '3. 代币燃料（实时速度）',
      b3Desc:
        '选择 SOL、BONK、WIF、JUP、POPCAT 或任意 Solana 代币。24h 上涨提升速度与氮气；下跌则激活 Degen 高分倍率。',
      b4Title: '4. 昆虫、Alpha Pods 与子弹时间',
      b4Desc:
        '捕捉昆虫获取积分与能量。拾取 Alpha Pods 进入子弹时间，选择攻击目标 (1–4) 或开启护盾。',
      b5Title: '5. 竞速、训练与 PvP（2–5 人）',
      b5Desc:
        '竞速模式 60 秒冲击全球榜单。训练模式提升壁虎等级与属性（匹配领地双倍 XP）。PvP 支持 2 至 5 人同场竞技。',
    },
    race: {
      titleRace: '2D 竞速 (01:00)',
      titleTraining: '训练场 (自由模式)',
      insectsLabel: '昆虫',
      alphaPodEmpty: 'Alpha Pod 空',
      alphaPodLabel: 'ALPHA POD',
      useItem: '道具',
      laneUp: '上移',
      laneDown: '下移',
      nitroBtn: '氮气',
      endTraining: '结束训练',
      startRace: '开始竞速 (01:00)',
      startTraining: '进入训练场',
      runAgain: '再来一局',
      finishTitle: '到达终点',
      hit: '🎯 击中 {name}（−{speed} km/h）',
      blockedBy: '🛡️ {name} 挡住了攻击',
      blocked: '🛡️ 已挡住攻击！',
      hitBy: '⚠️ 被 {name} 击中（−25 km/h）',
      incoming: '⚠️ 攻击来袭',
      aiming: '⚡ 子弹时间 · 选择目标',
      drop: '🍌 已在你的赛道放下{item}',
      throwAt: '🎯 对 {name} 使用{item}',
      beetle: '🪲 翡翠甲虫 +50 分',
      unlocked: '已解锁配饰',
      utility: '防御 / 辅助',
      you: '你',
      rival: '对手',
      ready: '准备！',
      place: '名次',
      maxSpeed: '最高速度',
      trainingDone: '训练已保存',
      trainAgain: '继续训练',
      raceNow: '开始竞速',
      lockedNitro: '氮气已关闭 (PVP)',
      signatures: '签名',
      wager: '赌注',
      winner: '赢家',
      paid: '支付已确认',
      retryPayment: '重试支付',
      payWager: '签名并支付赌注',
      signRecord: '链上签名战绩',
      signing: '签名中...',
      recordVerified: '战绩已验证',
      pvpWon: '你赢得了 PVP 对决！',
      pvpLost: '对手获胜',
      exitPvp: '退出 PVP',
      settleSol: '结算 SOL 赌注',
      practiceModeTitle: '练习模式（无链上资金流动）',
      practiceModeDesc: '使用 2 个真实钱包创建房间即可进行链上代币结算。',
      canvasHintLanes: '[↑ / ↓] 5 赛道',
      canvasHintInsects: '昆虫 = +能量',
      canvasHintPod: '宝箱 [?] = 道具',
      coinGeckoImpactPos: '速度与氮气',
      coinGeckoImpactNeg: '高风险模式 x{mult} 积分',
    },
    garage: {
      title: '壁虎车库 (F2P vs 文化 NFT)',
      subtitle: '每只壁虎的原生特性在对应领地训练可获得双倍 XP。',
      wearablesTitle: '穿戴装备与收藏品',
      wearablesDesc: '在赛道 Alpha Pods 中解锁穿戴品并装备 1 件到',
      boostAndLook: '属性加成 + 外观',
      lookOnly: '仅限外观',
      equip: '装备',
      unequip: '卸下',
      equipped: '已装备',
      unlockInPods: 'Alpha Pods 掉落',
    },
    leaderboard: {
      title: '全球排行榜与链上认证战绩',
      subtitle: '所有注册玩家战绩，支持 signMessage 签名验证与 .skr / .sol 域名解析。',
      player: '玩家',
      gecko: '壁虎',
      land: '领地',
      token: '燃料代币',
      distance: '距离',
      score: '得分',
      verifiedWallet: '已验证钱包',
      playNow: '前往赛道',
      searchPlaceholder: '搜索钱包地址、.skr 或 .sol 域名、壁虎...',
      totalPlayers: '已注册玩家',
      noResults: '未找到匹配的玩家。',
    },
    pvpView: {
      title: 'PVP 竞技场 — 多人对战与观战',
      subtitle: '最多支持 5 人同场竞速或 1v1 Solana 代币对决。',
      openLobby: '打开 PVP 大厅',
      spectatorNote: '观战模式与最多 5 人房间同步已就绪。',
    },
    pvpExtra: {
      verifyBalance: '验证余额',
      checkingBalance: '正在验证余额...',
      startNowWith: '立即以当前人数开赛',
      noWaitNote: '满 2 人即可随时开始（无需等待满 5 人）',
      fillAiBots: '用 AI 壁虎填补空位',
    },
    appBar: {
      fedoraEquipped: '🎩 已装备 La Familia 礼帽（加成 + 外观）',
      fedoraPrompt: '装备 La Familia 礼帽获取属性加成与造型',
      equipFedora: '🎩 装备 LA FAMILIA 礼帽',
    },
    audio: {
      button: '音效 / 音乐',
      title: '16位音效与音乐播放器',
      muteAll: '全部静音',
      sfxLabel: '16位音效音量',
      chiptuneLabel: '内置 Chiptune 背景音乐',
      mediaTitle: '连接 YOUTUBE / SPOTIFY',
      mediaPlaceholder: '粘贴 YouTube 或 Spotify 链接（歌曲、歌单、专辑）...',
      loadMedia: '加载',
      quickPresets: '快速游戏 / Synthwave 歌单：',
      minimize: '最小化',
      closePlayer: '关闭',
      invalidUrl: '链接无效。请使用 youtube.com/watch?v=...、youtu.be/... 或 open.spotify.com/...',
    },
    tokenFuel: {
      title: '代币燃料',
      refresh: '刷新',
      refreshTitle: '刷新实时价格',
      searchPlaceholder: '输入代币符号（如 BONK）或 Solana Mint 地址...',
      searchBtn: '搜索',
      liveSource: '实时数据 · CoinGecko API',
      updatedAgo: '{s}秒前更新',
      loading: '正在加载 CoinGecko 实时数据...',
      greenEffect: '代币上涨：+极速加成与更快 氮气充能',
      redEffect: 'Degen 波动模式：高风险积分 x{mult} 倍率',
      fallbackErr: '无法连接 CoinGecko，稍后将重试。',
      notFoundErr: '未找到代币 "{q}"。',
    },
    candy: {
      dailyClaimed: '今日已领取 (+{pct}% 速度)',
      claimDaily: '🍬 领取每日糖果 (+{pct}% 速度)',
      dayPrefix: '第',
      speedSuffix: '天速度',
      sugarRushActive: '糖果冲刺生效中',
      trailLabel: '尾迹',
      sugarRushInactive: '糖果冲刺未激活 — 领取糖果或输入兑换码',
      codePlaceholder: '输入兑换码 (如 GECKO2026)',
      redeemBtn: '兑换',
    },
    tracks: {
      title: '6 大统一领地 (赛道 + 训练场)',
      subtitle: '每个领地均为赛道与训练场二合一 NFT。开跑前选择模式：',
      modeRace: '竞速赛 (1:00)',
      modeTraining: '训练场 (自由)',
      landNftTag: '领地 NFT (赛道 + 训练)',
      nftLand: 'NFT 领地',
      f2pBase: 'F2P 基础',
      nativeGecko: '原生壁虎:',
      traitsXp: '双倍 XP 特性:',
      xp2Active: '双倍 XP 已激活',
      boostLabel: '属性加成:',
      rain: '雨天',
      moreTurbos: '+涡轮',
    },
    training: {
      title: '训练场属性成长',
      localSession: '本地缓存会话',
      landLabel: '领地:',
      xp2Accel: '双倍 XP + 加速成长',
      traitsLabel: '双倍特性:',
      descPrefix: '在自由赛道训练以提升',
      descAnd: '与',
      sugarRushBonus: '（糖果冲刺激活：额外 +50% XP）',
      activeBtn: '训练场模式已在赛道激活',
      activateBtn: '在赛道激活训练场模式',
    },
    garageExtra: {
      unlockDemoBtn: '在 NFT Holder 演示中解锁',
      equippedPrefix: '已装备:',
    },
    bulletTime: {
      activeTitle: '子弹时间 — 选择攻击目标',
      racersOnTrack: '赛道车手',
      ahead: '前方',
      behind: '后方',
      saveForLater: '[ESC] 暂存道具',
    },
    network: {
      devnet: 'DEVNET 测试网',
      mainnet: 'MAINNET 主网',
      faucet: '+1 DEVNET SOL (水龙头)',
      faucetSending: '领取中...',
      faucetOk: '已领取 +1 DEVNET SOL！',
      faucetErr: 'Devnet 水龙头限流中，请稍后再试。',
      nonCustodialNote:
        '非托管 PvP：对决采用 signMessage 签名协议 + 链上直接结算 (SystemProgram.transfer / SPL)，无中间托管合约。',
    },
    chat: {
      title: '直播弹幕聊天室',
      live: '直播中',
      placeholder: '发送消息或表情反应...',
      send: '发送',
      collapse: '收起聊天',
      expand: '展开聊天',
      empty: '暂无消息，发个表情互动吧！',
      hostBadge: '房主',
      racerBadge: '车手',
      spectatorBadge: '观众',
      systemBadge: '战况',
    },
    community: {
      telegramCommunity: 'TELEGRAM 社区',
      findRivalsTg: '💬 在 Telegram 寻找对手',
      telegramTooltip: 'Gecko Dash 官方 Telegram 社区',
    },
    spectator: {
      liveBanner: '实时观战模式',
      controlsHidden: '正在观看房间实时排名 — 操控已禁用',
      standings: '实时排名',
      playersCount: '车手',
      spectatorsCount: '观众',
    },
    graphics: {
      label: '画质',
      fullscreen: '全屏',
      exitFullscreen: '退出全屏',
    },
    controlsGuide: {
      swipeTitle: '↕️ 上下滑动',
      swipeDesc: '切换赛道',
      holdTitle: '👆 长按氮气',
      holdDesc: '氮气加速',
      tapTitle: '🎯 点击道具',
      tapDesc: '使用道具',
      desktopLine: '↑ / ↓ 变道 · SHIFT 氮气 · E 道具',
    },
    itemToast: {
      obtained: '获得道具！',
      damagePrefix: '⚔️ 伤害:',
      throwBtn: '🎯 发射',
      useBtn: '⚡ 使用',
    },
    roulette: {
      aimBtn: '🎯 瞄准',
      dropBtn: '🍌 投放',
      activateBtn: '🛡️ 激活',
    },
    finishBridge: {
      insectsEarned: '只昆虫已捕获',
      goToGarage: '前往车库 →',
      garageReadyHint: '在车库装备奖励',
      viewRanking: '查看排行',
    },
    pvpStrip: {
      step1: '1. 托管存款',
      step2: '2. 实时 1v1 比赛',
      step3: '3. 自动向赢家支付',
      devnetBadge: 'DEVNET · 免费测试',
      mainnetBadge: 'MAINNET · 真实 SOL',
    },
    mobileFlow: {
      rotateTitle: '请横屏旋转手机开始比赛 🔄',
      rotateSubtitle: '横屏模式可获得完整 5 赛道视野。',
      playInPortrait: '竖屏继续游戏',
      countdownGo: '出发!',
      objectBtn: '道具',
    },
    pvpModal: {
      title: 'PVP 竞技场模式 (5人 • SOLANA P2P)',
      syncedDuel: '同步对决',
      tabHost: '创建房间 (房主)',
      tabJoin: '加入房间 (对手)',
      landLabel: '领地 (赛道):',
      durationLabel: '比赛时长:',
      nitroLabel: '氮气加速:',
      nitroAllowed: '允许',
      nitroDisabled: '禁用',
      nftsTraitsLabel: 'NFT 与特性:',
      nftsActive: '启用',
      nftsBalanced: '平衡 (无 NFT)',
      duelModeLabel: '对决模式:',
      friendlyMode: '友谊赛 (免费)',
      wagerMode: '代币对赌',
      quickTokensLabel: '快捷:',
      tokenSearchPlaceholder: 'SPL 代币或 Mint 地址...',
      validateBtn: '验证',
      minSolRentNote: '最低 0.002 SOL 以覆盖 Solana 新钱包的免租额度',
      balancePrefix: '余额:',
      verifyBalanceHint: '验证你的链上余额',
      verifyBalanceBtn: '验证余额',
      checkingBalanceBtn: '验证中...',
      wagerPerPlayer: '每位玩家赌注:',
      platformFee: '平台手续费 (5%):',
      winnerNetPrize: '赢家净奖金 (95%):',
      mainnetAtomicNote:
        '⚠️ 主网 P2P 采用直接原子结算（95% 赢家 / 5% 国库），无托管合约：赛后需双方批准转账。',
      roomCodeLabel: '房间代码:',
      copyInviteLinkBtn: '复制邀请链接',
      linkCopiedBtn: '链接已复制',
      slotLabel: '席位',
      waitingSlot: '等待中...',
      fillAiBotsLabel: '用 AI 壁虎填补空位',
      startFromTwoNote: '无需等待满 5 人 — 满 2/5 即可开始',
      waitingForRivalBtn: '等待至少 1 名对手 (1/5)...',
      startNowBtn: '立即开赛 ({count}/{max})',
      openRoomBtn: '开启房间 ({code})',
      simulateDuelBtn: '模拟对决 (AI 对手)',
      selectedLandLabel: '已选领地:',
      summaryNitroAllowed: '允许氮气',
      summaryNoNitro: '无氮气',
      summaryNftsActive: '启用 NFT',
      summaryBalancedMode: '平衡模式',
      joinInputPlaceholder: '粘贴 6 位房间码或 ?pvp= 链接...',
      connectBtn: '连接',
      connectingBtn: '连接中...',
      hostRulesTitle: '房主规则 ({code})',
      summaryLand: '领地:',
      summaryDuration: '时长:',
      summaryNitro: '氮气:',
      summaryMode: '模式:',
      wagerSummaryValue: '赌注 {amount} {symbol} (≈ ${usd} USD)',
      playersInRoom: '房间内车手 ({count}/{max}):',
      roleHost: '房主',
      roleRival: '对手',
      spectatorAssignedNotice:
        '席位已满或比赛已开始 — 已自动进入观战模式。',
      enterSpectatorBtn: '以实时观众身份进入',
      inRoomWaitingBtn: '✅ 已在房间内 ({count}/{max}) — 等待房主开始',
      registeringInRoomBtn: '正在加入房间...',
      signAndAcceptBtn: '签名并接受对决',
      retryConnectionBtn: '重试连接',
      searchingToken: '正在 CoinGecko / Solana 查询流动性与精度...',
      tokenNoSplContract: '已找到代币，但未在 Solana 上验证 SPL 合约。',
      tokenValidated: '代币已验证：{symbol}（{decimals} 位小数 • {price}）',
      splMintDetected: '已检测到 SPL Mint（{decimals} 位小数）。',
      tokenValidationFailed: '无法在 CoinGecko 上验证该代币。',
      connectWalletBalance: '请连接 Solana 钱包以检查链上余额。',
      insufficientBalance:
        '余额不足：当前有 {balance} {symbol}，需要 {required}。',
      balanceVerified: '余额已验证：可用 {balance} {symbol}。',
      solanaRpcError: 'Solana RPC 错误：{detail}',
      connectWalletAirdrop: '请先连接钱包以领取 +0.5 DEVNET SOL。',
      airdropReceived: '已领取 +0.5 DEVNET SOL！',
      airdropBusy: '水龙头 RPC 繁忙 — 已复制钱包地址，请打开 https://faucet.solana.com',
      walletNeedsSignMessage:
        '你的钱包必须支持消息签名 (signMessage) 才能参与对赌。',
      signatureCanceled: '协议签名已取消。',
      connectWalletEscrow: '请连接钱包以向托管合约存款。',
      escrowDepositError: '托管赌注存款失败。',
      racerConnected: '车手已连接！（{count}/{max}）',
      roomOpened:
        '房间 {code} 已开启 (1/5)。分享链接可邀请最多 4 名对手及观众。',
      inviteLinkPrefix: '链接：{link}',
      invalidRoomCode: '请输入有效的 6 位房间码或 ?pvp= 链接。',
      connectingStep1: '1/3 正在连接...',
      connectingToRoom: '正在连接房间 {code}...',
      syncingRoomStep3: '3/3 正在同步房间...',
      rulesReceivedPrompt:
        '已收到规则。点击“签名并接受对决”加入赛场。',
      inRoomWaitingHost:
        '✅ 已在房间内 ({count}/{max}) — 等待房主点击开始',
      raceStartedSpectator:
        '比赛已开始。你已自动进入观战模式。',
      roomFullSpectator:
        '房间已满 (5/5 车手)。你已自动进入观战模式。',
      sendingJoinToHost: '正在向房主发送加入请求... 等待确认...',
    },
  },
};
