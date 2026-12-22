"""
NEON GRID：超頻大亨 - 遊戲數值與卡牌資料庫 (v7.0)
--------------------------------------------------
v7.0 調整：
1. 分區商店：應對區 3 格（首刷免費、之後指數收費）＋增益區 3 格（不可刷新），各自計算連買漲價。
2. 商店價格隨回合通膨：應對區緩漲（約 +3%/回合）、增益區快漲（約 +8%/回合）。
3. 增益卡：鐵/銅級改為固定數值加成、銀/金級為倍率加成，並壓低金卡與科技/專精疊加的極限倍率。

v6.0 系統重構：
1. 三屬性特攻系統：事件卡與應對卡皆嚴格區分為「💰 金錢系 / 🥗 食物系 / ⚡ 電力系」，
   只有同屬性應對卡才可防禦對應事件，並調弱鐵/銅事件、強化銀/金災變。
2. 超頻與增益卡完全綁定：移除獨立免費超頻與熔斷機制，改為 12 張對應三種建築的「超頻增益卡」
   （隨鐵/銅/銀/金提升倍率並降低消耗，移除純加資源卡）。
3. 4 格商店＋無限指數刷新：商店固定配置「2 張應對卡 + 2 張超頻增益卡」，銀/金卡大幅調漲，
   取消刷新次數上限（改為 $2 -> $4 -> $8 -> $16...），並移除放棄購卡補貼。
"""

# 卡牌等級定義（數值越大代表階級越高）
TIER_ORDER = {
    "iron": 1,
    "bronze": 2,
    "silver": 3,
    "gold": 4,
}

TIER_LABELS = {
    "iron": "鐵級",
    "bronze": "銅級",
    "silver": "銀級",
    "gold": "金級",
}

# 三大屬性定義（與三種建築對應）
ATTR_LABELS = {
    "money": "💰 金錢系",
    "food": "🥗 食物系",
    "power": "⚡ 電力系",
}

ATTR_TO_BUILDING = {
    "money": "factory",
    "food": "farm",
    "power": "generator",
}

# 基本遊戲規則常數
MAX_ROUNDS = 15
STARTING_RESOURCES = {
    "money": 14,
    "food": 6,
    "power": 5,
}

# 各回合基礎生活耗糧（15 回合分 5 階段遞增）
LIVING_FOOD_BY_ROUND = {
    1: 2, 2: 2, 3: 2,
    4: 3, 5: 3, 6: 3,
    7: 4, 8: 4, 9: 4,
    10: 5, 11: 5, 12: 5,
    13: 6, 14: 6, 15: 6,
}

