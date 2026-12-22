"""
NEON GRID：超頻大亨 - AI 財團決策模組 (v7.0)
--------------------------------------------
支援三屬性特攻應對卡、固定/倍率超頻增益卡、分區 3+3 商店（應對區首刷免費、增益區不刷新）：
1. conserv_agri    (綠洲生技)：穩健種田派，優先生技專精，善用食物系應對與農田超頻。
2. hyper_overclock (紅星重工)：激進超頻派，優先工業專精，積極採購工廠超頻卡爆發印鈔。
3. tech_energy     (量子電網)：科技能源派，搶升主科技與能源專精，善用餘電套利與金卡資源。
4. balanced        (泰坦資本)：均衡財團，三線平衡推進並依雷達預告提前儲備各屬性應對卡。
5. factory_spammer (無腦工廠)：僅供 balance_sim.py 驗證用，無腦猛蓋工廠、無視糧電與事件。
"""

from __future__ import annotations

import copy
from typing import TYPE_CHECKING, Any, Dict

from cards_data import BUILDING_CONFIG, MAX_ROUNDS, SPEC_TECH_CONFIG, TECH_CONFIG, TIER_ORDER

if TYPE_CHECKING:
    from game_engine import GameEngine, Player


def _max_building_lv_for(player: "Player", btype: str) -> int:
    spec_lv = player.spec_tech.get(btype, 0)
    return min(BUILDING_CONFIG[btype]["max_level"], 1 + spec_lv)


def _in_saving_mode(engine: "GameEngine", player: "Player", price: int) -> bool:
    """工廠還沒蓋到 2 座（前中期）時，買卡後若存不到下一座工廠的錢，就進入存錢模式。"""
    if engine.round > 10:
        return False
    fac_cnt = player.count_buildings("factory")
    if fac_cnt >= 3:
        return False
    reserve = engine.get_build_cost(player, "factory").get("money", 0)
    return player.money - price < reserve


def _final_round_counter_value(engine: "GameEngine", player: "Player", card: Dict[str, Any]) -> float:
    """最終回合：應對卡只有在能實際保住金錢（或避免淘汰）時才有價值。"""
    ev = engine.current_event
    if not ev or card["attr"] != ev["attr"] or player.counter_played is not None:
        return -10.0
    if any(c["card_type"] == "counter" and c["attr"] == ev["attr"] and TIER_ORDER[c["tier"]] >= TIER_ORDER[card["tier"]] for c in player.hand):
        return -10.0
    base = engine.preview_settlement(player, engine.players)
    player.counter_played = card
    pv = engine.preview_settlement(player, engine.players)
    player.counter_played = None
    value = (pv["final_money"] - base["final_money"]) + card.get("bonus_money", 0)
    if base["will_eliminate"] and not pv["will_eliminate"]:
        value += 50.0
    return float(value)


