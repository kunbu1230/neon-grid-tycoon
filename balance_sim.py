"""
NEON GRID：超頻大亨 - 平衡與反無腦驗證模擬器 (v7.0)
-----------------------------------------------------
執行兩組自動化模擬測試：
1. 1,000 局「四大流派正規對戰」：檢查勝率、生存率與平均最終金錢是否均衡合理。
2. 300 局「無腦超頻工廠驗證賽」：測試只猛蓋工廠＋每回合硬開工廠超頻的測試機器人，
   在面對正常玩家時是否會因為糧食/電力危機與核心熔斷而慘敗。

執行方式：
    python balance_sim.py
"""

from __future__ import annotations

import argparse
import sys
import time
from typing import Dict, List, Tuple

from cards_data import MAX_ROUNDS
from game_engine import GameEngine

LEGIT_PERSONAS: List[Tuple[str, str]] = [
    ("綠洲生技 (穩健種田)", "conserv_agri"),
    ("紅星重工 (激進超頻)", "hyper_overclock"),
    ("量子電網 (科技能源)", "tech_energy"),
    ("泰坦資本 (均衡策略)", "balanced"),
]

ANTI_SPAM_PERSONAS: List[Tuple[str, str]] = [
    ("綠洲生技 (穩健種田)", "conserv_agri"),
    ("紅星重工 (激進超頻)", "hyper_overclock"),
    ("量子電網 (科技能源)", "tech_energy"),
    ("無腦工廠測試機", "factory_spammer"),
]


def run_batch(personas: List[Tuple[str, str]], games: int, base_seed: int) -> Dict[str, dict]:
    stats: Dict[str, dict] = {
        persona: {
            "label": label,
            "wins": 0,
            "survived": 0,
            "total_money": 0,
            "total_tech": 0,
            "total_buildings": 0,
        }
        for label, persona in personas
    }

    winner_margins: List[int] = []
    full_10_round_games = 0
    t0 = time.perf_counter()

    for g in range(games):
        engine = GameEngine(seed=base_seed + g)
        rotated = personas[g % 4 :] + personas[: g % 4]
        engine.start_new_game(mode="vs_ai", player_count=4, ai_personas=rotated)

        if engine.round == MAX_ROUNDS:
            full_10_round_games += 1

        standings = engine.get_standings()
        winner_persona = standings[0]["persona"]
        stats[winner_persona]["wins"] += 1

        if not standings[0]["eliminated"] and not standings[1]["eliminated"]:
            winner_margins.append(standings[0]["money"] - standings[1]["money"])

        for p in engine.players:
            st = stats[p.persona]
            if not p.eliminated:
                st["survived"] += 1
            st["total_money"] += p.money
            st["total_tech"] += p.tech_level
            st["total_buildings"] += len(p.buildings)

    elapsed = time.perf_counter() - t0
    return {
        "games": games,
        "elapsed": elapsed,
        "full_10_round_games": full_10_round_games,
        "avg_margin": (sum(winner_margins) / len(winner_margins)) if winner_margins else 0.0,
        "personas": stats,
        "order": personas,
    }


def print_report(title: str, result: Dict[str, dict], check_spammer: bool = False) -> None:
    games = result["games"]
    print("=" * 76)
    print(f"  {title} ({games} 局)")
    print("=" * 76)
    print(
        f"模擬耗時：{result['elapsed']:.2f} 秒｜打滿 {MAX_ROUNDS} 回合：{result['full_10_round_games']}/{games}｜"
        f"存活冠亞軍分差：{result['avg_margin']:.2f} 金錢"
    )
    print("-" * 76)
    print(f"{'流派名稱':<22} {'勝率':>8} {'生存率':>8} {'平均金錢':>10} {'平均科技':>10} {'平均建築':>10}")
    print("-" * 76)

    max_wr = 0.0
    min_surv = 100.0
    for _, persona in result["order"]:
        st = result["personas"][persona]
        wr = st["wins"] / games * 100
        surv = st["survived"] / games * 100
        avg_m = st["total_money"] / games
        avg_t = st["total_tech"] / games
        avg_b = st["total_buildings"] / games
        if not check_spammer or persona != "factory_spammer":
            max_wr = max(max_wr, wr)
            min_surv = min(min_surv, surv)
        print(f"{st['label']:<18} {wr:>7.1f}% {surv:>7.1f}% {avg_m:>10.2f} {avg_t:>10.2f} {avg_b:>10.2f}")

    print("-" * 76)
    if check_spammer:
        sp = result["personas"]["factory_spammer"]
        sp_wr = sp["wins"] / games * 100
        sp_surv = sp["survived"] / games * 100
        if sp_wr < 15.0 and sp_surv < 80.0:
            print(f"✅ 反無腦驗證通過：無腦工廠機器人勝率僅 {sp_wr:.1f}%、生存率 {sp_surv:.1f}%，無法靠無腦超頻取勝！")
        else:
            print(f"⚠️ 警告：無腦工廠機器人勝率達 {sp_wr:.1f}%（生存率 {sp_surv:.1f}%），仍需加重熔斷或事件懲罰。")
    else:
        issues = []
        if max_wr > 45.0:
            issues.append(f"⚠️ 警告：最高勝率達 {max_wr:.1f}%（超過 45%），可能存在單一強勢流派。")
        if min_surv < 70.0:
            issues.append(f"⚠️ 警告：最低生存率為 {min_surv:.1f}%（低於 70%），整體存活壓力過高。")
        if issues:
            for msg in issues:
                print(msg)
        else:
            print("✅ 平衡評估通過：四流派勝率皆 <= 45% 且生存率皆 >= 70%，各路線具備競爭力與風險張力！")
    print("=" * 76)
    print()


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="NEON GRID v7.0 平衡與反無腦模擬測試")
    parser.add_argument("--games", type=int, default=1000, help="正規對戰局數（預設 1000）")
    parser.add_argument("--spam-games", type=int, default=300, help="無腦工廠驗證局數（預設 300）")
    args = parser.parse_args()

    legit_res = run_batch(LEGIT_PERSONAS, games=args.games, base_seed=3000)
    print_report(f"NEON GRID v7.0 ({MAX_ROUNDS} 回合) - 四大流派正規平衡測試", legit_res, check_spammer=False)

    spam_res = run_batch(ANTI_SPAM_PERSONAS, games=args.spam_games, base_seed=9000)
    print_report(f"NEON GRID v7.0 ({MAX_ROUNDS} 回合) - 無腦超頻工廠驗證賽", spam_res, check_spammer=True)