# 遊戲難度設定（政府補貼 / 市場競爭 / 資本寒冬）
DIFFICULTY_CONFIG = {
    "easy": {
        "id": "easy",
        "title": "政府補貼",
        "subtitle": "新手模式",
        "human_start": {"money": 18, "food": 8, "power": 6},
        "ai_start": {"money": 14, "food": 6, "power": 5},
        "inflation_mult": 0.7,
        "free_refreshes": 2,
        "refresh_base_cost": 2,
        "living_food_delta": 0,
        "living_food_cap": 4,
        "ai_round_bonus_money": 0,
        "ai_level": "easy",
        "bullets": [
            "初始資源較寬裕（$18 金 / 8 糧 / 6 電）",
            "商店回合通膨幅度較低（×0.7）",
            "應對區每回合免費刷新 2 次",
            "基礎生活耗糧上限鎖定為 4 單位",
            "AI 財團採保守策略（減緩擴建與科技）",
            "AI 不會發動高階倍率超頻爆發",
        ],
    },
    "normal": {
        "id": "normal",
        "title": "市場競爭",
        "subtitle": "一般模式",
        "human_start": {"money": 14, "food": 6, "power": 5},
        "ai_start": {"money": 14, "food": 6, "power": 5},
        "inflation_mult": 1.0,
        "free_refreshes": 1,
        "refresh_base_cost": 2,
        "living_food_delta": 0,
        "living_food_cap": 6,
        "ai_round_bonus_money": 0,
        "ai_level": "normal",
        "bullets": [
            "初始資源為標準水準（$14 金 / 6 糧 / 5 電）",
            "商店回合通膨幅度為標準水準（×1.0）",
            "應對區每回合免費刷新 1 次",
            "基礎生活耗糧依標準遞增（2 → 6）",
            "AI 財團採完整精算策略",
            "所有財團立足點完全公平",
        ],
    },
    "hard": {
        "id": "hard",
        "title": "資本寒冬",
        "subtitle": "困難模式",
        "human_start": {"money": 12, "food": 5, "power": 4},
        "ai_start": {"money": 18, "food": 7, "power": 6},
        "inflation_mult": 1.3,
        "free_refreshes": 1,
        "refresh_base_cost": 3,
        "living_food_delta": 1,
        "living_food_cap": 7,
        "ai_round_bonus_money": 2,
        "ai_level": "hard",
        "bullets": [
            "初始資源吃緊（$12 金 / 5 糧 / 4 電）",
            "商店回合通膨幅度加劇（×1.3）",
            "應對區付費刷新起跳價提高至 $3",
            "基礎生活耗糧全階段 +1（最高 7 單位）",
            "AI 財團開局享有資本優勢（$18 / 7 / 6）",
            "AI 每回合額外獲得 +$2 資本利息且擴張更激進",
        ],
    },
}

# 卡牌交易所（商店）設定 v7.0：分區商店
#   🛡️ 應對區 3 格：可刷新（每回合第 1 次免費，之後 $2 -> $4 -> $8...），回合通膨較緩
#   ⚡ 增益區 3 格：不可刷新，回合通膨較快（回收後期營運起來後的大量金錢）
#   兩區各自計算「連買漲價」，互不影響
SHOP_ZONE_SIZE = {"counter": 3, "buff": 3}
SHOP_BASE_PRICE = {
    "counter": {"iron": 2, "bronze": 4, "silver": 7, "gold": 13},
    "buff": {"iron": 3, "bronze": 5, "silver": 9, "gold": 15},
}
# 分階段回合通膨（前期平緩、中期爬坡、後期加速）
#   R1 為 ×1.00；R2~R5 每回合 +early；R6~R10 每回合 +mid；R11~R15 每回合 +late
#   應對區：R5 ×1.08 → R10 ×1.38 → R15 ×1.98
#   增益區：R5 ×1.20 → R10 ×1.95 → R15 ×3.45
SHOP_INFLATION_RATES = {
    "counter": {"early": 0.02, "mid": 0.06, "late": 0.12},
    "buff": {"early": 0.05, "mid": 0.15, "late": 0.30},
}
SHOP_SURGE_STEP = {"counter": 2, "buff": 3}   # 同區連買基礎漲幅（隨該區通膨倍率放大：R1 +$2/+$3 → R15 +$4/+$10）
# 各階級基礎售價的通膨倍率上限（壓住鐵/銅固定卡避免漲成必虧，銀/金百分比卡可大幅上漲）
SHOP_TIER_MAX_MULT = {
    "iron": 1.35,    # 鐵應對上限 $3、鐵增益上限 $4（產出 +$6 不會虧）
    "bronze": 1.60,  # 銅應對上限 $6、銅增益上限 $8（產出 +$11 不會虧）
    "silver": 2.80,  # 銀應對 R15 $14、銀增益上限 $25
    "gold": 4.00,    # 金卡完整吃滿通膨（R15 金應對 $26、金增益 $52）
}
SHOP_FREE_REFRESHES = 1        # 應對區每回合免費刷新次數
SHOP_REFRESH_BASE_COST = 2     # 付費刷新：$2 -> $4 -> $8 -> $16...