def _score_shop_card(engine: "GameEngine", player: "Player", card: Dict[str, Any], price: int) -> float:
    tier_rank = TIER_ORDER[card["tier"]]
    persona = player.persona
    final_round = engine.round >= MAX_ROUNDS

    if persona == "factory_spammer":
        if card["card_type"] == "buff" and card["target_type"] == "factory":
            return 15.0 + tier_rank * 4.0 - price
        return -10.0

    cur_ev = engine.current_event or {}
    nxt_ev = engine.next_event or {}
    cur_attr = cur_ev.get("attr")
    nxt_attr = nxt_ev.get("attr")

    if card["card_type"] == "counter":
        if final_round:
            return _final_round_counter_value(engine, player, card) - price

        cattr = card["attr"]
        same_attr_cnt = sum(1 for c in player.hand if c["card_type"] == "counter" and c["attr"] == cattr)
        if same_attr_cnt >= 2:
            return -5.0  # 同屬性已囤 2 張以上不急著買

        urgent = (
            same_attr_cnt == 0
            and (
                (cattr == cur_attr and TIER_ORDER.get(cur_ev.get("tier", "iron"), 1) >= 2)
                or (cattr == nxt_attr and TIER_ORDER.get(nxt_ev.get("tier", "iron"), 1) >= 3)
            )
        )
        if not urgent and _in_saving_mode(engine, player, price):
            return -5.0

        value = tier_rank * 3.2
        if cattr == cur_attr:
            value += 4.5 + TIER_ORDER.get(cur_ev.get("tier", "iron"), 1) * 1.8
        if cattr == nxt_attr:
            value += 4.0 + TIER_ORDER.get(nxt_ev.get("tier", "iron"), 1) * 2.0
        if same_attr_cnt == 0:
            value += 2.0  # 備一張防身
        if persona == "conserv_agri":
            value += 1.5
        return value - price * 1.1

    # 超頻增益卡評分：直接用引擎試算本回合打出的實際收益（固定型/倍率型皆準確）
    target = card["target_type"]
    if player.count_buildings(target) == 0:
        return -10.0

    est = engine.estimate_buff_gain(player, card)
    if est is None:
        return -10.0

    if final_round:
        # 最終回合只有金錢算分：已啟動過超頻或不划算就不買
        if player.overclock_card is not None or not est["safe"]:
            return -10.0
        if any(c["card_type"] == "buff" and (engine.estimate_buff_gain(player, c) or {}).get("money", 0) >= est["money"] for c in player.hand):
            return -10.0
        return est["money"] - price

    existing_same = sum(1 for c in player.hand if c["card_type"] == "buff" and c["target_type"] == target)
    if existing_same >= 1 and card["tier"] in ("iron", "bronze"):
        return -5.0
    if existing_same >= 2:
        return -5.0

    rounds_left = MAX_ROUNDS - engine.round
    res_weight = 0.8 if rounds_left >= 3 else 0.4
    value = est["money"] * 1.1 + est["food"] * res_weight + est["power"] * res_weight * 0.8
    # 存錢擴產期：只買「當回合就能回本」的增益卡
    if _in_saving_mode(engine, player, price) and est["money"] < price + 2:
        return -5.0
    if not est["safe"]:
        value *= 0.6
    if card.get("bonus", {}).get("free_upgrades"):
        value += 7.0
    if target == "factory" and persona == "hyper_overclock":
        value += 1.5
    if target == "farm" and persona == "conserv_agri":
        value += 1.0
    if target == "generator" and persona == "tech_energy":
        value += 1.0

    return value - price * 1.25


def _needs_counter_urgently(engine: "GameEngine", player: "Player") -> bool:
    for ev in (engine.current_event, engine.next_event):
        if not ev:
            continue
        if TIER_ORDER.get(ev["tier"], 1) >= 3:
            has_match = any(
                c["card_type"] == "counter" and c["attr"] == ev["attr"] and TIER_ORDER[c["tier"]] >= 2
                for c in player.hand
            )
            if not has_match:
                return True
    return False


def _counter_zone_has_good(engine: "GameEngine", player: "Player") -> bool:
    return any(
        not s["sold"]
        and s["card"]["card_type"] == "counter"
        and _score_shop_card(engine, player, s["card"], engine.get_shop_card_price(player, s["card"])) > 2.0
        for s in player.shop_cards
    )


def _ai_shop_turn(engine: "GameEngine", player: "Player", ai_lv: str = "normal") -> None:
    """AI 在分區商店採購：應對區可用免費刷新找卡，緊急時再付費刷新一次；增益區不可刷新。"""
    if player.persona != "factory_spammer" and engine.round < MAX_ROUNDS:
        # 免費刷新：應對區沒有本回合/下回合用得上的卡就刷
        if engine.get_refresh_cost(player) == 0 and not _counter_zone_has_good(engine, player):
            engine.refresh_shop(player.id)
        # 面對銀/金災變仍沒對應應對卡，允許以 <= $4 的代價再刷一次（新手難度不做付費刷新）
        if (
            ai_lv != "easy"
            and _needs_counter_urgently(engine, player)
            and not _counter_zone_has_good(engine, player)
            and 0 < engine.get_refresh_cost(player) <= 4
            and player.money >= 12
        ):
            engine.refresh_shop(player.id)

    max_buys = 1 if ai_lv == "easy" else 3
    for _ in range(max_buys):
        best_idx = -1
        best_net = 1.0
        for idx, slot in enumerate(player.shop_cards):
            if slot["sold"]:
                continue
            price = engine.get_shop_card_price(player, slot["card"])
            if player.money < price:
                continue
            net = _score_shop_card(engine, player, slot["card"], price)
            if net > best_net:
                best_net = net
                best_idx = idx
        if best_idx == -1:
            break
        engine.buy_shop_card(player.id, best_idx)


