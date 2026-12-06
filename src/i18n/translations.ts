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
  };
  header: {
    subtitle: string;
    candyBalance: string;
    sandbox: string;
  };
  landing: {
    badge: string;
    heroSubtitle: string;
    heroDesc: string;
    pressStart: string;
    pvpArena: string;
    f2pTag: string;
    walletsTag: string;
    seekerTag: string;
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
    landsTitle: string;
    landsHint: string;
  };
  race: {
    titleRace: string;
    titleTraining: string;
    insectsLabel: string;
    alphaPodEmpty: string;
    alphaPodLabel: string;
    useItem: string;
    endTraining: string;
    startRace: string;
    startTraining: string;
    runAgain: string;
    finishTitle: string;
    signRecord: string;
    signing: string;
    recordVerified: string;
    pvpWon: string;
    pvpLost: string;
    exitPvp: string;
    settleSol: string;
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
  };
  pvpView: {
    title: string;
    subtitle: string;
    openLobby: string;
    spectatorNote: string;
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
  spectator: {
    liveBanner: string;
    controlsHidden: string;
    standings: string;
    playersCount: string;
    spectatorsCount: string;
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
    },
    header: {
      subtitle: 'Long Tail Arcade Racer • 16-Bit Pixel Economy',
      candyBalance: 'Candy Balance',
      sandbox: 'DEMO SANDBOX:',
    },
    landing: {
      badge: 'SOLANA × COINGECKO LONG TAIL HACKATHON',
      heroSubtitle: '16-BIT SOLANA ARCADE RACER • LIVE TOKEN ECONOMY',
      heroDesc:
        'Race across neon tracks powered by real-time CoinGecko prices, train cultural NFT Geckos across 6 unified Lands, collect CoinGecko Alpha Pods & animated insects, and battle in Solana PvP duels.',
      pressStart: 'PRESS START — PLAY NOW',
      pvpArena: 'PVP ARENA (1V1 / 5P)',
      f2pTag: '100% Playable F2P without Wallet',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: 'Solana Seeker Mobile Ready',
      mechanicsTitle: 'CORE ARCADE MECHANICS',
      mechanicsCount: '4 INTEGRATED SYSTEMS',
      mech1Title: 'LIVE TOKEN FUEL',
      mech1Desc:
        'Real CoinGecko Analyst & Solana Onchain API data. Green +24h% tokens boost speed & nitro; red -24h% tokens trigger Degen Volatility score multipliers.',
      mech2Title: '6 UNIFIED LANDS',
      mech2Desc:
        'Candy Street (F2P) + 5 NFT Lands (Track + Training Land). Training in a Land matching your Gecko traits grants 2x XP and permanent stat boosts.',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        'Spinning emerald-gold pods grant Red Candle Missiles, Rug-Pull Bananas, shields, magnets, and rare wearables like La Familia Fedora.',
      mech4Title: 'ONCHAIN PVP & PASS',
      mech4Desc:
        'P2P duels with Host-locked rules, Solana liquid token wagers verified onchain, and race records cryptographically signed with signMessage.',
      rosterTitle: 'CULTURAL NFT GECKO ROSTER',
      rosterHint: 'Click any Gecko to race',
      runWithGecko: '▶ RACE WITH THIS GECKO',
      landsTitle: 'THE 6 UNIFIED LANDS (TRACK + TRAINING)',
      landsHint: 'Select a Land to start',
    },
    race: {
      titleRace: '2D RACE (01:00)',
      titleTraining: 'TRAINING LAND (FREE)',
      insectsLabel: 'INSECTS',
      alphaPodEmpty: 'Alpha Pod empty',
      alphaPodLabel: 'ALPHA POD',
      useItem: 'ITEM',
      endTraining: 'FINISH TRAINING',
      startRace: 'START RACE (01:00)',
      startTraining: 'START TRAINING LAND',
      runAgain: 'RACE AGAIN',
      finishTitle: 'FINISH',
      signRecord: 'SIGN RECORD ONCHAIN',
      signing: 'SIGNING...',
      recordVerified: 'RECORD VERIFIED',
      pvpWon: 'YOU WON THE PVP DUEL!',
      pvpLost: 'RIVAL VICTORY',
      exitPvp: 'EXIT PVP',
      settleSol: 'SETTLE SOL WAGER',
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
      subtitle: 'Top 60s runs with Solana wallet signMessage verification.',
      player: 'PLAYER',
      gecko: 'GECKO',
      land: 'LAND',
      token: 'FUEL',
      distance: 'DISTANCE',
      score: 'SCORE',
      verifiedWallet: 'VERIFIED WALLET',
      playNow: 'GO TO RACE',
    },
    pvpView: {
      title: 'PVP ARENA — MULTIPLAYER & SPECTATOR',
      subtitle: 'Challenge up to 5 racers or duel 1v1 with Solana token wagers.',
      openLobby: 'OPEN PVP LOBBY',
      spectatorNote: 'Spectator mode & 5-player room sync ready for live matches.',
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
    spectator: {
      liveBanner: 'LIVE SPECTATOR MODE',
      controlsHidden: 'Watching live room standings — racing controls disabled',
      standings: 'LIVE STANDINGS',
      playersCount: 'PLAYERS',
      spectatorsCount: 'SPECTATORS',
    },
  },
  es: {
    nav: {
      home: 'INICIO',
      play: 'JUGAR',
      garage: 'GARAGE',
      pvp: 'PVP (HASTA 5)',
      leaderboard: 'RANKING',
    },
    header: {
      subtitle: 'Long Tail Arcade Racer • Economía Pixel 16-Bit',
      candyBalance: 'Balance Candy',
      sandbox: 'DEMO SANDBOX:',
    },
    landing: {
      badge: 'SOLANA × COINGECKO LONG TAIL HACKATHON',
      heroSubtitle: '16-BIT SOLANA ARCADE RACER • ECONOMÍA EN VIVO',
      heroDesc:
        'Corre en pistas neón impulsado por precios reales de CoinGecko, entrena Geckos NFT en 6 Tierras unificadas, recoge CoinGecko Alpha Pods e insectos animados, y compite en duelos PvP sobre Solana.',
      pressStart: 'PRESS START — JUGAR AHORA',
      pvpArena: 'ARENA PVP (1V1 / 5P)',
      f2pTag: 'F2P 100% Jugable sin Wallet',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: 'Solana Seeker Mobile Ready',
      mechanicsTitle: 'MECÁNICAS CORE DEL ARCADE',
      mechanicsCount: '4 SISTEMAS INTEGRADOS',
      mech1Title: 'LIVE TOKEN FUEL',
      mech1Desc:
        'Datos reales de CoinGecko Analyst & Solana Onchain API. Tokens en +24h% aumentan velocidad y nitro; en -24h% activan multiplicador Degen Volatility.',
      mech2Title: '6 UNIFIED LANDS',
      mech2Desc:
        'Candy Street (F2P) + 5 Tierras NFT (Track + Training Land). Entrenar en la Tierra afín a los traits del Gecko otorga XP x2 y stats permanentes.',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        'Cápsulas esmeralda y doradas que otorgan Red Candle Missiles, Rug-Pull Bananas, escudos, imanes y wearables como La Familia Fedora.',
      mech4Title: 'ONCHAIN PVP & PASS',
      mech4Desc:
        'Duelos P2P con reglas del Host, apuestas en tokens líquidos de Solana verificadas onchain y récords firmados con signMessage.',
      rosterTitle: 'ROSTER CULTURAL DE GECKOS NFT',
      rosterHint: 'Haz clic en cualquiera para correr',
      runWithGecko: '▶ CORRER CON ESTE GECKO',
      landsTitle: 'LAS 6 TIERRAS (CIRCUITO + TRAINING LAND)',
      landsHint: 'Elige una Tierra para iniciar',
    },
    race: {
      titleRace: 'CARRERA 2D (01:00)',
      titleTraining: 'TRAINING LAND (LIBRE)',
      insectsLabel: 'INSECTOS',
      alphaPodEmpty: 'Alpha Pod vacío',
      alphaPodLabel: 'ALPHA POD',
      useItem: 'OBJETO',
      endTraining: 'TERMINAR ENTRENAMIENTO',
      startRace: 'START RACE (01:00)',
      startTraining: 'INICIAR TRAINING LAND',
      runAgain: 'CORRER DE NUEVO',
      finishTitle: 'META',
      signRecord: 'FIRMAR RÉCORD ONCHAIN',
      signing: 'FIRMANDO...',
      recordVerified: 'RÉCORD VERIFICADO',
      pvpWon: '¡GANASTE EL DUELO PVP!',
      pvpLost: 'VICTORIA DEL RIVAL',
      exitPvp: 'SALIR DE PVP',
      settleSol: 'LIQUIDAR APUESTA SOLANA',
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
      subtitle: 'Mejores carreras de 60s verificadas criptográficamente con signMessage.',
      player: 'JUGADOR',
      gecko: 'GECKO',
      land: 'TIERRA',
      token: 'TOKEN',
      distance: 'DISTANCIA',
      score: 'SCORE',
      verifiedWallet: 'VERIFIED WALLET',
      playNow: 'IR A CORRER',
    },
    pvpView: {
      title: 'ARENA PVP — MULTIJUGADOR Y ESPECTADOR',
      subtitle: 'Reta hasta a 5 corredores o juega duelos 1v1 con tokens de Solana.',
      openLobby: 'ABRIR LOBBY PVP',
      spectatorNote: 'Modo espectador y sincronización de salas hasta 5 jugadores listo.',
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
    spectator: {
      liveBanner: 'MODO ESPECTADOR EN VIVO',
      controlsHidden: 'Viendo posiciones de la sala en vivo — controles desactivados',
      standings: 'POSICIONES EN VIVO',
      playersCount: 'JUGADORES',
      spectatorsCount: 'ESPECTADORES',
    },
  },
  zh: {
    nav: {
      home: '首页',
      play: '开始游戏',
      garage: '车库',
      pvp: 'PVP (最多5人)',
      leaderboard: '排行榜',
    },
    header: {
      subtitle: '长尾街机赛车 • 16位像素经济',
      candyBalance: '糖果余额',
      sandbox: '演示沙盒:',
    },
    landing: {
      badge: 'SOLANA × COINGECKO 长尾黑客松',
      heroSubtitle: '16位 SOLANA 街机赛车 • 实时代币经济',
      heroDesc:
        '由 CoinGecko 实时价格驱动的霓虹赛道竞速，在6大统一领地训练文化 NFT 壁虎，收集 CoinGecko Alpha Pods 与动态昆虫，并在 Solana 上展开 PvP 对决。',
      pressStart: 'PRESS START — 立即游玩',
      pvpArena: 'PVP 竞技场 (1V1 / 5P)',
      f2pTag: '无需钱包 100% 免费畅玩',
      walletsTag: 'Phantom • Solflare • Backpack',
      seekerTag: '支持 Solana Seeker 手机',
      mechanicsTitle: '核心街机机制',
      mechanicsCount: '4 大集成系统',
      mech1Title: '实时代币燃料',
      mech1Desc:
        '接入 CoinGecko Analyst 与 Solana 链上 API。+24h% 绿色代币提升极速与氮气；-24h% 红色代币激活 Degen 波动高分倍率。',
      mech2Title: '6 大统一领地',
      mech2Desc:
        '糖果街 (F2P) + 5 个 NFT 领地（赛道 + 训练场）。在匹配壁虎特性的领地训练可获得双倍 XP 与永久属性提升。',
      mech3Title: 'COINGECKO ALPHA PODS',
      mech3Desc:
        '赛道上的翠绿金色能量舱可开出红蜡烛导弹、Rug 香蕉皮、护盾、磁铁以及 La Familia 礼帽等稀有穿戴品。',
      mech4Title: '链上 PVP 与通行证',
      mech4Desc:
        '房主锁定规则的 P2P 对决、Solana 流动代币链上验资下注，以及使用 signMessage 加密签名的战绩认证。',
      rosterTitle: '文化 NFT 壁虎阵容',
      rosterHint: '点击任意壁虎立即出战',
      runWithGecko: '▶ 使用该壁虎出战',
      landsTitle: '6 大领地 (赛道 + 训练场)',
      landsHint: '选择领地开始竞速',
    },
    race: {
      titleRace: '2D 竞速 (01:00)',
      titleTraining: '训练场 (自由模式)',
      insectsLabel: '昆虫',
      alphaPodEmpty: 'Alpha Pod 空',
      alphaPodLabel: 'ALPHA POD',
      useItem: '道具',
      endTraining: '结束训练',
      startRace: '开始竞速 (01:00)',
      startTraining: '进入训练场',
      runAgain: '再来一局',
      finishTitle: '到达终点',
      signRecord: '链上签名战绩',
      signing: '签名中...',
      recordVerified: '战绩已验证',
      pvpWon: '你赢得了 PVP 对决！',
      pvpLost: '对手获胜',
      exitPvp: '退出 PVP',
      settleSol: '结算 SOL 赌注',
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
      subtitle: '60秒竞速最高分与 Solana signMessage 签名验证。',
      player: '玩家',
      gecko: '壁虎',
      land: '领地',
      token: '燃料代币',
      distance: '距离',
      score: '得分',
      verifiedWallet: '已验证钱包',
      playNow: '前往赛道',
    },
    pvpView: {
      title: 'PVP 竞技场 — 多人对战与观战',
      subtitle: '最多支持 5 人同场竞速或 1v1 Solana 代币对决。',
      openLobby: '打开 PVP 大厅',
      spectatorNote: '观战模式与最多 5 人房间同步已就绪。',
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
    spectator: {
      liveBanner: '实时观战模式',
      controlsHidden: '正在观看房间实时排名 — 操控已禁用',
      standings: '实时排名',
      playersCount: '车手',
      spectatorsCount: '观众',
    },
  },
};
