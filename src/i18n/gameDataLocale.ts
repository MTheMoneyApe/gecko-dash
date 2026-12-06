import type {
  CollectibleId,
  CollectibleItem,
  Gecko,
  GeckoId,
  MysteryItem,
  MysteryItemId,
  Track,
  TrackId,
} from '../types/game';
import type { Locale } from './translations';

interface TrackLoc {
  name: string;
  subtitle: string;
  description: string;
}

interface GeckoLoc {
  origin: string;
  ability: string;
}

interface ItemLoc {
  name: string;
  description: string;
}

const TRACK_LOCALE: Record<Locale, Record<TrackId, TrackLoc>> = {
  en: {
    candy_street: {
      name: 'Candy Street',
      subtitle: 'F2P Base Land • Solana Highway',
      description: 'Base CoinGecko green / Solana purple circuit with no terrain penalties.',
    },
    malecon_caribeno: {
      name: 'Malecón Caribeño',
      subtitle: 'Caribbean NFT Land • Sunset Palms',
      description: 'Coastal boardwalk with turbo pads. Flow Caribeño gains +10% extra speed.',
    },
    selva_bioluminiscente: {
      name: 'Bioluminescent Jungle',
      subtitle: 'Amazonian NFT Land • Glowing Vines',
      description: 'Bioluminescent canopy with puddles. Selva Striker gains +7% agility.',
    },
    azoteas_nocturnas: {
      name: 'Nighttime Rooftops',
      subtitle: 'Mediterranean NFT Land • Skyline Run',
      description: 'Elevated urban track with high-frequency tech pads & extra Alpha Pods.',
    },
    ruinas_andinas: {
      name: 'Andean Ruins',
      subtitle: 'Andean NFT Land • High Altitude',
      description: 'Rocky terrain (-12% speed for light Geckos). Cóndor Andino is immune.',
    },
    bangkok_night: {
      name: 'Bangkok Night',
      subtitle: 'Cyber-Asia NFT Land • Neon Rain',
      description: 'Neon rain and intense drift. Extra turbo pads for aggressive runs.',
    },
  },
  es: {
    candy_street: {
      name: 'Candy Street',
      subtitle: 'Tierra F2P Base • Autopista Solana',
      description: 'Circuito base verde CoinGecko / púrpura Solana sin penalizaciones de terreno.',
    },
    malecon_caribeno: {
      name: 'Malecón Caribeño',
      subtitle: 'Tierra NFT Caribeña • Palmeras Sunset',
      description: 'Malecón costero con turbo pads. Flow Caribeño gana +10% de velocidad extra.',
    },
    selva_bioluminiscente: {
      name: 'Selva Bioluminiscente',
      subtitle: 'Tierra NFT Amazónica • Lianas Brillantes',
      description: 'Selva bioluminiscente con charcos. Selva Striker gana +7% de agilidad.',
    },
    azoteas_nocturnas: {
      name: 'Azoteas Nocturnas',
      subtitle: 'Tierra NFT Mediterránea • Skyline Run',
      description: 'Pista urbana elevada con alta frecuencia de tech pads y Alpha Pods.',
    },
    ruinas_andinas: {
      name: 'Ruinas Andinas',
      subtitle: 'Tierra NFT Andina • Gran Altitud',
      description: 'Terreno rocoso (-12% velocidad a Geckos ligeros). Cóndor Andino es inmune.',
    },
    bangkok_night: {
      name: 'Bangkok Night',
      subtitle: 'Tierra NFT Cyber-Asia • Lluvia Neón',
      description: 'Lluvia neón y derrape intenso. Más turbo pads para carreras agresivas.',
    },
  },
  zh: {
    candy_street: {
      name: 'Candy Street 糖果街',
      subtitle: '免费基础领地 • Solana 高速路',
      description: 'CoinGecko 绿与 Solana 紫基础赛道，无任何地形惩罚。',
    },
    malecon_caribeno: {
      name: '加勒比海滨大道',
      subtitle: '加勒比 NFT 领地 • 日落棕榈',
      description: '配有加速板的海滨赛道。加勒比风情壁虎可获得 +10% 额外极速。',
    },
    selva_bioluminiscente: {
      name: '生物荧光丛林',
      subtitle: '亚马逊 NFT 领地 • 发光藤蔓',
      description: '带有水洼的荧光丛林赛道。丛林突击者可获得 +7% 敏捷加成。',
    },
    azoteas_nocturnas: {
      name: '夜间天台',
      subtitle: '地中海 NFT 领地 • 天际线疾驰',
      description: '高频率科技加速板与更多 Alpha Pods 的高空城市赛道。',
    },
    ruinas_andinas: {
      name: '安第斯遗迹',
      subtitle: '安第斯 NFT 领地 • 高原地形',
      description: '多岩地形（轻量壁虎速度 -12%）。安第斯神鹰对此完全免疫。',
    },
    bangkok_night: {
      name: '曼谷霓虹夜',
      subtitle: '赛博亚洲 NFT 领地 • 霓虹暴雨',
      description: '霓虹雨夜与极限漂移。拥有更多涡轮加速板。',
    },
  },
};