def _try_play_counter(engine: "GameEngine", player: "Player") -> None:
    """嚴格尋找同屬性應對卡防禦本回合事件。"""
    if player.counter_played is not None or not engine.current_event:
        return
    if player.persona == "factory_spammer":
        return

    ev = engine.current_event
    ev_attr = ev["attr"]
    ev_rank = TIER_ORDER[ev["tier"]]

    counters = [
        (i, c) for i, c in enumerate(player.hand) if c["card_type"] == "counter" and c["attr"] == ev_attr
    ]
    if not counters:
        return

    base_pv = engine.preview_settlement(player, engine.players)
    ev_imp = base_pv["event_impact"]

    pct_loss = (
        abs(ev_imp["factory_output_pct"]) * 14.0
        + abs(ev_imp["farm_output_pct"]) * 9.0
        + abs(ev_imp["gen_output_pct"]) * 9.0
    )
    damage_value = (
        max(0, -ev_imp["money"])
        + max(0, -ev_imp["food"]) * 2.4
        + max(0, -ev_imp["power"]) * 1.8
        + ev_imp["living_food_extra"] * 2.6
        + pct_loss
    )

    must_defend = base_pv["will_eliminate"] or base_pv["blackout"]
    nxt_same_attr = engine.next_event is not None and engine.next_event["attr"] == ev_attr
    nxt_rank = TIER_ORDER.get(engine.next_event["tier"], 1) if nxt_same_attr else 1

    threshold = 2.5 if player.persona == "conserv_agri" else 3.5
    if nxt_same_attr and nxt_rank > ev_rank and engine.round < MAX_ROUNDS and not must_defend:
        threshold += 2.5

    if not must_defend and damage_value < threshold and engine.round < MAX_ROUNDS:
        return

    counters.sort(key=lambda item: (0 if TIER_ORDER[item[1]["tier"]] >= ev_rank else 1, TIER_ORDER[item[1]["tier"]]))
    best_i, best_card = counters[0]
    if not must_defend and TIER_ORDER[best_card["tier"]] + 2 <= ev_rank and engine.round < MAX_ROUNDS:
        return

    engine.play_card(player.id, best_i)


def _try_tech_upgrade(engine: "GameEngine", player: "Player") -> None:
    if player.tech_upgraded_this_round or player.tech_level >= 4:
        return
    if engine.round >= MAX_ROUNDS:
        return

    next_lv = player.tech_level + 1
    cost = TECH_CONFIG[next_lv]["cost"]
    if not engine._can_afford(player, cost):
        return

    persona = player.persona
    if persona == "factory_spammer":
        if next_lv == 2 and engine.round <= 8:
            engine.upgrade_tech(player.id)
        return

    should_upgrade = False
    if persona == "tech_energy":
        if engine.round <= MAX_ROUNDS - 2:
            should_upgrade = True
    elif next_lv <= 3 and engine.round <= MAX_ROUNDS - 2:
        should_upgrade = True
    elif next_lv == 4 and engine.round <= MAX_ROUNDS - 3 and player.money >= cost.get("money", 0) + 3:
        should_upgrade = True

    if should_upgrade:
        prev_m, prev_f, prev_p, prev_t = player.money, player.food, player.power, player.tech_level
        ok, _ = engine.upgrade_tech(player.id)
        if ok:
            pv = engine.preview_settlement(player, engine.players)
            if pv["blackout"] or pv["will_eliminate"]:
                player.money, player.food, player.power, player.tech_level = prev_m, prev_f, prev_p, prev_t
                player.tech_upgraded_this_round = False