# 建築物設定
BUILDING_CONFIG = {
    "factory": {
        "name": "合成工廠",
        "icon": "🏭",
        "max_count": 4,
        "max_level": 4,
        "build_cost": {"money": 6, "power": 2, "food": 1},
        "upgrade_cost": {
            2: {"money": 8, "power": 3, "food": 1},
            3: {"money": 12, "power": 4, "food": 2},
            4: {"money": 16, "power": 5, "food": 3},
        },
        "output": {
            1: {"money": 4},
            2: {"money": 7},
            3: {"money": 10},
            4: {"money": 14},
        },
        "upkeep": {
            1: {"food": 1, "power": 1},
            2: {"food": 2, "power": 2},
            3: {"food": 3, "power": 3},
            4: {"food": 4, "power": 4},
        },
        "summary": "生產金錢，建造需耗電與糧、運作需消耗食物與電力",
    },
    "farm": {
        "name": "水耕農田",
        "icon": "🌱",
        "max_count": 4,
        "max_level": 4,
        "build_cost": {"money": 3, "power": 1},
        "upgrade_cost": {
            2: {"money": 5, "power": 2},
            3: {"money": 9, "power": 3},
            4: {"money": 13, "power": 4},
        },
        "output": {
            1: {"food": 3},
            2: {"food": 6},
            3: {"food": 9},
            4: {"food": 12},
        },
        "upkeep": {
            1: {"money": 1},
            2: {"money": 2},
            3: {"money": 4},
            4: {"money": 6},
        },
        "summary": "生產合成糧食，建造需耗電、運作僅需少量金錢",
    },
    "generator": {
        "name": "核融合發電機",
        "icon": "⚡",
        "max_count": 4,
        "max_level": 4,
        "build_cost": {"money": 3, "food": 1},
        "upgrade_cost": {
            2: {"money": 5, "food": 2},
            3: {"money": 9, "food": 3},
            4: {"money": 13, "food": 4},
        },
        "output": {
            1: {"power": 3},
            2: {"power": 6},
            3: {"power": 9},
            4: {"power": 12},
        },
        "upkeep": {
            1: {"money": 1},
            2: {"money": 2},
            3: {"money": 4},
            4: {"money": 6},
        },
        "summary": "生產電力，建造需人力糧食、運作僅需少量金錢",
    },
}

# 主科技等級設定 (Lv.1 ~ Lv.4)
TECH_CONFIG = {
    1: {
        "name": "鐵級 · 基礎工業",
        "cost": {},
        "shop_tiers": ["iron"],
        "shop_buff_tiers": ["iron"],
        "max_spec_level": 1,
        "build_discount": 0,
        "overclock_bonus_mult": 0.0,
        "overclock_upkeep_reduction": 0,
        "gold_shop_weight": 0,
        "gold_buff_weight": 0,
        "description": "商店僅開放鐵級卡；各建築專精上限：銅級。",
    },
    2: {
        "name": "銅級 · 智慧電網",
        "cost": {"money": 7, "power": 3},
        "shop_tiers": ["iron", "bronze"],
        "shop_buff_tiers": ["iron", "bronze"],
        "max_spec_level": 2,
        "build_discount": 1,
        "overclock_bonus_mult": 0.10,
        "overclock_upkeep_reduction": 0,
        "gold_shop_weight": 0,
        "gold_buff_weight": 0,
        "description": "商店解鎖銅級卡；專精上限：銀級；新建建築 -1 金錢；銀/金倍率型超頻 +0.10。",
    },
    3: {
        "name": "銀級 · 量子調度",
        "cost": {"money": 11, "power": 5, "food": 2},
        "shop_tiers": ["iron", "bronze", "silver"],
        "shop_buff_tiers": ["bronze", "silver"],
        "max_spec_level": 3,
        "build_discount": 1,
        "overclock_bonus_mult": 0.15,
        "overclock_upkeep_reduction": 1,
        "gold_shop_weight": 0,
        "gold_buff_weight": 0,
        "description": "商店解鎖銀級卡（增益區不再出鐵卡）；專精上限：金級；新建建築 -1 金錢；倍率型超頻 +0.15 且消耗 -1。",
    },
    4: {
        "name": "金級 · 奇點核心",
        "cost": {"money": 16, "power": 7, "food": 4},
        "shop_tiers": ["iron", "bronze", "silver", "gold"],
        "shop_buff_tiers": ["bronze", "silver", "gold"],
        "max_spec_level": 3,
        "build_discount": 2,
        "overclock_bonus_mult": 0.20,
        "overclock_upkeep_reduction": 1,
        "gold_shop_weight": 12,
        "gold_buff_weight": 10,
        "description": "商店解鎖稀有金級卡（增益區不再出鐵卡）！新建建築 -2 金錢；倍率型超頻 +0.20。",
    },
}