const GECKO_LOCALE: Record<Locale, Record<GeckoId, GeckoLoc>> = {
  en: {
    rookie_house: {
      origin: 'Global Urban (F2P)',
      ability: 'Balanced & reliable. Gains 2x XP when training in Candy Street.',
    },
    flow_caribeno: {
      origin: 'Caribbean / Colombia / Venezuela',
      ability: '+10% extra speed in Malecón Caribeño and tropical acceleration.',
    },
    selva_striker: {
      origin: 'Amazon Basin',
      ability: 'Superior grip in Bioluminescent Jungle and agile neon vine dodging.',
    },
    condor_andino: {
      origin: 'Andes Peru / Chile',
      ability: 'Immune to rocks in Andean Ruins and fast Nitro recharge at high altitude.',
    },
    bangkok_tokay: {
      origin: 'Southeast Asia',
      ability: 'Controlled drift under rain in Bangkok Night and +15% Nitro duration.',
    },
    tarentola_rooftop: {
      origin: 'Mediterranean',
      ability: 'Higher item/turbo luck in Nighttime Rooftops and steady top speed.',
    },
  },
  es: {
    rookie_house: {
      origin: 'Global Urbano (F2P)',
      ability: 'Equilibrado y confiable. Recibe XP x2 al entrenar en Candy Street.',
    },
    flow_caribeno: {
      origin: 'Caribe / Colombia / Venezuela',
      ability: '+10% velocidad extra en Malecón Caribeño y aceleración tropical.',
    },
    selva_striker: {
      origin: 'Cuenca Amazónica',
      ability: 'Agarre superior en Selva Bioluminiscente y esquive ágil entre lianas neón.',
    },
    condor_andino: {
      origin: 'Andes Perú / Chile',
      ability: 'Inmune a rocas en Ruinas Andinas y carga rápida de Nitro en altura.',
    },
    bangkok_tokay: {
      origin: 'Sudeste Asiático',
      ability: 'Derrape controlado bajo lluvia en Bangkok Night y +15% duración de Nitro.',
    },
    tarentola_rooftop: {
      origin: 'Mediterráneo',
      ability: 'Mayor suerte de ítems/turbos en Azoteas Nocturnas y velocidad estable.',
    },
  },
  zh: {
    rookie_house: {
      origin: '全球都市 (F2P)',
      ability: '均衡可靠。在 Candy Street 糖果街训练可获双倍 XP。',
    },
    flow_caribeno: {
      origin: '加勒比 / 哥伦比亚 / 委内瑞拉',
      ability: '在加勒比海滨大道获得 +10% 额外速度与热带爆发加速。',
    },
    selva_striker: {
      origin: '亚马逊流域',
      ability: '在生物荧光丛林拥有卓越抓地力与灵活闪避。',
    },
    condor_andino: {
      origin: '秘鲁 / 智利安第斯山脉',
      ability: '在安第斯遗迹免疫岩石障碍，高原氮气充能更快。',
    },
    bangkok_tokay: {
      origin: '东南亚',
      ability: '在曼谷霓虹夜雨天稳定漂移，氮气持续时间 +15%。',
    },
    tarentola_rooftop: {
      origin: '地中海',
      ability: '在夜间天台拥有更高的道具/涡轮幸运值与稳定极速。',
    },
  },
};

const COLLECTIBLE_LOCALE: Record<Locale, Record<CollectibleId, ItemLoc>> = {
  en: {
    la_familia_fedora: {
      name: 'La Familia Fedora',
      description: '+5% Handling & +5% Score (@LaFamilia_so).',
    },
    golden_pit_vipers: {
      name: 'Golden Pit Vipers',
      description: 'Permanent +4% Top Speed on track.',
    },
    solana_jetpack: {
      name: 'Solana Jet-Pack',
      description: 'Permanent +6% Nitro Regen.',
    },
    coingecko_crown: {
      name: 'CoinGecko Crown',
      description: '+5% Score Multiplier at race finish.',
    },
    neon_cyber_scarf: {
      name: 'Neon Cyber-Scarf',
      description: '+5% Handling on lane switches.',
    },
    diamond_hands_gloves: {
      name: 'Diamond Hands Gloves',
      description: '+5% Item Luck in Alpha Pods.',
    },
  },
  es: {
    la_familia_fedora: {
      name: 'La Familia Fedora',
      description: '+5% Handling y +5% Score (@LaFamilia_so).',
    },
    golden_pit_vipers: {
      name: 'Golden Pit Vipers',
      description: '+4% Top Speed permanente en pista.',
    },
    solana_jetpack: {
      name: 'Solana Jet-Pack',
      description: '+6% Nitro Regen permanente.',
    },
    coingecko_crown: {
      name: 'CoinGecko Crown',
      description: '+5% Score Multiplier al finalizar carrera.',
    },
    neon_cyber_scarf: {
      name: 'Neon Cyber-Scarf',
      description: '+5% Handling en cambios de carril.',
    },
    diamond_hands_gloves: {
      name: 'Diamond Hands Gloves',
      description: '+5% Item Luck en Alpha Pods.',
    },
  },
  zh: {
    la_familia_fedora: {
      name: 'La Familia 礼帽',
      description: '+5% 操控与 +5% 积分 (@LaFamilia_so)。',
    },
    golden_pit_vipers: {
      name: '黄金毒蛇墨镜',
      description: '赛道永久 +4% 极速。',
    },
    solana_jetpack: {
      name: 'Solana 喷气背包',
      description: '永久 +6% 氮气恢复。',
    },
    coingecko_crown: {
      name: 'CoinGecko 皇冠',
      description: '完赛时 +5% 积分倍率。',
    },
    neon_cyber_scarf: {
      name: '霓虹赛博围巾',
      description: '变道操控 +5%。',
    },
    diamond_hands_gloves: {
      name: '钻石手手套',
      description: 'Alpha Pods 道具幸运 +5%。',
    },
  },
};