def _try_spec_tech_upgrade(engine: "GameEngine", player: "Player") -> None:
    if engine.round >= MAX_ROUNDS:
        return
    persona = player.persona
    if persona == "factory_spammer":
        if player.spec_tech["factory"] == 0:
            engine.upgrade_spec_tech(player.id, "factory")
        return

    max_spec = TECH_CONFIG[player.tech_level]["max_spec_level"]
    if persona == "hyper_overclock":
        order = ["factory", "generator", "farm"]
    elif persona == "conserv_agri":
        order = ["farm", "factory", "generator"]
    elif persona == "tech_energy":
        order = ["generator", "factory", "farm"]
    else:
        order = sorted(["factory", "farm", "generator"], key=lambda k: player.spec_tech[k])

    for btype in order:
        cur_lv = player.spec_tech[btype]
        if cur_lv >= max_spec or cur_lv >= 3:
            continue
        next_lv = cur_lv + 1
        cost = SPEC_TECH_CONFIG[btype]["levels"][next_lv]["cost"]
        if not engine._can_afford(player, cost):
            continue

        prev_m, prev_f, prev_p = player.money, player.food, player.power
        ok, _ = engine.upgrade_spec_tech(player.id, btype)
        if ok:
            pv = engine.preview_settlement(player, engine.players)
            if pv["blackout"] or pv["will_eliminate"]:
                player.money, player.food, player.power = prev_m, prev_f, prev_p
                player.spec_tech[btype] = cur_lv
            else:
                return


def _upgrade_only(engine: "GameEngine", player: "Player", btype: str) -> bool:
    max_allowed = _max_building_lv_for(player, btype)
    candidates = [b for b in player.buildings if b["type"] == btype and b["level"] < max_allowed]
    candidates.sort(key=lambda b: b["level"])
    for b in candidates:
        ok, _ = engine.upgrade_building(player.id, b["id"])
        if ok:
            return True
    return False


def _build_or_upgrade(engine: "GameEngine", player: "Player", btype: str) -> bool:
    max_allowed = _max_building_lv_for(player, btype)
    upgradables = [b for b in player.buildings if b["type"] == btype and b["level"] < max_allowed]
    cnt = player.count_buildings(btype)

    if cnt < 2:
        cost = engine.get_build_cost(player, btype)
        if engine._can_afford(player, cost):
            ok, _ = engine.build_building(player.id, btype)
            if ok:
                return True

    if upgradables:
        upgradables.sort(key=lambda b: b["level"])
        for b in upgradables:
            ok, _ = engine.upgrade_building(player.id, b["id"])
            if ok:
                return True

    ok, _ = engine.build_building(player.id, btype)
    return ok


