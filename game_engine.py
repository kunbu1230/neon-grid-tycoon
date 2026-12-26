"""
NEON GRID：超頻大亨 - 核心遊戲引擎 (v7.0)
-----------------------------------------
純 Python 標準函式庫實作，包含 v7.0 核心規則：
- 15 回合長線營運（生活耗糧 2->3->4->5->6）
- 三屬性特攻系統（金錢系 / 食物系 / 電力系），嚴格同屬性才可應對
- 超頻與增益卡完全綁定：鐵/銅級固定數值加成、銀/金級倍率加成
- 分區商店：應對區 3 格（首刷免費、之後指數收費）＋增益區 3 格（不可刷新），兩區獨立連買漲價、隨回合通膨
- 雙軌科技系統：主科技 Lv.1~4 + 3 條階梯式建築專精科技樹
"""

from __future__ import annotations

import copy
import math
import random
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from cards_data import (
    ATTR_LABELS,
    BUFF_CARDS,
    BUILDING_CONFIG,
    COUNTER_CARDS,
    DIFFICULTY_CONFIG,
    EVENT_CARDS,
    LIVING_FOOD_BY_ROUND,
    MAX_ROUNDS,
    PLAYER_CARD_POOL,
    SHOP_BASE_PRICE,
    SHOP_FREE_REFRESHES,
    SHOP_INFLATION_RATES,
    SHOP_REFRESH_BASE_COST,
    SHOP_SURGE_STEP,
    SHOP_TIER_MAX_MULT,
    SHOP_ZONE_SIZE,
    SPEC_TECH_CONFIG,
    STARTING_RESOURCES,
    TECH_CONFIG,
    TIER_LABELS,
    TIER_ORDER,
)


AVATAR_ROSTER = ("human", "conserv_agri", "hyper_overclock", "tech_energy", "balanced")


def _format_cost(cost: Dict[str, int]) -> str:
    names = {"money": "金錢", "food": "食物", "power": "電力"}
    parts = [f"{v} {names[k]}" for k, v in cost.items() if v > 0]
    return "、".join(parts) if parts else "免費"


def _level_tier_label(lv: int) -> str:
    return {1: "鐵級", 2: "銅級", 3: "銀級", 4: "金級"}.get(int(lv), "鐵級")


def _spec_tier_label(spec_lv: int) -> str:
    return {1: "銅級", 2: "銀級", 3: "金級"}.get(int(spec_lv), "鐵級")


@dataclass
class Player:
    id: int
    name: str
    is_ai: bool = False
    persona: str = "human"
    avatar: str = "human"
    money: int = STARTING_RESOURCES["money"]
    food: int = STARTING_RESOURCES["food"]
    power: int = STARTING_RESOURCES["power"]
    tech_level: int = 1
    spec_tech: Dict[str, int] = field(default_factory=lambda: {"factory": 0, "farm": 0, "generator": 0})
    buildings: List[Dict[str, Any]] = field(default_factory=list)
    hand: List[Dict[str, Any]] = field(default_factory=list)
    eliminated: bool = False
    eliminated_round: Optional[int] = None
    tech_upgraded_this_round: bool = False
    counter_played: Optional[Dict[str, Any]] = None
    overclock_card: Optional[Dict[str, Any]] = None
    round_buffs: List[str] = field(default_factory=list)
    living_discount: int = 0
    # 商店回合狀態
    shop_cards: List[Dict[str, Any]] = field(default_factory=list)
    shop_buys_this_round: int = 0
    shop_counter_buys: int = 0
    shop_buff_buys: int = 0
    shop_refreshes_this_round: int = 0
    shop_discount: int = 0
    last_round_summary: Dict[str, Any] = field(default_factory=dict)
    stats: Dict[str, int] = field(
        default_factory=lambda: {
            "total_money_earned": 0,
            "peak_money": STARTING_RESOURCES["money"],
            "best_round_income": 0,
            "counters_defended": 0,
            "overclocks_used": 0,
            "cards_bought": 0,
            "blackouts": 0,
        }
    )
    money_history: List[int] = field(default_factory=lambda: [STARTING_RESOURCES["money"]])

    def count_buildings(self, btype: str) -> int:
        return sum(1 for b in self.buildings if b["type"] == btype)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "is_ai": self.is_ai,
            "persona": self.persona,
            "avatar": self.avatar,
            "money": self.money,
            "food": self.food,
            "power": self.power,
            "tech_level": self.tech_level,
            "tech_info": TECH_CONFIG[self.tech_level],
            "spec_tech": dict(self.spec_tech),
            "buildings": copy.deepcopy(self.buildings),
            "hand": copy.deepcopy(self.hand),
            "eliminated": self.eliminated,
            "eliminated_round": self.eliminated_round,
            "tech_upgraded_this_round": self.tech_upgraded_this_round,
            "counter_played": copy.deepcopy(self.counter_played),
            "overclock_card": copy.deepcopy(self.overclock_card),
            "round_buffs": list(self.round_buffs),
            "living_discount": self.living_discount,
            "shop_buys_this_round": self.shop_buys_this_round,
            "shop_counter_buys": self.shop_counter_buys,
            "shop_buff_buys": self.shop_buff_buys,
            "shop_refreshes_this_round": self.shop_refreshes_this_round,
            "shop_discount": self.shop_discount,
            "last_round_summary": copy.deepcopy(self.last_round_summary),
            "stats": dict(self.stats),
            "money_history": list(self.money_history),
        }