const MYSTERY_LOCALE: Record<Locale, Partial<Record<MysteryItemId, ItemLoc>>> = {
  en: {
    red_candle_missile: {
      name: 'Red Candle Missile',
      description: 'Homing projectile that hits the chosen rival and spins them out.',
    },
    rug_pull_banana: {
      name: 'Rug-Pull Banana',
      description: 'Trap behind your Gecko that slows rivals passing through that lane.',
    },
    gas_fee_shockwave: {
      name: 'Gas Fee Shockwave',
      description: 'Neon pulse that slows nearby rivals and clears hazards ahead.',
    },
    solana_warp_turbo: {
      name: 'Solana Warp Turbo',
      description: 'High-speed burst with temporary obstacle invulnerability.',
    },
    coingecko_shield: {
      name: 'CoinGecko Shield',
      description: 'Green shield that absorbs 1 hit and grants +250 bonus points.',
    },
    liquidity_magnet: {
      name: 'Liquidity Magnet',
      description: 'Pulls insects from all 5 lanes for 6 seconds.',
    },
  },
  es: {
    red_candle_missile: {
      name: 'Red Candle Missile',
      description: 'Proyectil teledirigido que impacta al rival elegido y lo hace girar.',
    },
    rug_pull_banana: {
      name: 'Rug-Pull Banana',
      description: 'Trampa detrás de tu Gecko que frena a los rivales en ese carril.',
    },
    gas_fee_shockwave: {
      name: 'Gas Fee Shockwave',
      description: 'Pulso neón que ralentiza rivales cercanos y destruye obstáculos.',
    },
    solana_warp_turbo: {
      name: 'Solana Warp Turbo',
      description: 'Impulso de alta velocidad con invulnerabilidad temporal.',
    },
    coingecko_shield: {
      name: 'CoinGecko Shield',
      description: 'Escudo verde que absorbe 1 choque y otorga +250 puntos extra.',
    },
    liquidity_magnet: {
      name: 'Liquidity Magnet',
      description: 'Atrae insectos de los 5 carriles durante 6 segundos.',
    },
  },
  zh: {
    red_candle_missile: {
      name: '红蜡烛导弹',
      description: '制导导弹，命中目标对手并使其打滑旋转。',
    },
    rug_pull_banana: {
      name: 'Rug 香蕉皮',
      description: '在身后布下陷阱，减速经过该赛道的对手。',
    },
    gas_fee_shockwave: {
      name: 'Gas 费冲击波',
      description: '霓虹脉冲，减速附近对手并清除前方障碍。',
    },
    solana_warp_turbo: {
      name: 'Solana 曲速涡轮',
      description: '高速冲刺并短暂无敌，无视障碍物。',
    },
    coingecko_shield: {
      name: 'CoinGecko 护盾',
      description: '吸收 1 次碰撞并额外奖励 +250 分。',
    },
    liquidity_magnet: {
      name: '流动性磁铁',
      description: '6 秒内自动吸附全 5 条赛道的昆虫。',
    },
  },
};

export function getLocalizedTrack(track: Track, locale: Locale): TrackLoc {
  return TRACK_LOCALE[locale]?.[track.id] ?? {
    name: track.name,
    subtitle: track.subtitle,
    description: track.description,
  };
}

export function getLocalizedGecko(gecko: Gecko, locale: Locale): GeckoLoc {
  return GECKO_LOCALE[locale]?.[gecko.id] ?? {
    origin: gecko.origin,
    ability: gecko.ability,
  };
}

export function getLocalizedCollectible(
  item: CollectibleItem,
  locale: Locale
): ItemLoc {
  return COLLECTIBLE_LOCALE[locale]?.[item.id] ?? {
    name: item.name,
    description: item.description,
  };
}

export function getLocalizedMysteryItem(
  item: MysteryItem,
  locale: Locale
): ItemLoc {
  const m = MYSTERY_LOCALE[locale]?.[item.id];
  if (m) return m;
  const col = COLLECTIBLE_LOCALE[locale]?.[item.id as CollectibleId];
  if (col) return col;
  return { name: item.name, description: item.description };
}