def _pick_best_building_action(engine: "GameEngine", player: "Player") -> bool:
    persona = player.persona

    if persona == "factory_spammer":
        if engine.round >= MAX_ROUNDS:
            return False
        return _build_or_upgrade(engine, player, "factory")

    pv = engine.preview_settlement(player, engine.players)
    nxt_ev = engine.next_event or {}
    nxt_eff = nxt_ev.get("effect", {})
    nxt_need_food = (
        nxt_eff.get("food_delta", 0) < 0
        or nxt_eff.get("living_food_extra", 0) > 0
        or nxt_eff.get("farm_output_pct", 0) < 0
    )
    nxt_need_power = nxt_eff.get("power_delta", 0) < 0 or nxt_eff.get("gen_output_pct", 0) < 0

    safe_food_floor = 4 if (engine.round >= 9 or nxt_need_food) else 2
    if pv["will_eliminate"] or pv["final_food"] <= safe_food_floor:
        if _build_or_upgrade(engine, player, "farm"):
            return True

    safe_power_floor = 3 if nxt_need_power else 2
    if pv["blackout"] or pv["final_power"] <= safe_power_floor:
        if _build_or_upgrade(engine, player, "generator"):
            return True

    if engine.round >= MAX_ROUNDS:
        return False
    if engine.round == MAX_ROUNDS - 1:
        return _upgrade_only(engine, player, "factory")

    fac_cnt = player.count_buildings("factory")
    farm_cnt = player.count_buildings("farm")
    gen_cnt = player.count_buildings("generator")
    final_food = pv["final_food"]
    final_power = pv["final_power"]
    food_margin = pv["food_delta"]
    power_margin = pv["power_delta"]

    need_food = final_food < 5 or (food_margin < 0 and final_food < 9)
    need_power = final_power < 4 or (power_margin < 0 and final_power < 8)
    # 資源已明顯過剩時不再擴建農田/發電機（避免高額金錢維持費把現金吃光、囤一堆用不掉的糧電）
    food_rich = final_food >= 12 + engine.round and food_margin >= 0
    power_rich = final_power >= 10 + engine.round and power_margin >= 0

    def _fallback_support() -> bool:
        if not food_rich and (farm_cnt <= gen_cnt or power_rich):
            return _build_or_upgrade(engine, player, "farm")
        if not power_rich:
            return _build_or_upgrade(engine, player, "generator")
        return False

    if persona == "conserv_agri":
        if farm_cnt < 2 and final_food < 6:
            if _build_or_upgrade(engine, player, "farm"):
                return True
        if need_food:
            if _build_or_upgrade(engine, player, "farm"):
                return True
        if need_power:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if final_food >= 3 and final_power >= 3:
            if _build_or_upgrade(engine, player, "factory"):
                return True
        return _fallback_support()

    if persona == "hyper_overclock":
        if gen_cnt < 2 and final_power < 6:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if need_food:
            if _build_or_upgrade(engine, player, "farm"):
                return True
        if need_power:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if final_food >= 3 and final_power >= 3:
            if _upgrade_only(engine, player, "factory") or _build_or_upgrade(engine, player, "factory"):
                return True
        if final_power < 6 and not power_rich:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if final_food < 6 and not food_rich:
            if _build_or_upgrade(engine, player, "farm"):
                return True
        return _build_or_upgrade(engine, player, "factory")

    if persona == "tech_energy":
        if gen_cnt < 2 and final_power < 6:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if need_food:
            if _build_or_upgrade(engine, player, "farm"):
                return True
        if need_power:
            if _build_or_upgrade(engine, player, "generator"):
                return True
        if final_food >= 3 and final_power >= 3:
            if _build_or_upgrade(engine, player, "factory"):
                return True
        if final_food < 5:
            return _build_or_upgrade(engine, player, "farm")
        return _build_or_upgrade(engine, player, "generator") if final_power < 8 else _build_or_upgrade(engine, player, "factory")

    # balanced
    if need_food:
        if _build_or_upgrade(engine, player, "farm"):
            return True
    if need_power:
        if _build_or_upgrade(engine, player, "generator"):
            return True
    if final_food >= 3 and final_power >= 3:
        if _build_or_upgrade(engine, player, "factory"):
            return True
    return _fallback_support()


def _try_play_overclock_card(engine: "GameEngine", player: "Player", ai_lv: str = "normal") -> None:
    """從手牌挑出一張效益最佳且安全（不致餓死或跳電）的超頻增益卡打出。"""
    if player.overclock_card is not None:
        return

    buffs = [(i, c) for i, c in enumerate(player.hand) if c["card_type"] == "buff"]
    if ai_lv == "easy":
        # 新手難度 AI 不發動銀/金倍率超頻爆發
        buffs = [(i, c) for i, c in buffs if c.get("oc_mode") != "mult"]
    if not buffs:
        return

    if player.persona == "factory_spammer":
        for i, c in buffs:
            if c["target_type"] == "factory":
                ok, _ = engine.play_card(player.id, i)
                if ok:
                    return
        return

    base_pv = engine.preview_settlement(player, engine.players)
    best_idx = -1
    best_score = 0.0

    nxt_ev = engine.next_event or {}
    nxt_food_risk = nxt_ev.get("attr") == "food" and TIER_ORDER.get(nxt_ev.get("tier", "iron"), 1) >= 2

    for idx, card in buffs:
        btype = card["target_type"]
        if player.count_buildings(btype) == 0:
            continue

        # 保留完整快照，試算打出此超頻卡的實際結算結果
        snap = (
            player.money,
            player.food,
            player.power,
            copy.deepcopy(player.buildings),
            copy.deepcopy(player.hand),
            copy.deepcopy(player.overclock_card),
            list(engine.logs),
        )
        ok, _ = engine.play_card(player.id, idx)
        if not ok:
            continue

        pv = engine.preview_settlement(player, engine.players)
        # 還原快照，先只記分數
        safe = not pv["will_eliminate"] and not pv["blackout"]
        if engine.round < MAX_ROUNDS and pv["final_food"] <= (2 if nxt_food_risk else 1) and btype != "farm":
            safe = False

        dm = pv["final_money"] - base_pv["final_money"]
        df = pv["final_food"] - base_pv["final_food"]
        dp = pv["final_power"] - base_pv["final_power"]
        up_bonus = 6.0 if card.get("bonus", {}).get("free_upgrades") else 0.0

        score = dm * 1.2 + df * 0.95 + dp * 0.75 + up_bonus
        if engine.round >= MAX_ROUNDS:
            score = float(dm)  # 最終回合只有金錢算分
        if btype == "farm" and base_pv["will_eliminate"]:
            score += 25.0
        if btype == "generator" and base_pv["blackout"]:
            score += 20.0

        (
            player.money,
            player.food,
            player.power,
            player.buildings,
            player.hand,
            player.overclock_card,
            engine.logs,
        ) = snap

        if safe and score > best_score:
            best_score = score
            best_idx = idx

    if best_idx != -1:
        engine.play_card(player.id, best_idx)