class GameEngine:
    """控制整場 NEON GRID：超頻大亨 遊戲狀態與規則運算。"""

    def __init__(self, seed: Optional[int] = None) -> None:
        self.rng = random.Random(seed)
        self.mode: str = "vs_ai"
        self.difficulty: str = "normal"
        self.round: int = 1
        self.phase: str = "idle"  # idle | action | game_over
        self.players: List[Player] = []
        self.current_event: Optional[Dict[str, Any]] = None
        self.next_event: Optional[Dict[str, Any]] = None
        self.action_order: List[int] = []
        self.action_cursor: int = 0
        self.logs: List[str] = []
        self._next_building_uid: int = 1
        self._undo_stack: List[Dict[str, Any]] = []
        self._redo_stack: List[Dict[str, Any]] = []
        self._history_locked_by_refresh: bool = False

    # ------------------------------------------------------------------
    # 初始化與開局
    # ------------------------------------------------------------------
    def _create_initial_buildings(self) -> List[Dict[str, Any]]:
        buildings = []
        for btype in ("factory", "farm", "generator"):
            buildings.append({"id": self._next_building_uid, "type": btype, "level": 1})
            self._next_building_uid += 1
        return buildings

    def get_difficulty_cfg(self) -> Dict[str, Any]:
        return DIFFICULTY_CONFIG.get(self.difficulty, DIFFICULTY_CONFIG["normal"])

    def start_new_game(
        self,
        mode: str = "vs_ai",
        player_count: int = 4,
        human_name: str = "霓虹財團",
        human_avatar: str = "human",
        ai_personas: Optional[List[Tuple[str, str]]] = None,
        seed: Optional[int] = None,
        difficulty: str = "normal",
    ) -> None:
        if seed is not None:
            self.rng = random.Random(seed)

        self.mode = mode
        self.difficulty = difficulty if difficulty in DIFFICULTY_CONFIG else "normal"
        dcfg = self.get_difficulty_cfg()
        h_start = dcfg["human_start"]
        a_start = dcfg["ai_start"]
        self.round = 1
        self.players = []
        self.logs = []
        self._next_building_uid = 1
        self._clear_turn_history(locked_by_refresh=False)

        chosen_human_avatar = human_avatar if human_avatar in AVATAR_ROSTER else "human"

        player_count = max(1, min(4, int(player_count)))
        if mode == "solo":
            player_count = 1
        elif mode == "hotseat" and player_count < 2:
            player_count = 2
        elif mode == "vs_ai" and player_count < 2:
            player_count = 4

        default_ais = [
            ("綠洲生技", "conserv_agri"),
            ("紅星重工", "hyper_overclock"),
            ("量子電網", "tech_energy"),
            ("泰坦資本", "balanced"),
        ]

        if mode == "solo":
            self.players.append(
                Player(
                    id=0,
                    name=human_name or "獨行玩家",
                    is_ai=False,
                    persona="human",
                    avatar=chosen_human_avatar,
                    money=h_start["money"],
                    food=h_start["food"],
                    power=h_start["power"],
                    buildings=self._create_initial_buildings(),
                )
            )
        elif mode == "hotseat":
            pool = [chosen_human_avatar] + [a for a in AVATAR_ROSTER if a != chosen_human_avatar]
            for i in range(player_count):
                pname = human_name if i == 0 and human_name else f"玩家 {i + 1}"
                self.players.append(
                    Player(
                        id=i,
                        name=pname,
                        is_ai=False,
                        persona="human",
                        avatar=pool[i % len(pool)],
                        money=h_start["money"],
                        food=h_start["food"],
                        power=h_start["power"],
                        buildings=self._create_initial_buildings(),
                    )
                )
        elif mode == "vs_ai":
            if ai_personas is not None and len(ai_personas) == player_count:
                for i, (aname, apersona) in enumerate(ai_personas):
                    ai_av = apersona if apersona in AVATAR_ROSTER else AVATAR_ROSTER[i % len(AVATAR_ROSTER)]
                    self.players.append(
                        Player(
                            id=i,
                            name=aname,
                            is_ai=True,
                            persona=apersona,
                            avatar=ai_av,
                            money=a_start["money"],
                            food=a_start["food"],
                            power=a_start["power"],
                            buildings=self._create_initial_buildings(),
                        )
                    )
            else:
                self.players.append(
                    Player(
                        id=0,
                        name=human_name or "霓虹財團",
                        is_ai=False,
                        persona="human",
                        avatar=chosen_human_avatar,
                        money=h_start["money"],
                        food=h_start["food"],
                        power=h_start["power"],
                        buildings=self._create_initial_buildings(),
                    )
                )
                used_avatars = {chosen_human_avatar}
                chosen_ais = ai_personas if ai_personas else default_ais[: player_count - 1]
                for idx, (aname, apersona) in enumerate(chosen_ais, start=1):
                    if apersona in AVATAR_ROSTER and apersona not in used_avatars:
                        ai_av = apersona
                    else:
                        ai_av = next((a for a in AVATAR_ROSTER if a not in used_avatars), "human")
                    used_avatars.add(ai_av)
                    self.players.append(
                        Player(
                            id=idx,
                            name=aname,
                            is_ai=True,
                            persona=apersona,
                            avatar=ai_av,
                            money=a_start["money"],
                            food=a_start["food"],
                            power=a_start["power"],
                            buildings=self._create_initial_buildings(),
                        )
                    )
        else:
            raise ValueError(f"不支援的遊戲模式：{mode}")

        self.current_event = self._roll_event(round_num=1)
        self.next_event = self._roll_event(
            round_num=2,
            exclude_id=self.current_event["id"],
            exclude_gold=(self.current_event["tier"] == "gold"),
        )

        self._add_log(f"=== 第 1/{MAX_ROUNDS} 回合開始 ===")
        self._add_log(
            f"本回合事件：【{self.current_event['name']}】({TIER_LABELS[self.current_event['tier']]} · {ATTR_LABELS[self.current_event['attr']]})"
        )
        self._add_log(
            f"雷達預告下回合：【{self.next_event['name']}】({TIER_LABELS[self.next_event['tier']]} · {ATTR_LABELS[self.next_event['attr']]})"
        )

        self._prepare_round_shops()
        self._enter_action_phase()

    def _add_log(self, text: str) -> None:
        self.logs.append(text)
        if len(self.logs) > 80:
            self.logs = self.logs[-80:]

    def get_player(self, player_id: int) -> Player:
        for p in self.players:
            if p.id == player_id:
                return p
        raise ValueError(f"找不到玩家 ID: {player_id}")

    def alive_players(self) -> List[Player]:
        return [p for p in self.players if not p.eliminated]

    # ------------------------------------------------------------------
    # 事件與個人分區 3+3 商店生成（應對區 3 格 ＋ 增益區 3 格）
    # ------------------------------------------------------------------
    def _roll_event(
        self,
        round_num: int,
        exclude_id: Optional[str] = None,
        exclude_gold: bool = False,
    ) -> Dict[str, Any]:
        alive = self.alive_players()
        avg_tech = (sum(p.tech_level for p in alive) / len(alive)) if alive else 1.0

        # 結合回合數與場上存活玩家平均科技決定事件階級，避免科技還沒解鎖應對卡時連出高級事件
        if round_num <= 3 or avg_tech < 1.5:
            tier_weights = {"iron": 70, "bronze": 30}
        elif round_num <= 6 and avg_tech < 2.5:
            tier_weights = {"iron": 30, "bronze": 70}
        elif round_num <= 10 and avg_tech < 3.25:
            if avg_tech >= 2.75:
                tier_weights = {"bronze": 30, "silver": 70}
            else:
                tier_weights = {"iron": 10, "bronze": 50, "silver": 40}
        else:
            if avg_tech >= 3.25 and round_num >= 12:
                tier_weights = {"bronze": 10, "silver": 65, "gold": 25}
            elif avg_tech >= 3.25 or round_num >= 12:
                tier_weights = {"bronze": 15, "silver": 73, "gold": 12}
            else:
                tier_weights = {"bronze": 20, "silver": 72, "gold": 8}

        if exclude_gold:
            tier_weights = {t: w for t, w in tier_weights.items() if t != "gold"}

        allow_competitive = len(alive) >= 2

        def _eligible(ev: Dict[str, Any]) -> bool:
            if not allow_competitive and ev.get("competitive"):
                return False
            if exclude_id and ev["id"] == exclude_id:
                return False
            return True

        # 先依有效階級權重抽出階級，再從該階級符合條件的事件中均勻抽取
        by_tier: Dict[str, List[Dict[str, Any]]] = {}
        for t in tier_weights:
            pool = [ev for ev in EVENT_CARDS if ev["tier"] == t and _eligible(ev)]
            if pool:
                by_tier[t] = pool

        if by_tier:
            tiers = list(by_tier.keys())
            weights = [tier_weights[t] for t in tiers]
            picked_tier = self.rng.choices(tiers, weights=weights, k=1)[0]
            chosen = self.rng.choice(by_tier[picked_tier])
            return copy.deepcopy(chosen)

        fallback = [ev for ev in EVENT_CARDS if _eligible(ev)]
        if not fallback:
            fallback = [ev for ev in EVENT_CARDS if allow_competitive or not ev.get("competitive")]
        return copy.deepcopy(self.rng.choice(fallback))

    def _pick_from_pool(
        self,
        pool: List[Dict[str, Any]],
        allowed_tiers: List[str],
        tier_weights: Dict[str, int],
        used_ids: set,
    ) -> Dict[str, Any]:
        tiers = list(tier_weights.keys())
        probs = [tier_weights[t] for t in tiers]
        picked_tier = self.rng.choices(tiers, weights=probs, k=1)[0]
        candidates = [c for c in pool if c["tier"] == picked_tier and c["id"] not in used_ids]
        if not candidates:
            candidates = [c for c in pool if c["tier"] in allowed_tiers and c["id"] not in used_ids]
        if not candidates:
            candidates = [c for c in pool if c["tier"] in allowed_tiers]
        return copy.deepcopy(self.rng.choice(candidates))

    def _generate_zone(self, player: Player, zone: str) -> List[Dict[str, Any]]:
        """產生單一商店分區的卡牌（應對區或增益區）。"""
        tech = TECH_CONFIG[player.tech_level]
        allowed_tiers = tech["shop_buff_tiers"] if zone == "buff" else tech["shop_tiers"]
        gold_w = tech.get("gold_buff_weight", 0) if zone == "buff" else tech.get("gold_shop_weight", 0)

        base_weights = {
            "iron": max(12, 42 - self.round * 2),
            "bronze": 36,
            "silver": 30 + self.round,
            "gold": gold_w,
        }
        tier_weights = {t: base_weights[t] for t in allowed_tiers if base_weights.get(t, 0) > 0}
        pool = COUNTER_CARDS if zone == "counter" else BUFF_CARDS

        cards: List[Dict[str, Any]] = []
        used_ids: set = set()
        for _ in range(SHOP_ZONE_SIZE[zone]):
            c = self._pick_from_pool(pool, allowed_tiers, tier_weights, used_ids)
            cards.append(c)
            used_ids.add(c["id"])

        # 依階級排序，方便玩家掃描
        cards.sort(key=lambda c: (TIER_ORDER[c["tier"]], c["attr"]))
        return [{"card": c, "sold": False, "zone": zone} for c in cards]

    def _generate_player_shop(self, player: Player) -> List[Dict[str, Any]]:
        counters = self._generate_zone(player, "counter")
        buffs = self._generate_zone(player, "buff")
        # 固定顯示為 [應對 ×3, 增益 ×3]
        return counters + buffs

    def _prepare_round_shops(self) -> None:
        alive = self.alive_players()
        discounts: Dict[int, int] = {p.id: 0 for p in alive}

        if self.round >= 2 and len(alive) >= 2:
            ranked_poor = sorted(alive, key=lambda p: (p.money, p.tech_level, p.id))
            discounts[ranked_poor[0].id] = 2
            if len(ranked_poor) >= 3:
                discounts[ranked_poor[1].id] = 1

        for p in alive:
            p.shop_buys_this_round = 0
            p.shop_counter_buys = 0
            p.shop_buff_buys = 0
            p.shop_refreshes_this_round = 0
            p.shop_discount = discounts.get(p.id, 0)
            p.shop_cards = self._generate_player_shop(p)

    def _clear_turn_history(self, locked_by_refresh: bool = False) -> None:
        self._undo_stack = []
        self._redo_stack = []
        self._history_locked_by_refresh = locked_by_refresh

    def _make_undo_snapshot(self, player: Player, label: str) -> Optional[Dict[str, Any]]:
        if player.is_ai:
            return None
        return {
            "player_id": player.id,
            "label": label,
            "player": copy.deepcopy(player),
            "logs": list(self.logs),
            "next_building_uid": self._next_building_uid,
        }

    def _commit_undo_snapshot(self, snap: Optional[Dict[str, Any]]) -> None:
        if snap is None:
            return
        self._undo_stack.append(snap)
        if len(self._undo_stack) > 50:
            self._undo_stack.pop(0)
        self._redo_stack = []

    def _restore_snapshot(self, snap: Dict[str, Any]) -> None:
        pid = snap["player_id"]
        restored = copy.deepcopy(snap["player"])
        for idx, p in enumerate(self.players):
            if p.id == pid:
                self.players[idx] = restored
                break
        self.logs = list(snap["logs"])
        self._next_building_uid = int(snap["next_building_uid"])

    def undo_action(self, player_id: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err
        if not self._undo_stack or self._undo_stack[-1]["player_id"] != player.id:
            if self._history_locked_by_refresh:
                return False, "刷新商店前的操作已鎖定，無法再撤銷"
            return False, "目前沒有可撤銷的當日操作"
        snap = self._undo_stack.pop()
        cur_snap = self._make_undo_snapshot(player, snap["label"])
        if cur_snap is not None:
            self._redo_stack.append(cur_snap)
        self._restore_snapshot(snap)
        return True, f"已撤銷：{snap['label']}"

    def redo_action(self, player_id: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err
        if not self._redo_stack or self._redo_stack[-1]["player_id"] != player.id:
            return False, "目前沒有可重做的操作"
        snap = self._redo_stack.pop()
        cur_snap = self._make_undo_snapshot(player, snap["label"])
        if cur_snap is not None:
            self._undo_stack.append(cur_snap)
        self._restore_snapshot(snap)
        return True, f"已重做：{snap['label']}"

    def _enter_action_phase(self) -> None:
        self.phase = "action"
        self._clear_turn_history(locked_by_refresh=False)
        alive = self.alive_players()
        human_ids = [p.id for p in alive if not p.is_ai]
        if human_ids:
            self.action_order = human_ids
            self.action_cursor = 0
        else:
            self.action_order = []
            self.action_cursor = 0
            self._run_ai_actions_and_settle()

    # ------------------------------------------------------------------
    # 主控台檢查與商店操作（無限指數刷新、無跳過補貼）
    # ------------------------------------------------------------------
    def _check_active_actor(self, player_id: int) -> Tuple[bool, Optional[Player], str]:
        if self.phase != "action":
            return False, None, "目前不是經營行動階段"
        player = self.get_player(player_id)
        if player.eliminated:
            return False, None, "玩家已被淘汰"
        if not player.is_ai:
            if self.action_cursor >= len(self.action_order) or self.action_order[self.action_cursor] != player_id:
                return False, None, "目前不是你的行動順序"
        return True, player, ""

    @staticmethod
    def _zone_of(card: Dict[str, Any]) -> str:
        return "counter" if card.get("card_type") == "counter" else "buff"

    def get_inflation_mult(self, zone: str) -> float:
        rates = SHOP_INFLATION_RATES[zone]
        mult = 1.0
        for r in range(2, self.round + 1):
            if r <= 5:
                mult += rates["early"]
            elif r <= 10:
                mult += rates["mid"]
            else:
                mult += rates["late"]
        diff_scale = float(self.get_difficulty_cfg().get("inflation_mult", 1.0))
        return 1.0 + (mult - 1.0) * diff_scale

    def get_zone_surge_step(self, zone: str) -> int:
        return int(math.floor(SHOP_SURGE_STEP[zone] * self.get_inflation_mult(zone) + 0.5))

    def get_shop_card_price(self, player: Player, card: Dict[str, Any]) -> int:
        zone = self._zone_of(card)
        base = SHOP_BASE_PRICE[zone][card["tier"]]
        eff_infl = min(self.get_inflation_mult(zone), SHOP_TIER_MAX_MULT.get(card["tier"], 4.0))
        inflated = int(math.floor(base * eff_infl + 0.5))
        zone_buys = player.shop_counter_buys if zone == "counter" else player.shop_buff_buys
        surge = zone_buys * self.get_zone_surge_step(zone)
        discount = player.shop_discount if player.shop_buys_this_round == 0 else 0
        return max(0, inflated + surge - discount)

    def get_refresh_cost(self, player: Player) -> int:
        """應對區刷新費：依難度提供免費次數，之後按起跳價翻倍遞增。"""
        dcfg = self.get_difficulty_cfg()
        free_cnt = int(dcfg.get("free_refreshes", SHOP_FREE_REFRESHES))
        base_cost = int(dcfg.get("refresh_base_cost", SHOP_REFRESH_BASE_COST))
        paid_idx = player.shop_refreshes_this_round - free_cnt
        if paid_idx < 0:
            return 0
        return base_cost * (2 ** paid_idx)

    def buy_shop_card(self, player_id: int, shop_index: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        if shop_index < 0 or shop_index >= len(player.shop_cards):
            return False, "無效的商店欄位"
        slot = player.shop_cards[shop_index]
        if slot["sold"]:
            return False, "此卡牌已購買"

        card = slot["card"]
        zone = self._zone_of(card)
        price = self.get_shop_card_price(player, card)
        if player.money < price:
            return False, f"金錢不足（購買【{card['name']}】需要 ${price}）"

        snap = self._make_undo_snapshot(player, f"購買【{card['name']}】")
        player.money -= price
        slot["sold"] = True
        player.hand.append(copy.deepcopy(card))
        player.shop_buys_this_round += 1
        if zone == "counter":
            player.shop_counter_buys += 1
        else:
            player.shop_buff_buys += 1

        zone_name = "應對區" if zone == "counter" else "增益區"
        surge_step = self.get_zone_surge_step(zone)
        self._add_log(f"{player.name} 以 ${price} 購入【{card['name']}】({TIER_LABELS[card['tier']]})")
        self._commit_undo_snapshot(snap)
        return True, f"已購入【{card['name']}】（{zone_name}其餘商品漲價 +${surge_step}）"

    def refresh_shop(self, player_id: int) -> Tuple[bool, str]:
        """只刷新應對區（增益區不可刷新）。"""
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        cost = self.get_refresh_cost(player)
        if player.money < cost:
            return False, f"金錢不足（本次刷新需要 ${cost}）"

        if not player.is_ai:
            self._clear_turn_history(locked_by_refresh=True)
        player.money -= cost
        player.shop_refreshes_this_round += 1
        buffs = [s for s in player.shop_cards if s.get("zone") == "buff"]
        player.shop_cards = self._generate_zone(player, "counter") + buffs
        next_cost = self.get_refresh_cost(player)
        cost_text = "免費" if cost == 0 else f"花費 ${cost}"
        self._add_log(f"{player.name} {cost_text}刷新了應對區（下次刷新 ${next_cost}）")
        return True, f"應對區已刷新！（下次刷新費用 ${next_cost}）"

    # ------------------------------------------------------------------
    # 多資源建造/升級與雙軌科技研發
    # ------------------------------------------------------------------
    def get_build_cost(self, player: Player, btype: str) -> Dict[str, int]:
        base = dict(BUILDING_CONFIG[btype]["build_cost"])
        discount = TECH_CONFIG[player.tech_level]["build_discount"]
        if "money" in base and discount > 0:
            base["money"] = max(1, base["money"] - discount)
        return base

    def get_upgrade_cost(self, btype: str, next_lv: int) -> Dict[str, int]:
        return dict(BUILDING_CONFIG[btype]["upgrade_cost"][next_lv])

    def _can_afford(self, player: Player, cost: Dict[str, int]) -> bool:
        return (
            player.money >= cost.get("money", 0)
            and player.food >= cost.get("food", 0)
            and player.power >= cost.get("power", 0)
        )

    def _pay_cost(self, player: Player, cost: Dict[str, int]) -> None:
        player.money -= cost.get("money", 0)
        player.food -= cost.get("food", 0)
        player.power -= cost.get("power", 0)

    def build_building(self, player_id: int, btype: str) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err
        if btype not in BUILDING_CONFIG:
            return False, "未知的建築類型"

        cfg = BUILDING_CONFIG[btype]
        if player.count_buildings(btype) >= cfg["max_count"]:
            return False, f"{cfg['name']}已達數量上限 ({cfg['max_count']} 座)"

        cost = self.get_build_cost(player, btype)
        if not self._can_afford(player, cost):
            return False, f"資源不足（需要 {_format_cost(cost)}）"

        snap = self._make_undo_snapshot(player, f"建造{cfg['name']}")
        self._pay_cost(player, cost)
        player.buildings.append({"id": self._next_building_uid, "type": btype, "level": 1})
        self._next_building_uid += 1
        self._add_log(f"{player.name} 建造了 1 座【{cfg['name']} 鐵級】（消耗 {_format_cost(cost)}）")
        self._commit_undo_snapshot(snap)
        return True, f"成功建造 {cfg['name']}（鐵級）"

    def upgrade_building(self, player_id: int, building_id: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        target = next((b for b in player.buildings if b["id"] == building_id), None)
        if target is None:
            return False, "找不到指定建築"

        btype = target["type"]
        cfg = BUILDING_CONFIG[btype]
        next_lv = target["level"] + 1
        if next_lv > cfg["max_level"]:
            return False, f"{cfg['name']}已達最高階（{_level_tier_label(cfg['max_level'])}）"

        spec_lv = player.spec_tech.get(btype, 0)
        req_spec = next_lv - 1
        if spec_lv < req_spec:
            spec_title = SPEC_TECH_CONFIG[btype]["title"]
            return False, f"需先將【{spec_title}】研發至{_spec_tier_label(req_spec)}才能升級至{_level_tier_label(next_lv)}"

        cost = self.get_upgrade_cost(btype, next_lv)
        if not self._can_afford(player, cost):
            return False, f"資源不足（升級需要 {_format_cost(cost)}）"

        snap = self._make_undo_snapshot(player, f"升級{cfg['name']}")
        self._pay_cost(player, cost)
        target["level"] = next_lv
        self._add_log(f"{player.name} 將【{cfg['name']}】升級至{_level_tier_label(next_lv)}（消耗 {_format_cost(cost)}）")
        self._commit_undo_snapshot(snap)
        return True, f"{cfg['name']} 已升級至{_level_tier_label(next_lv)}"

    def upgrade_tech(self, player_id: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        if player.tech_upgraded_this_round:
            return False, "每回合最多只能升級 1 次主科技"
        if player.tech_level >= 4:
            return False, "主科技已達最高階（金級）"

        next_lv = player.tech_level + 1
        cost = TECH_CONFIG[next_lv]["cost"]
        if not self._can_afford(player, cost):
            return False, f"資源不足！研發主科技（{_level_tier_label(next_lv)}）需要 {_format_cost(cost)}"

        snap = self._make_undo_snapshot(player, f"升級主科技→{TECH_CONFIG[next_lv]['name']}")
        self._pay_cost(player, cost)
        player.tech_level = next_lv
        player.tech_upgraded_this_round = True
        self._add_log(f"{player.name} 主科技突破至【{TECH_CONFIG[next_lv]['name']}】！")
        self._commit_undo_snapshot(snap)
        return True, f"成功升級至主科技（{_level_tier_label(next_lv)}）"

    def upgrade_spec_tech(self, player_id: int, btype: str) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        if btype not in SPEC_TECH_CONFIG:
            return False, "未知的專精科技路線"

        cur_lv = player.spec_tech.get(btype, 0)
        if cur_lv >= 3:
            return False, f"{SPEC_TECH_CONFIG[btype]['title']}已達最高階（金級）"

        next_lv = cur_lv + 1
        max_spec = TECH_CONFIG[player.tech_level]["max_spec_level"]
        if next_lv > max_spec:
            return False, f"受限於主科技階級！需先將主科技升至{_level_tier_label(next_lv)}才可研發{_spec_tier_label(next_lv)}專精"

        lv_cfg = SPEC_TECH_CONFIG[btype]["levels"][next_lv]
        cost = lv_cfg["cost"]
        if not self._can_afford(player, cost):
            return False, f"資源不足！研發【{lv_cfg['name']}】需要 {_format_cost(cost)}"

        snap = self._make_undo_snapshot(player, f"研發{SPEC_TECH_CONFIG[btype]['title']}·{lv_cfg['name']}")
        self._pay_cost(player, cost)
        player.spec_tech[btype] = next_lv

        self._add_log(
            f"{player.name} 研發【{SPEC_TECH_CONFIG[btype]['title']}·{_spec_tier_label(next_lv)}：{lv_cfg['name']}】"
        )
        self._commit_undo_snapshot(snap)
        return True, f"{SPEC_TECH_CONFIG[btype]['title']}已升至{_spec_tier_label(next_lv)}"

    # ------------------------------------------------------------------
    # 打牌（嚴格三屬性應對卡 & 卡牌綁定超頻）
    # ------------------------------------------------------------------
    def _apply_free_upgrades(self, player: Player, count: int, target_type: str = "any") -> str:
        if target_type in BUILDING_CONFIG:
            upgradables = [
                b for b in player.buildings
                if b["type"] == target_type and b["level"] < BUILDING_CONFIG[b["type"]]["max_level"]
            ]
        else:
            upgradables = [
                b for b in player.buildings
                if b["level"] < BUILDING_CONFIG[b["type"]]["max_level"]
            ]

        if not upgradables:
            return ""

        type_pri = {"factory": 0, "farm": 1, "generator": 2}
        upgradables.sort(key=lambda b: (b["level"], type_pri.get(b["type"], 9)))
        names = []
        for b in upgradables[:count]:
            b["level"] += 1
            names.append(f"{BUILDING_CONFIG[b['type']]['name']}→{_level_tier_label(b['level'])}")
        return "、".join(names)

    def play_card(self, player_id: int, hand_index: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        if hand_index < 0 or hand_index >= len(player.hand):
            return False, "無效的手牌索引"

        card = player.hand[hand_index]
        ctype = card["card_type"]

        # 1. 應對卡（嚴格要求同屬性）
        if ctype == "counter":
            if player.counter_played is not None:
                return False, "本回合已經打出過應對卡了"
            if self.current_event is None:
                return False, "目前沒有可防禦的事件"
            ev_attr = self.current_event["attr"]
            if card["attr"] != ev_attr:
                return False, f"屬性不符！本回合為【{ATTR_LABELS[ev_attr]}】事件，只能打出同屬性應對卡。"

            snap = self._make_undo_snapshot(player, f"打出【{card['name']}】")
            played = player.hand.pop(hand_index)
            player.counter_played = played

            bm = played.get("bonus_money", 0)
            if (
                "high_tier_insurance_money" in played
                and self.current_event["tier"] in ("silver", "gold")
            ):
                bm = played["high_tier_insurance_money"]

            bf = played.get("bonus_food", 0)
            bp = played.get("bonus_power", 0)
            player.money += bm
            player.food += bf
            player.power += bp

            if played.get("grant_disaster_monopoly") and "disaster_monopoly" not in player.round_buffs:
                player.round_buffs.append("disaster_monopoly")
            if played.get("grant_living_discount"):
                player.living_discount += int(played["grant_living_discount"])
            if played.get("free_upgrades"):
                up_text = self._apply_free_upgrades(player, int(played["free_upgrades"]), "any")
                if up_text:
                    self._add_log(f"{player.name} 透過【{played['name']}】免費升級：{up_text}")

            self._add_log(f"{player.name} 打出應對卡【{played['name']}】防禦【{self.current_event['name']}】")
            self._commit_undo_snapshot(snap)
            return True, f"已部署應對卡【{played['name']}】"

        # 2. 增益卡 = 啟動對應建築本回合超頻
        if ctype == "buff":
            if player.overclock_card is not None:
                return False, "本回合已啟動過超頻卡（每回合限用 1 張超頻增益卡）"
            target_type = card["target_type"]
            if player.count_buildings(target_type) == 0:
                return False, f"尚未擁有{BUILDING_CONFIG[target_type]['name']}，無法啟動此超頻卡"

            snap = self._make_undo_snapshot(player, f"打出【{card['name']}】")
            played = player.hand.pop(hand_index)
            bonus = played.get("bonus", {})

            # 先暫時套用資源與超頻卡，透過 preview_settlement 驗證是否夠資源支撐運作
            prev_m, prev_f, prev_p = player.money, player.food, player.power
            player.money += bonus.get("money", 0)
            player.food += bonus.get("food", 0)
            player.power += bonus.get("power", 0)
            player.overclock_card = played

            pv = self.preview_settlement(player, self.players)
            insufficient = (
                pv["final_money"] < 0
                or (target_type == "factory" and (pv["blackout"] or pv["final_food"] < 0))
            )
            if insufficient:
                player.money, player.food, player.power = prev_m, prev_f, prev_p
                player.overclock_card = None
                player.hand.insert(hand_index, played)
                return False, "資源不足以支撐此超頻卡的運作消耗（將跳電或透支），無法啟動！"

            up_msg = ""
            if bonus.get("free_upgrades"):
                up_text = self._apply_free_upgrades(
                    player, int(bonus["free_upgrades"]), bonus.get("upgrade_target", "any")
                )
                if up_text:
                    up_msg = f"（免費升級：{up_text}）"

            self._add_log(
                f"{player.name} 啟動【{played['name']}】超頻所有{BUILDING_CONFIG[target_type]['name']}{up_msg}"
            )
            self._commit_undo_snapshot(snap)
            return True, f"已啟動【{played['name']}】超頻{up_msg}"

        return False, "不支援的卡牌類型"

    # ------------------------------------------------------------------
    # 結算計算（無副作用，可供即時預覽與正式結算共用）
    # ------------------------------------------------------------------
    def _get_oc(self, player: Player, btype: str) -> Dict[str, Any]:
        """回傳該類建築本回合的超頻狀態。

        mode = "flat"：鐵/銅級固定加成（flat_out 加在該類建築總產出、flat_upkeep 為額外固定消耗）
        mode = "mult"：銀/金級倍率加成（每座產出 × mult、維持消耗 × up_mult 再減 reduction）
        """
        info: Dict[str, Any] = {
            "active": False,
            "mode": None,
            "mult": 1.0,
            "up_mult": 1.0,
            "reduction": 0,
            "flat_out": 0,
            "flat_upkeep": {},
        }
        oc = player.overclock_card
        if not oc or oc.get("target_type") != btype:
            return info

        tech = TECH_CONFIG[player.tech_level]
        fac_spec = player.spec_tech.get("factory", 0)
        gen_spec = player.spec_tech.get("generator", 0)
        info["active"] = True

        if oc.get("oc_mode") == "flat":
            info["mode"] = "flat"
            flat_out = int(oc.get("flat_out", 0))
            if btype == "factory" and fac_spec >= 2:
                flat_out += 2
            info["flat_out"] = flat_out
            info["flat_upkeep"] = dict(oc.get("flat_upkeep", {}))
            return info

        info["mode"] = "mult"
        out_mult = oc["oc_mult"] + tech["overclock_bonus_mult"]
        if btype == "factory":
            if fac_spec >= 2:
                out_mult += 0.15
            if fac_spec >= 3:
                out_mult += 0.15

        up_mult = oc["upkeep_mult"]
        if up_mult > 0.0:
            if btype == "factory" and fac_spec >= 3:
                up_mult = 1.0
            elif gen_spec >= 3:
                up_mult = min(up_mult, 1.25)

        reduction = tech["overclock_upkeep_reduction"]
        if btype == "factory" and fac_spec >= 2:
            reduction += 1

        info["mult"] = out_mult
        info["up_mult"] = up_mult
        info["reduction"] = reduction
        return info

    def _compute_raw_non_factory_outputs(self, player: Player) -> Tuple[int, int]:
        farm_spec = player.spec_tech.get("farm", 0)
        gen_spec = player.spec_tech.get("generator", 0)
        all_bonus = 1 if gen_spec >= 3 else 0

        farm_oc = self._get_oc(player, "farm")
        gen_oc = self._get_oc(player, "generator")

        food_out = 0
        power_out = 0
        for b in player.buildings:
            bt = b["type"]
            lv = b["level"]
            if bt == "farm":
                base_f = BUILDING_CONFIG["farm"]["output"][lv]["food"] + all_bonus + (1 if farm_spec >= 1 else 0)
                if farm_oc["mode"] == "mult":
                    base_f = math.ceil(base_f * farm_oc["mult"])
                food_out += base_f
            elif bt == "generator":
                base_p = BUILDING_CONFIG["generator"]["output"][lv]["power"] + all_bonus + (1 if gen_spec >= 1 else 0)
                if gen_oc["mode"] == "mult":
                    base_p = math.ceil(base_p * gen_oc["mult"])
                power_out += base_p

        if farm_oc["mode"] == "flat" and player.count_buildings("farm") > 0:
            food_out += farm_oc["flat_out"]
        if gen_oc["mode"] == "flat" and player.count_buildings("generator") > 0:
            power_out += gen_oc["flat_out"]

        return food_out, power_out

    def estimate_buff_gain(self, player: Player, card: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """（供 AI 使用）試算若本回合打出此增益卡，結算資源相對於不超頻的變化量。無副作用。"""
        if card.get("card_type") != "buff" or player.count_buildings(card["target_type"]) == 0:
            return None
        saved = player.overclock_card
        player.overclock_card = None
        base = self.preview_settlement(player, self.players)
        player.overclock_card = card
        pv = self.preview_settlement(player, self.players)
        player.overclock_card = saved
        bonus = card.get("bonus", {})
        return {
            "money": pv["final_money"] - base["final_money"] + bonus.get("money", 0),
            "food": pv["final_food"] - base["final_food"] + bonus.get("food", 0),
            "power": pv["final_power"] - base["final_power"] + bonus.get("power", 0),
            "safe": not pv["will_eliminate"] and not pv["blackout"] and pv["final_money"] >= 0,
        }

    def _compute_event_impact(self, player: Player, all_players: List[Player]) -> Dict[str, Any]:
        ev = self.current_event
        if not ev:
            return {
                "money": 0,
                "food": 0,
                "power": 0,
                "living_food_extra": 0,
                "factory_output_pct": 0.0,
                "farm_output_pct": 0.0,
                "gen_output_pct": 0.0,
                "mitigation_pct": 0,
                "competitive_status": None,
                "note": "無事件",
            }

        eff = ev["effect"]
        event_rank = TIER_ORDER[ev["tier"]]

        damage_scale = 1.0
        if player.counter_played and player.counter_played["attr"] == ev["attr"]:
            counter_rank = TIER_ORDER[player.counter_played["tier"]]
            diff = counter_rank - event_rank
            if diff >= 0:
                damage_scale = 0.0
            elif diff == -1:
                damage_scale = 0.5
            elif diff == -2:
                damage_scale = 0.8
            else:
                damage_scale = 0.9

        mitigation_pct = int(round((1.0 - damage_scale) * 100))

        def scale_neg(val: int) -> int:
            if val >= 0 or damage_scale == 0.0:
                return 0 if val < 0 else val
            return -math.ceil(abs(val) * damage_scale)

        def scale_pct(pct: float) -> float:
            if pct >= 0 or damage_scale == 0.0:
                return 0.0
            return round(pct * damage_scale, 4)

        m_delta = 0
        f_delta = 0
        p_delta = 0
        living_extra = 0
        fac_pct = 0.0
        farm_pct = 0.0
        gen_pct = 0.0
        comp_status: Optional[str] = None
        notes = []

        if ev.get("competitive"):
            alive = [p for p in all_players if not p.eliminated]
            metric_name = eff.get("compete_metric", "power")

            def score_of(p: Player) -> Tuple[int, ...]:
                _, gen_p = self._compute_raw_non_factory_outputs(p)
                total_p = p.power + gen_p
                if metric_name == "tech_then_power":
                    return (p.tech_level, total_p)
                return (total_p,)

            scores = {p.id: score_of(p) for p in alive}
            if len(alive) >= 2 and len(set(scores.values())) > 1:
                max_s = max(scores.values())
                min_s = min(scores.values())
                my_s = scores[player.id]
                if my_s == max_s:
                    comp_status = "leading"
                    wb = eff.get("winner_bonus", {})
                    m_delta += wb.get("money", 0)
                    f_delta += wb.get("food", 0)
                    p_delta += wb.get("power", 0)
                    notes.append("競爭領先獲得獎勵")
                elif my_s == min_s and "loser_penalty" in eff:
                    comp_status = "losing"
                    pen = eff["loser_penalty"]
                    m_delta += scale_neg(pen.get("money", 0))
                    f_delta += scale_neg(pen.get("food", 0))
                    p_delta += scale_neg(pen.get("power", 0))
                    fac_pct += scale_pct(pen.get("factory_output_pct", 0.0))
                    farm_pct += scale_pct(pen.get("farm_output_pct", 0.0))
                    gen_pct += scale_pct(pen.get("gen_output_pct", 0.0))
                    notes.append("競爭墊底承受懲罰")
                else:
                    comp_status = "neutral"
                    notes.append("競爭排名居中（無獎懲）")
            else:
                comp_status = "neutral"
                notes.append("各方數值相同（平手無獎懲）")
        else:
            m_delta += scale_neg(eff.get("money_delta", 0))
            f_delta += scale_neg(eff.get("food_delta", 0))
            p_delta += scale_neg(eff.get("power_delta", 0))
            fac_pct += scale_pct(eff.get("factory_output_pct", 0.0))
            farm_pct += scale_pct(eff.get("farm_output_pct", 0.0))
            gen_pct += scale_pct(eff.get("gen_output_pct", 0.0))

            if "living_food_extra" in eff:
                raw_ex = eff["living_food_extra"]
                living_extra += math.ceil(raw_ex * damage_scale) if damage_scale > 0 else 0

            if "money_pct_penalty" in eff:
                raw_tax = max(
                    eff.get("min_money_penalty", 0),
                    math.ceil(player.money * eff["money_pct_penalty"]),
                )
                m_delta += scale_neg(-raw_tax)

            if "per_factory_tax" in eff:
                fac_cnt = player.count_buildings("factory")
                m_delta += scale_neg(-(fac_cnt * eff["per_factory_tax"]))

        if damage_scale == 0.0 and player.counter_played:
            notes.append("應對卡完全免疫負面效果")
        elif damage_scale < 1.0 and player.counter_played:
            notes.append(f"應對卡減傷 {mitigation_pct}%")

        return {
            "money": m_delta,
            "food": f_delta,
            "power": p_delta,
            "living_food_extra": living_extra,
            "factory_output_pct": fac_pct,
            "farm_output_pct": farm_pct,
            "gen_output_pct": gen_pct,
            "mitigation_pct": mitigation_pct,
            "competitive_status": comp_status,
            "note": "；".join(notes) if notes else ev["description"],
        }

    def preview_settlement(self, player: Player, all_players: Optional[List[Player]] = None) -> Dict[str, Any]:
        if all_players is None:
            all_players = self.players

        fac_spec = player.spec_tech.get("factory", 0)
        farm_spec = player.spec_tech.get("farm", 0)
        gen_spec = player.spec_tech.get("generator", 0)
        all_bonus = 1 if gen_spec >= 3 else 0

        def scale_oc_upkeep(base_val: int, up_mult: float, reduction: int) -> int:
            if up_mult <= 0.0 or base_val <= 0:
                return 0
            return max(1, math.ceil(base_val * up_mult) - reduction)

        # 1. 事件影響與農田/發電產出
        ev_impact = self._compute_event_impact(player, all_players)
        raw_farm_food, raw_gen_power = self._compute_raw_non_factory_outputs(player)

        farm_food_out = max(0, math.floor(raw_farm_food * (1.0 + ev_impact["farm_output_pct"])))
        gen_power_out = max(0, math.floor(raw_gen_power * (1.0 + ev_impact["gen_output_pct"])))

        # 2. 農田與發電機維持費與逐棟明細
        farm_oc = self._get_oc(player, "farm")
        gen_oc = self._get_oc(player, "generator")

        farm_details: List[Dict[str, Any]] = []
        gen_details: List[Dict[str, Any]] = []
        non_factory_money_upkeep = 0
        for b in player.buildings:
            bt = b["type"]
            lv = b["level"]
            if bt == "farm":
                base_f = BUILDING_CONFIG["farm"]["output"][lv]["food"] + all_bonus + (1 if farm_spec >= 1 else 0)
                if farm_oc["mode"] == "mult":
                    base_f = math.ceil(base_f * farm_oc["mult"])
                farm_details.append({
                    "id": b["id"],
                    "type": "farm",
                    "level": lv,
                    "name": BUILDING_CONFIG["farm"]["name"],
                    "res": "food",
                    "amount": base_f,
                    "overclocked": farm_oc["mode"] != "none",
                    "blackout": False,
                })
                up_m = BUILDING_CONFIG["farm"]["upkeep"][lv]["money"]
                if farm_spec >= 2:
                    up_m = max(0, up_m - 1)
                if farm_oc["mode"] == "mult":
                    up_m = scale_oc_upkeep(up_m, farm_oc["up_mult"], farm_oc["reduction"])
                non_factory_money_upkeep += up_m
            elif bt == "generator":
                base_p = BUILDING_CONFIG["generator"]["output"][lv]["power"] + all_bonus + (1 if gen_spec >= 1 else 0)
                if gen_oc["mode"] == "mult":
                    base_p = math.ceil(base_p * gen_oc["mult"])
                gen_details.append({
                    "id": b["id"],
                    "type": "generator",
                    "level": lv,
                    "name": BUILDING_CONFIG["generator"]["name"],
                    "res": "power",
                    "amount": base_p,
                    "overclocked": gen_oc["mode"] != "none",
                    "blackout": False,
                })
                up_m = BUILDING_CONFIG["generator"]["upkeep"][lv]["money"]
                if gen_oc["mode"] == "mult":
                    up_m = scale_oc_upkeep(up_m, gen_oc["up_mult"], gen_oc["reduction"])
                non_factory_money_upkeep += up_m
        if farm_oc["mode"] == "flat":
            non_factory_money_upkeep += farm_oc["flat_upkeep"].get("money", 0)
        if gen_oc["mode"] == "flat":
            non_factory_money_upkeep += gen_oc["flat_upkeep"].get("money", 0)

        # 3. 工廠產出、消耗與跳電判定
        fac = self._get_oc(player, "factory")
        monopoly = "disaster_monopoly" in player.round_buffs

        factory_details: List[Dict[str, Any]] = []
        factory_money_out = 0
        factory_food_upkeep = 0
        factory_power_upkeep = 0

        for b in player.buildings:
            if b["type"] == "factory":
                lv = b["level"]
                out_m = BUILDING_CONFIG["factory"]["output"][lv]["money"] + all_bonus + (1 if fac_spec >= 1 else 0)
                up_f = BUILDING_CONFIG["factory"]["upkeep"][lv]["food"]
                up_p = BUILDING_CONFIG["factory"]["upkeep"][lv]["power"]

                if fac["mode"] == "mult":
                    out_m = math.ceil(out_m * fac["mult"])
                    up_f = scale_oc_upkeep(up_f, fac["up_mult"], fac["reduction"])
                    up_p = scale_oc_upkeep(up_p, fac["up_mult"], fac["reduction"])

                factory_details.append({
                    "id": b["id"],
                    "type": "factory",
                    "level": lv,
                    "name": BUILDING_CONFIG["factory"]["name"],
                    "res": "money",
                    "amount": out_m,
                    "overclocked": fac["mode"] != "none",
                    "blackout": False,
                })
                factory_money_out += out_m
                factory_food_upkeep += up_f
                factory_power_upkeep += up_p

        if fac["mode"] == "flat" and player.count_buildings("factory") > 0:
            factory_money_out += fac["flat_out"]
            factory_food_upkeep += fac["flat_upkeep"].get("food", 0)
            factory_power_upkeep += fac["flat_upkeep"].get("power", 0)

        if monopoly:
            factory_money_out = math.ceil(factory_money_out * 1.25)

        if ev_impact["factory_output_pct"] < 0:
            factory_money_out = max(0, math.floor(factory_money_out * (1.0 + ev_impact["factory_output_pct"])))

        available_power_for_factories = player.power + gen_power_out + ev_impact["power"]
        blackout = factory_power_upkeep > 0 and available_power_for_factories < factory_power_upkeep
        if blackout:
            factory_money_out = 0
            factory_food_upkeep = 0
            factory_power_upkeep = 0

        # 逐棟產出明細對齊（確保農田/發電/工廠逐卡加總 + 固定超頻精準等於最終群組產出）
        def _align_group_outputs(
            items: List[Dict[str, Any]],
            flat_val: int,
            target_total: int,
            is_blackout: bool = False,
        ) -> int:
            if is_blackout:
                for it in items:
                    it["amount"] = 0
                    it["blackout"] = True
                return 0
            raw_sum = sum(int(it["amount"]) for it in items) + int(flat_val)
            if raw_sum == target_total:
                return int(flat_val)
            if raw_sum <= 0 or target_total <= 0:
                for it in items:
                    it["amount"] = 0
                return 0
            ratio = target_total / raw_sum
            scaled_items = [max(0, math.floor(int(it["amount"]) * ratio)) for it in items]
            scaled_flat = max(0, math.floor(int(flat_val) * ratio)) if flat_val > 0 else 0
            rem = target_total - (sum(scaled_items) + scaled_flat)
            if rem > 0:
                if scaled_items:
                    # 優先補回誤差至最後一棟（或可逐棟平均補 1）
                    for i in range(rem):
                        scaled_items[len(scaled_items) - 1 - (i % len(scaled_items))] += 1
                elif flat_val > 0:
                    scaled_flat += rem
            elif rem < 0:
                need = -rem
                for idx in range(len(scaled_items) - 1, -1, -1):
                    if need <= 0:
                        break
                    take = min(scaled_items[idx], need)
                    scaled_items[idx] -= take
                    need -= take
                if need > 0 and scaled_flat > 0:
                    scaled_flat = max(0, scaled_flat - need)
            for it, val in zip(items, scaled_items):
                it["amount"] = val
            return scaled_flat

        farm_flat_raw = farm_oc["flat_out"] if (farm_oc["mode"] == "flat" and farm_details) else 0
        gen_flat_raw = gen_oc["flat_out"] if (gen_oc["mode"] == "flat" and gen_details) else 0
        fac_flat_raw = fac["flat_out"] if (fac["mode"] == "flat" and factory_details) else 0

        farm_flat_eff = _align_group_outputs(farm_details, farm_flat_raw, farm_food_out, False)
        gen_flat_eff = _align_group_outputs(gen_details, gen_flat_raw, gen_power_out, False)
        fac_flat_eff = _align_group_outputs(factory_details, fac_flat_raw, factory_money_out, blackout)
        building_details = farm_details + gen_details + factory_details

        overclock_info: Optional[Dict[str, Any]] = None
        if player.overclock_card:
            oc_card = player.overclock_card
            tt = oc_card.get("target_type", "factory")
            oc_state = {"farm": farm_oc, "generator": gen_oc, "factory": fac}.get(tt, fac)
            eff_flat = {"farm": farm_flat_eff, "generator": gen_flat_eff, "factory": fac_flat_eff}.get(tt, 0)
            res_map = {"farm": "food", "generator": "power", "factory": "money"}
            overclock_info = {
                "id": oc_card.get("id", ""),
                "name": oc_card.get("name", ""),
                "tier": oc_card.get("tier", "iron"),
                "target_type": tt,
                "oc_mode": oc_state.get("mode", "none"),
                "mult": oc_state.get("mult", 1.0),
                "flat_out": eff_flat,
                "res": res_map.get(tt, "money"),
            }

        counter_info: Optional[Dict[str, Any]] = None
        if player.counter_played:
            ct = player.counter_played
            counter_info = {
                "id": ct.get("id", ""),
                "name": ct.get("name", ""),
                "tier": ct.get("tier", "iron"),
                "attr": ct.get("attr", "money"),
            }

        event_info: Optional[Dict[str, Any]] = None
        if self.current_event:
            ev = self.current_event
            event_info = {
                "id": ev.get("id", ""),
                "name": ev.get("name", ""),
                "tier": ev.get("tier", "iron"),
                "attr": ev.get("attr", "money"),
                "competitive": bool(ev.get("competitive", False)),
            }

        # 4. 生活消耗（依難度微調與封頂，生技專精 -1，方舟基因種子庫額外減免）
        dcfg = self.get_difficulty_cfg()
        raw_living = LIVING_FOOD_BY_ROUND.get(self.round, 4) + int(dcfg.get("living_food_delta", 0))
        base_living_food = min(int(dcfg.get("living_food_cap", 6)), raw_living)
        if farm_spec >= 2:
            base_living_food = max(1, base_living_food - 1)
        base_living_food = max(1, base_living_food - player.living_discount)
        living_cost = base_living_food + ev_impact["living_food_extra"]

        # 5. 專精變現機制
        power_before_arb = player.power + gen_power_out + ev_impact["power"] - factory_power_upkeep
        arbitrage_money = 0
        arbitrage_power_used = 0
        if gen_spec >= 2 and power_before_arb > 4:
            pairs = min(5, (power_before_arb - 4) // 2)
            arbitrage_power_used = pairs * 2
            arbitrage_money = pairs * 3

        food_before_arb = player.food + farm_food_out - factory_food_upkeep - living_cost + ev_impact["food"]
        food_arbitrage_money = 0
        food_arbitrage_used = 0
        if farm_spec >= 3 and food_before_arb > 5:
            pairs = min(4, (food_before_arb - 5) // 2)
            food_arbitrage_used = pairs * 2
            food_arbitrage_money = pairs * 3

        ai_bonus_money = int(dcfg.get("ai_round_bonus_money", 0)) if player.is_ai else 0
        money_delta = (
            factory_money_out
            - non_factory_money_upkeep
            + ev_impact["money"]
            + arbitrage_money
            + food_arbitrage_money
            + ai_bonus_money
        )
        food_delta = farm_food_out - factory_food_upkeep - living_cost + ev_impact["food"] - food_arbitrage_used
        power_delta = gen_power_out - factory_power_upkeep + ev_impact["power"] - arbitrage_power_used

        final_money = player.money + money_delta
        final_food = player.food + food_delta
        final_power = max(0, player.power + power_delta)

        will_eliminate = final_food <= 0
        warnings: List[str] = []
        if will_eliminate:
            warnings.append("🚨 危險：結算後合成糧食將歸零，若不立即補糧或超頻農田將會淘汰！")
        elif final_food == 1:
            warnings.append("⚠️ 注意：結算後僅剩 1 食物，下回合生活消耗可能上升。")
        if blackout:
            warnings.append("⚡ 跳電警告：電力不足以支撐工廠運作，所有工廠本回合將停工！")
        if final_money < 0:
            warnings.append("💸 資金赤字：結算後金錢將為負值（結算歸零），營運空間將受限。")

        return {
            "round": self.round,
            "start": {
                "money": player.money,
                "food": player.food,
                "power": player.power,
            },
            "end": {
                "money": max(0, final_money),
                "food": max(0, final_food),
                "power": max(0, final_power),
            },
            "building_details": building_details,
            "overclock_info": overclock_info,
            "counter_info": counter_info,
            "event_info": event_info,
            "monopoly": monopoly,
            "factory_money_out": factory_money_out,
            "farm_food_out": farm_food_out,
            "ai_bonus_money": ai_bonus_money,
            "gen_power_out": gen_power_out,
            "non_factory_money_upkeep": non_factory_money_upkeep,
            "factory_food_upkeep": factory_food_upkeep,
            "factory_power_upkeep": factory_power_upkeep,
            "living_cost": living_cost,
            "arbitrage_money": arbitrage_money,
            "arbitrage_power_used": arbitrage_power_used,
            "food_arbitrage_money": food_arbitrage_money,
            "food_arbitrage_used": food_arbitrage_used,
            "event_impact": ev_impact,
            "blackout": blackout,
            "money_delta": money_delta,
            "food_delta": food_delta,
            "power_delta": power_delta,
            "final_money": final_money,
            "final_food": final_food,
            "final_power": final_power,
            "will_eliminate": will_eliminate,
            "warnings": warnings,
        }

    # ------------------------------------------------------------------
    # 結束玩家回合、AI 行動、全場結算與換回合
    # ------------------------------------------------------------------
    def end_player_turn(self, player_id: int) -> Tuple[bool, str]:
        ok, player, err = self._check_active_actor(player_id)
        if not ok or player is None:
            return False, err

        self._clear_turn_history(locked_by_refresh=False)
        self.action_cursor += 1
        if self.action_cursor >= len(self.action_order):
            self._run_ai_actions_and_settle()
        return True, "回合行動完成"

    def _run_ai_actions_and_settle(self) -> None:
        import ai_players

        for p in self.alive_players():
            if p.is_ai:
                ai_players.take_action_turn(self, p)

        self._settle_round()

    def _settle_round(self) -> None:
        alive = self.alive_players()
        summaries = {p.id: self.preview_settlement(p, alive) for p in alive}

        for p in alive:
            s = summaries[p.id]
            p.money = max(0, s["final_money"])
            p.food = max(0, s["final_food"])
            p.power = max(0, s["final_power"])
            p.last_round_summary = s

            gross = max(
                0,
                int(s.get("factory_money_out", 0))
                + int(s.get("arbitrage_money", 0))
                + int(s.get("food_arbitrage_money", 0)),
            )
            p.stats["total_money_earned"] += gross
            p.stats["peak_money"] = max(p.stats["peak_money"], p.money)
            p.stats["best_round_income"] = max(p.stats["best_round_income"], int(s.get("money_delta", 0)))
            if p.counter_played and s.get("event_impact", {}).get("mitigation_pct", 0) > 0:
                p.stats["counters_defended"] += 1
            if p.overclock_card is not None:
                p.stats["overclocks_used"] += 1
            p.stats["cards_bought"] += int(p.shop_buys_this_round)
            if s.get("blackout"):
                p.stats["blackouts"] += 1
            p.money_history.append(p.money)

            p.tech_upgraded_this_round = False
            p.counter_played = None
            p.overclock_card = None
            p.round_buffs = []
            p.living_discount = 0

            oc_note = "｜⚡跳電停工" if s["blackout"] else ""
            if s["will_eliminate"]:
                p.eliminated = True
                p.eliminated_round = self.round
                self._add_log(f"💀 {p.name} 糧食耗盡（第 {self.round} 回合淘汰）！")
            else:
                self._add_log(
                    f"結算｜{p.name}: 金錢 {p.money} ({s['money_delta']:+d}) / 食物 {p.food} ({s['food_delta']:+d}) / 電力 {p.power} ({s['power_delta']:+d}){oc_note}"
                )

        remaining = self.alive_players()
        humans_alive = [p for p in remaining if not p.is_ai]

        if self.round >= MAX_ROUNDS:
            self.phase = "game_over"
            self._add_log(f"=== {MAX_ROUNDS} 回合結束！結算最終財團排名 ===")
            return

        if self.mode == "solo" and len(remaining) == 0:
            self.phase = "game_over"
            self._add_log("=== 單人挑戰失敗（糧食耗盡）===")
            return

        if self.mode == "vs_ai" and len(humans_alive) == 0 and any(not p.is_ai for p in self.players):
            self.phase = "game_over"
            self._add_log("=== 所有人類玩家已淘汰，遊戲結束 ===")
            return

        if len(self.players) > 1 and len(remaining) <= 1:
            self.phase = "game_over"
            self._add_log("=== 僅剩一位存活財團，遊戲提前結束 ===")
            return

        self.round += 1
        self.current_event = copy.deepcopy(self.next_event)
        self.next_event = self._roll_event(
            round_num=self.round + 1,
            exclude_id=self.current_event["id"],
            exclude_gold=(self.current_event["tier"] == "gold"),
        )

        self._add_log(f"=== 第 {self.round}/{MAX_ROUNDS} 回合開始 ===")
        self._add_log(
            f"本回合事件：【{self.current_event['name']}】({TIER_LABELS[self.current_event['tier']]} · {ATTR_LABELS[self.current_event['attr']]})"
        )
        self._add_log(
            f"雷達預告下回合：【{self.next_event['name']}】({TIER_LABELS[self.next_event['tier']]} · {ATTR_LABELS[self.next_event['attr']]})"
        )

        self._prepare_round_shops()
        self._enter_action_phase()

    # ------------------------------------------------------------------
    # 排行榜與狀態序列化
    # ------------------------------------------------------------------
    def get_standings(self) -> List[Dict[str, Any]]:
        ranked = sorted(
            self.players,
            key=lambda p: (
                0 if not p.eliminated else 1,
                -(p.eliminated_round or 0),
                -p.money,
                -p.tech_level,
                -sum(p.spec_tech.values()),
                -len(p.buildings),
            ),
        )
        result = []
        for idx, p in enumerate(ranked, start=1):
            result.append(
                {
                    "rank": idx,
                    "id": p.id,
                    "name": p.name,
                    "is_ai": p.is_ai,
                    "persona": p.persona,
                    "avatar": p.avatar,
                    "money": p.money,
                    "food": p.food,
                    "power": p.power,
                    "tech_level": p.tech_level,
                    "spec_total": sum(p.spec_tech.values()),
                    "building_count": len(p.buildings),
                    "eliminated": p.eliminated,
                    "eliminated_round": p.eliminated_round,
                    "stats": dict(p.stats),
                    "money_history": list(p.money_history),
                }
            )
        return result

    def get_active_player_id(self) -> Optional[int]:
        if self.phase == "action" and self.action_cursor < len(self.action_order):
            return self.action_order[self.action_cursor]
        alive_humans = [p for p in self.players if not p.is_ai and not p.eliminated]
        if alive_humans:
            return alive_humans[0].id
        return self.players[0].id if self.players else None

    def to_dict(self) -> Dict[str, Any]:
        active_id = self.get_active_player_id()
        active_player = self.get_player(active_id) if active_id is not None else None
        preview = (
            self.preview_settlement(active_player, self.players)
            if active_player is not None and not active_player.eliminated and self.phase != "idle"
            else None
        )

        shop_view = None
        if active_player is not None:
            slots = []
            for idx, slot in enumerate(active_player.shop_cards):
                price = self.get_shop_card_price(active_player, slot["card"])
                can_buy = (
                    self.phase == "action"
                    and not slot["sold"]
                    and active_player.money >= price
                )
                slots.append(
                    {
                        "index": idx,
                        "zone": slot.get("zone", self._zone_of(slot["card"])),
                        "card": copy.deepcopy(slot["card"]),
                        "sold": slot["sold"],
                        "price": price,
                        "can_buy": can_buy,
                    }
                )
            refresh_cost = self.get_refresh_cost(active_player)
            shop_view = {
                "cards": slots,
                "counter_cards": [s for s in slots if s["zone"] == "counter"],
                "buff_cards": [s for s in slots if s["zone"] == "buff"],
                "buys_this_round": active_player.shop_buys_this_round,
                "counter_buys": active_player.shop_counter_buys,
                "buff_buys": active_player.shop_buff_buys,
                "counter_surge": active_player.shop_counter_buys * self.get_zone_surge_step("counter"),
                "buff_surge": active_player.shop_buff_buys * self.get_zone_surge_step("buff"),
                "surge_step": {
                    "counter": self.get_zone_surge_step("counter"),
                    "buff": self.get_zone_surge_step("buff"),
                },
                "counter_inflation": round(self.get_inflation_mult("counter"), 2),
                "buff_inflation": round(self.get_inflation_mult("buff"), 2),
                "discount": active_player.shop_discount if active_player.shop_buys_this_round == 0 else 0,
                "refresh_cost": refresh_cost,
                "refreshes": active_player.shop_refreshes_this_round,
                "can_refresh": self.phase == "action" and active_player.money >= refresh_cost,
            }

        build_costs = (
            {bt: self.get_build_cost(active_player, bt) for bt in BUILDING_CONFIG}
            if active_player is not None
            else {}
        )

        can_undo = (
            self.phase == "action"
            and active_player is not None
            and bool(self._undo_stack)
            and self._undo_stack[-1]["player_id"] == active_player.id
        )
        can_redo = (
            self.phase == "action"
            and active_player is not None
            and bool(self._redo_stack)
            and self._redo_stack[-1]["player_id"] == active_player.id
        )
        history_view = {
            "can_undo": can_undo,
            "can_redo": can_redo,
            "undo_count": len(self._undo_stack) if can_undo else 0,
            "redo_count": len(self._redo_stack) if can_redo else 0,
            "last_undo_label": self._undo_stack[-1]["label"] if can_undo else None,
            "last_redo_label": self._redo_stack[-1]["label"] if can_redo else None,
            "locked_by_refresh": bool(self._history_locked_by_refresh and self.phase == "action"),
        }

        return {
            "mode": self.mode,
            "difficulty": self.difficulty,
            "difficulty_meta": self.get_difficulty_cfg(),
            "round": self.round,
            "max_rounds": MAX_ROUNDS,
            "phase": self.phase,
            "active_player_id": active_id,
            "players": [p.to_dict() for p in self.players],
            "active_player": active_player.to_dict() if active_player else None,
            "preview": preview,
            "current_event": copy.deepcopy(self.current_event),
            "next_event": copy.deepcopy(self.next_event),
            "shop": shop_view,
            "history": history_view,
            "standings": self.get_standings(),
            "logs": list(self.logs),
            "build_costs": build_costs,
            "config": {
                "buildings": BUILDING_CONFIG,
                "tech": TECH_CONFIG,
                "spec_tech": SPEC_TECH_CONFIG,
                "difficulties": DIFFICULTY_CONFIG,
                "tier_labels": TIER_LABELS,
                "attr_labels": ATTR_LABELS,
                "living_food_by_round": LIVING_FOOD_BY_ROUND,
                "shop_surge_step": SHOP_SURGE_STEP,
            },
        }