# 3 條獨立建築專精科技樹（配合超頻綁定卡牌調整 Lv.2/Lv.3 效果）
SPEC_TECH_CONFIG = {
    "factory": {
        "title": "工業專精",
        "icon": "🏭",
        "levels": {
            1: {
                "name": "精實產線",
                "cost": {"money": 4, "power": 2},
                "description": "解鎖合成工廠銅級升級，且每座工廠基礎產出 +1 金錢。",
            },
            2: {
                "name": "高壓增幅",
                "cost": {"money": 8, "power": 3},
                "description": "解鎖合成工廠銀級；使用銀/金級工廠倍率卡時，額外 +0.15 倍率且每座超頻消耗 -1；鐵/銅固定卡額外 +2 金錢。",
            },
            3: {
                "name": "無人黑燈工廠",
                "cost": {"money": 12, "power": 5, "food": 2},
                "description": "解鎖工廠金級；工廠倍率卡再 +0.15 且維持消耗不加倍（維持 ×1.0）！",
            },
        },
    },
    "farm": {
        "title": "生技專精",
        "icon": "🌱",
        "levels": {
            1: {
                "name": "高產育種",
                "cost": {"money": 3, "power": 2},
                "description": "解鎖水耕農田銅級升級，且每座農田基礎產出 +1 食物。",
            },
            2: {
                "name": "無土循環",
                "cost": {"money": 7, "power": 2},
                "description": "解鎖水耕農田銀級；所有農田金錢維持費 -1（最低 0），且每回合基礎生活耗糧 -1（最低 1）。",
            },
            3: {
                "name": "合成糧食出口",
                "cost": {"money": 11, "power": 4},
                "description": "解鎖農田金級；結算食物超過 5 的部分每 2 糧變現 +3 金錢（上限 +12）。",
            },
        },
    },
    "generator": {
        "title": "能源專精",
        "icon": "⚡",
        "levels": {
            1: {
                "name": "超導輸電",
                "cost": {"money": 3, "food": 2},
                "description": "解鎖發電機銅級升級，且每座發電機基礎產出 +1 電力。",
            },
            2: {
                "name": "微電網套利",
                "cost": {"money": 7, "food": 2},
                "description": "解鎖發電機銀級；結算時電力超過 4 的部分，每 2 電力自動變現 +3 金錢（上限 +15）。",
            },
            3: {
                "name": "核融合超導網",
                "cost": {"money": 12, "food": 4, "power": 3},
                "description": "解鎖發電機金級；所有建築基礎產出 +1，且任何倍率型超頻卡維持消耗上限降為 ×1.25！",
            },
        },
    },
}