def _try_early_factory(engine: "GameEngine", player: "Player") -> None:
    """前中期第一優先：工廠不足 2 座時先蓋工廠（避免 1 座工廠養不起配套建築而永遠卡在 $0）。"""
    if player.persona == "factory_spammer" or engine.round >= MAX_ROUNDS - 1:
        return
    if player.count_buildings("factory") >= 2:
        return
    cost = engine.get_build_cost(player, "factory")
    if not engine._can_afford(player, cost):
        return
    ok, _ = engine.build_building(player.id, "factory")
    if not ok:
        return
    pv = engine.preview_settlement(player, engine.players)
    if pv["will_eliminate"] or pv["blackout"]:
        # 撤銷：資源不足以支撐新工廠運作
        player.buildings.pop()
        player.money += cost.get("money", 0)
        player.food += cost.get("food", 0)
        player.power += cost.get("power", 0)
        if engine.logs:
            engine.logs.pop()


def take_action_turn(engine: "GameEngine", player: "Player") -> None:
    """執行 AI 玩家一整回合的經營階段決策（依難度調整積極度與超頻上限）。"""
    if player.eliminated:
        return

    ai_lv = engine.get_difficulty_cfg().get("ai_level", "normal")

    # 1. 先打出手上可立即防禦本回合事件的應對卡
    _try_play_counter(engine, player)
    if not (ai_lv == "easy" and engine.round <= 2):
        _try_early_factory(engine, player)

    # 2. 確保生存安全下先投資主科技與專精科技
    pv_now = engine.preview_settlement(player, engine.players)
    safe_now = not pv_now["will_eliminate"] and not pv_now["blackout"] and pv_now["final_food"] >= 2

    tech_round_gate = 4 if ai_lv == "easy" else 2
    if player.persona == "tech_energy" or (safe_now and player.tech_level < 4 and engine.round >= tech_round_gate):
        _try_tech_upgrade(engine, player)

    _try_spec_tech_upgrade(engine, player)

    # 3. 擴張與升級建築
    build_loops = 1 if ai_lv == "easy" else (4 if ai_lv == "hard" else 3)
    for _ in range(build_loops):
        if not _pick_best_building_action(engine, player):
            break

    if ai_lv != "easy" and not engine.preview_settlement(player, engine.players)["will_eliminate"]:
        _try_tech_upgrade(engine, player)
        _try_spec_tech_upgrade(engine, player)

    # 4. 用剩餘資金採購當回合／下回合應對卡與高CP超頻卡，若買到同屬性應對卡立即防禦
    _ai_shop_turn(engine, player, ai_lv=ai_lv)
    _try_play_counter(engine, player)
    _try_play_overclock_card(engine, player, ai_lv=ai_lv)