# ==============================================================================
# 事件卡 (12 張：3 屬性 × 4 階級；低階溫和、高階極具毀滅性)
# ==============================================================================
EVENT_CARDS = [
    # --- 鐵級事件（溫和干擾）---
    {
        "id": "ev_iron_money",
        "name": "市政臨時修繕費",
        "tier": "iron",
        "attr": "money",
        "competitive": False,
        "description": "【金錢系】街區管線微幅維護，本回合損失 2 金錢。",
        "effect": {"money_delta": -2},
    },
    {
        "id": "ev_iron_food",
        "name": "倉儲微幅損耗",
        "tier": "iron",
        "attr": "food",
        "competitive": False,
        "description": "【食物系】部分營養液過期，本回合損失 1 食物。",
        "effect": {"food_delta": -1},
    },
    {
        "id": "ev_iron_power",
        "name": "電壓輕微波動",
        "tier": "iron",
        "attr": "power",
        "competitive": False,
        "description": "【電力系】配電節點微幅損耗，本回合損失 1 電力。",
        "effect": {"power_delta": -1},
    },
    # --- 銅級事件（中低壓）---
    {
        "id": "ev_bronze_money",
        "name": "酸雨設備腐蝕",
        "tier": "bronze",
        "attr": "money",
        "competitive": False,
        "description": "【金錢系】強酸霧氣侵蝕機台，本回合工廠產出 -20% 且損失 3 金錢。",
        "effect": {"factory_output_pct": -0.20, "money_delta": -3},
    },
    {
        "id": "ev_bronze_food",
        "name": "合成酵母變異",
        "tier": "bronze",
        "attr": "food",
        "competitive": False,
        "description": "【食物系】菌種輕微污染，農田產出 -25% 且本回合生活耗糧 +1。",
        "effect": {"farm_output_pct": -0.25, "living_food_extra": 1},
    },
    {
        "id": "ev_bronze_power",
        "name": "街區能源配額戰",
        "tier": "bronze",
        "attr": "power",
        "competitive": True,
        "description": "【電力系·競爭】本回合總電力最高者獲 +6 金錢；墊底者罰 4 金錢與 2 電力。",
        "effect": {
            "compete_metric": "power",
            "winner_bonus": {"money": 6},
            "loser_penalty": {"money": -4, "power": -2},
        },
    },
    # --- 銀級事件（高壓）---
    {
        "id": "ev_silver_money",
        "name": "企業超額利得稅",
        "tier": "silver",
        "attr": "money",
        "competitive": False,
        "description": "【金錢系】議會重稅！扣除現有金錢 25%（至少扣 8 金錢），且每座工廠額外課稅 2 金錢。",
        "effect": {"money_pct_penalty": 0.25, "min_money_penalty": 8, "per_factory_tax": 2},
    },
    {
        "id": "ev_silver_food",
        "name": "全城糧食緊縮配給",
        "tier": "silver",
        "attr": "food",
        "competitive": False,
        "description": "【食物系】運輸中斷！本回合生活耗糧 +3 且農田產出 -45%。",
        "effect": {"living_food_extra": 3, "farm_output_pct": -0.45},
    },
    {
        "id": "ev_silver_power",
        "name": "綠能政府標案",
        "tier": "silver",
        "attr": "power",
        "competitive": True,
        "description": "【電力系·競爭】主科技最高者（平手比電力）獲 +10 金錢、+3 電力；墊底者罰 6 金錢且電廠產出 -50%。",
        "effect": {
            "compete_metric": "tech_then_power",
            "winner_bonus": {"money": 10, "power": 3},
            "loser_penalty": {"money": -6, "gen_output_pct": -0.50},
        },
    },
    # --- 金級事件（高壓災變：無應對卡將重創）---
    {
        "id": "ev_gold_money",
        "name": "賽博金融海嘯",
        "tier": "gold",
        "attr": "money",
        "competitive": False,
        "description": "【金錢系·大災變】系統信用崩盤！蒸發現有金錢 35%（至少扣 15 金錢），且工廠產出 -50%！",
        "effect": {"money_pct_penalty": 0.35, "min_money_penalty": 15, "factory_output_pct": -0.50},
    },
    {
        "id": "ev_gold_food",
        "name": "全城生態大饑荒",
        "tier": "gold",
        "attr": "food",
        "competitive": False,
        "description": "【食物系·大災變】培養槽大規模枯萎！生活耗糧 +4 且所有農田產出 -55%！",
        "effect": {"living_food_extra": 4, "farm_output_pct": -0.55},
    },
    {
        "id": "ev_gold_power",
        "name": "近地軌道磁暴 EMP",
        "tier": "gold",
        "attr": "power",
        "competitive": False,
        "description": "【電力系·大災變】毀滅性電磁脈衝！發電機產出 -75%，並損失 6 電力與 8 金錢！",
        "effect": {"gen_output_pct": -0.75, "power_delta": -6, "money_delta": -8},
    },
]

# ==============================================================================
# 應對卡 (12 張：3 屬性 × 4 階級，嚴格對應屬性才可打出)
# ==============================================================================
COUNTER_CARDS = [
    # --- 金錢系應對 ---
    {
        "id": "ct_iron_money",
        "name": "應急現金周轉",
        "tier": "iron",
        "attr": "money",
        "card_type": "counter",
        "description": "【金錢系防禦】抵禦金錢系事件，並立即獲得 +2 金錢。",
        "bonus_money": 2,
        "bonus_food": 0,
        "bonus_power": 0,
    },
    {
        "id": "ct_bronze_money",
        "name": "離岸避險帳戶",
        "tier": "bronze",
        "attr": "money",
        "card_type": "counter",
        "description": "【金錢系防禦】免疫銅級以下金錢事件，並立即獲得 +4 金錢。",
        "bonus_money": 4,
        "bonus_food": 0,
        "bonus_power": 0,
    },
    {
        "id": "ct_silver_money",
        "name": "企業危機保險理賠",
        "tier": "silver",
        "attr": "money",
        "card_type": "counter",
        "description": "【金錢系防禦】免疫銀級以下金錢事件，獲 +6 金錢（遇銀/金事件改獲 +10 金錢）。",
        "bonus_money": 6,
        "bonus_food": 0,
        "bonus_power": 0,
        "high_tier_insurance_money": 10,
    },
    {
        "id": "ct_gold_money",
        "name": "財團金融主權豁免",
        "tier": "gold",
        "attr": "money",
        "card_type": "counter",
        "description": "【金錢系終極防禦】100% 免疫任何金錢災變！立即獲 +12 金錢，且本回合工廠產出 +25%！",
        "bonus_money": 12,
        "bonus_food": 0,
        "bonus_power": 0,
        "grant_disaster_monopoly": True,
    },
    # --- 食物系應對 ---
    {
        "id": "ct_iron_food",
        "name": "真空密封口糧",
        "tier": "iron",
        "attr": "food",
        "card_type": "counter",
        "description": "【食物系防禦】抵禦食物系事件，並立即獲得 +1 食物。",
        "bonus_money": 0,
        "bonus_food": 1,
        "bonus_power": 0,
    },
    {
        "id": "ct_bronze_food",
        "name": "地下冷凍儲倉",
        "tier": "bronze",
        "attr": "food",
        "card_type": "counter",
        "description": "【食物系防禦】免疫銅級以下食物事件，並立即獲得 +3 食物。",
        "bonus_money": 0,
        "bonus_food": 3,
        "bonus_power": 0,
    },
    {
        "id": "ct_silver_food",
        "name": "封閉生態循環穹頂",
        "tier": "silver",
        "attr": "food",
        "card_type": "counter",
        "description": "【食物系防禦】免疫銀級以下食物事件，並立即獲得 +5 食物與 +2 金錢。",
        "bonus_money": 2,
        "bonus_food": 5,
        "bonus_power": 0,
    },
    {
        "id": "ct_gold_food",
        "name": "方舟基因種子庫",
        "tier": "gold",
        "attr": "food",
        "card_type": "counter",
        "description": "【食物系終極防禦】100% 免疫任何食物災變！獲 +7 食物、+6 金錢，且本回合生活耗糧 -2！",
        "bonus_money": 6,
        "bonus_food": 7,
        "bonus_power": 0,
        "grant_living_discount": 2,
    },
    # --- 電力系應對 ---
    {
        "id": "ct_iron_power",
        "name": "備用微電池組",
        "tier": "iron",
        "attr": "power",
        "card_type": "counter",
        "description": "【電力系防禦】抵禦電力系事件，並立即獲得 +1 電力。",
        "bonus_money": 0,
        "bonus_food": 0,
        "bonus_power": 1,
    },
    {
        "id": "ct_bronze_power",
        "name": "突波穩壓電容",
        "tier": "bronze",
        "attr": "power",
        "card_type": "counter",
        "description": "【電力系防禦】免疫銅級以下電力事件，並立即獲得 +3 電力。",
        "bonus_money": 0,
        "bonus_food": 0,
        "bonus_power": 3,
    },
    {
        "id": "ct_silver_power",
        "name": "法拉第護盾矩陣",
        "tier": "silver",
        "attr": "power",
        "card_type": "counter",
        "description": "【電力系防禦】免疫銀級以下電力事件，並立即獲得 +5 電力與 +2 金錢。",
        "bonus_money": 2,
        "bonus_food": 0,
        "bonus_power": 5,
    },
    {
        "id": "ct_gold_power",
        "name": "軌道電磁攔截網",
        "tier": "gold",
        "attr": "power",
        "card_type": "counter",
        "description": "【電力系終極防禦】100% 免疫任何電力災變！獲 +8 電力、+6 金錢，並免費升級 1 座建築！",
        "bonus_money": 6,
        "bonus_food": 0,
        "bonus_power": 8,
        "free_upgrades": 1,
    },
]

# ==============================================================================
# 增益卡 = 建築專屬超頻卡 (12 張：3 建築 × 4 階級，每回合最多啟動 1 張)
# v7.0：鐵/銅級為「固定數值加成」（前期 1 座建築就有感），
#       銀/金級為「百分比倍率加成」（後期大規模產線才爆發，且壓低極限倍率降低運氣落差）
# ==============================================================================
BUFF_CARDS = [
    # --- 合成工廠超頻卡（金錢系）---
    {
        "id": "oc_iron_factory",
        "name": "基礎產線加壓",
        "tier": "iron",
        "attr": "money",
        "card_type": "buff",
        "target_type": "factory",
        "oc_mode": "flat",
        "flat_out": 6,
        "flat_upkeep": {"power": 1},
        "description": "【工廠·固定加成】本回合工廠總產出 +6 金錢，額外消耗 1 電力。",
    },
    {
        "id": "oc_bronze_factory",
        "name": "工業超頻模組",
        "tier": "bronze",
        "attr": "money",
        "card_type": "buff",
        "target_type": "factory",
        "oc_mode": "flat",
        "flat_out": 11,
        "flat_upkeep": {"food": 1, "power": 2},
        "description": "【工廠·固定加成】本回合工廠總產出 +11 金錢，額外消耗 1 食物、2 電力。",
    },
    {
        "id": "oc_silver_factory",
        "name": "高壓自動化加速",
        "tier": "silver",
        "attr": "money",
        "card_type": "buff",
        "target_type": "factory",
        "oc_mode": "mult",
        "oc_mult": 1.6,
        "upkeep_mult": 1.5,
        "description": "【工廠·倍率加成】本回合每座工廠產出 ×1.6，維持消耗 ×1.5（可疊加科技/專精倍率）。",
    },
    {
        "id": "oc_gold_factory",
        "name": "資本印鈔奇點",
        "tier": "gold",
        "attr": "money",
        "card_type": "buff",
        "target_type": "factory",
        "oc_mode": "mult",
        "oc_mult": 2.1,
        "upkeep_mult": 1.25,
        "bonus": {"food": 2, "power": 2},
        "description": "【工廠·終極倍率】立即補充 +2 食物與 +2 電力，本回合每座工廠產出 ×2.1、維持消耗僅 ×1.25！",
    },
    # --- 水耕農田超頻卡（食物系）---
    {
        "id": "oc_iron_farm",
        "name": "基礎光合加速",
        "tier": "iron",
        "attr": "food",
        "card_type": "buff",
        "target_type": "farm",
        "oc_mode": "flat",
        "flat_out": 5,
        "flat_upkeep": {"money": 1},
        "description": "【農田·固定加成】本回合農田總產出 +5 食物，額外消耗 1 金錢。",
    },
    {
        "id": "oc_bronze_farm",
        "name": "營養液倍增泵",
        "tier": "bronze",
        "attr": "food",
        "card_type": "buff",
        "target_type": "farm",
        "oc_mode": "flat",
        "flat_out": 9,
        "flat_upkeep": {"money": 2},
        "description": "【農田·固定加成】本回合農田總產出 +9 食物，額外消耗 2 金錢。",
    },
    {
        "id": "oc_silver_farm",
        "name": "高密度垂直催熟",
        "tier": "silver",
        "attr": "food",
        "card_type": "buff",
        "target_type": "farm",
        "oc_mode": "mult",
        "oc_mult": 1.6,
        "upkeep_mult": 1.5,
        "description": "【農田·倍率加成】本回合每座農田產出 ×1.6，維持消耗 ×1.5（可疊加科技倍率）。",
    },
    {
        "id": "oc_gold_farm",
        "name": "伊甸園極速豐收",
        "tier": "gold",
        "attr": "food",
        "card_type": "buff",
        "target_type": "farm",
        "oc_mode": "mult",
        "oc_mult": 2.1,
        "upkeep_mult": 0.0,
        "bonus": {"free_upgrades": 1, "upgrade_target": "farm"},
        "description": "【農田·終極倍率】免費升級 1 座農田（最高金級），本回合每座農田產出 ×2.1 且免付維持費！",
    },
    # --- 發電機超頻卡（電力系）---
    {
        "id": "oc_iron_generator",
        "name": "基礎渦輪提速",
        "tier": "iron",
        "attr": "power",
        "card_type": "buff",
        "target_type": "generator",
        "oc_mode": "flat",
        "flat_out": 5,
        "flat_upkeep": {"money": 1},
        "description": "【電廠·固定加成】本回合發電機總產出 +5 電力，額外消耗 1 金錢。",
    },
    {
        "id": "oc_bronze_generator",
        "name": "高壓變頻超載",
        "tier": "bronze",
        "attr": "power",
        "card_type": "buff",
        "target_type": "generator",
        "oc_mode": "flat",
        "flat_out": 9,
        "flat_upkeep": {"money": 2},
        "description": "【電廠·固定加成】本回合發電機總產出 +9 電力，額外消耗 2 金錢。",
    },
    {
        "id": "oc_silver_generator",
        "name": "電漿磁場增壓",
        "tier": "silver",
        "attr": "power",
        "card_type": "buff",
        "target_type": "generator",
        "oc_mode": "mult",
        "oc_mult": 1.6,
        "upkeep_mult": 1.5,
        "description": "【電廠·倍率加成】本回合每座發電機產出 ×1.6，維持消耗 ×1.5（可疊加科技倍率）。",
    },
    {
        "id": "oc_gold_generator",
        "name": "奇點反應爐超載",
        "tier": "gold",
        "attr": "power",
        "card_type": "buff",
        "target_type": "generator",
        "oc_mode": "mult",
        "oc_mult": 2.1,
        "upkeep_mult": 0.0,
        "bonus": {"free_upgrades": 1, "upgrade_target": "any"},
        "description": "【電廠·終極倍率】免費升級 1 座建築（最高金級），本回合每座發電機產出 ×2.1 且免付維持費！",
    },
]

# 合併所有玩家可選的卡牌池，並建立 ID 查找表
PLAYER_CARD_POOL = COUNTER_CARDS + BUFF_CARDS
CARD_BY_ID = {card["id"]: card for card in PLAYER_CARD_POOL}
EVENT_BY_ID = {ev["id"]: ev for ev in EVENT_CARDS}
