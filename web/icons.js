/**
 * NEON GRID：超頻大亨 - 16×16 賽博龐克像素風 SVG 圖示庫
 * 自動將介面中常見系統 Emoji 轉為統一配色的內聯 SVG 像素圖示（零外部依賴、零 XSS）。
 */
(function () {
  "use strict";

  const PALETTE = {
    K: "#090616", // 深色像素外框
    C: "#00e5ff", // 霓虹青
    c: "#0099bb", // 暗青
    b: "#7ff4ff", // 亮青高光
    G: "#10e88a", // 翠綠
    g: "#0a8a52", // 暗綠
    l: "#98ffcf", // 亮綠高光
    Y: "#ffd24d", // 金黃
    W: "#fff3b0", // 亮白金
    O: "#d98800", // 琥珀陰影
    M: "#ff3b9a", // 洋紅
    m: "#a3185c", // 暗洋紅
    P: "#a875ff", // 科技紫
    p: "#5f36a8", // 暗紫
    R: "#ff4d6d", // 警戒紅
    r: "#991b38", // 暗紅
    S: "#d8e6f8", // 淺鋼灰
    s: "#7e92b0", // 中鋼灰
    d: "#3a4660", // 深鋼灰
    H: "#ffffff", // 純白高光
    B: "#1c1638", // 深藍黑內底
    T: "#d4843a", // 烘焙金棕外皮
    t: "#8a481a", // 外皮陰影與刻痕
    L: "#f7dba0", // 溫潤麵包內層
  };

  // 每張皆為 16 行 × 16 字元（'.' 為透明）
  const GRIDS = {
    // --- 核心資源 ---
    money: [
      ".....KKKKKK.....",
      "...KKYYYYYYKK...",
      "..KYWWYYYYOOYK..",
      ".KYWYYYKYYYYOYK.",
      ".KYYYYYKKKYYYOK.",
      "KYYWYYKYYKYYYOOK",
      "KYYWYYKYYYYYYOOK",
      "KYYYYYYKKKYYYOOK",
      "KYYYYYYYYKYYYOOK",
      "KYYYYYKYYKYYYOOK",
      "KYYOYYYKKKYYYOOK",
      ".KYYYYYKYYYYYOK.",
      ".KOOYYOOOOYYOOK.",
      "..KOOOOOOYOOOK..",
      "...KKOOOOOOKK...",
      ".....KKKKKK.....",
    ],
    food: [
      "................",
      "..........KKKK..",
      ".........KTTTWK.",
      "........KTWWTTTK",
      ".......KTTtLTTtK",
      "......KTWWTTtTtK",
      ".....KTTtLTTtTK.",
      "....KTWWTTtTtK..",
      "...KTTtLTTtTK...",
      "..KTWWTTtTtK....",
      ".KTTtLTTtTK.....",
      ".KTTWTtTtK......",
      ".KTTTTttK.......",
      "..KttttK........",
      "...KKKK.........",
      "................",
    ],
    power: [
      "........KKK.....",
      ".......KWWYK....",
      "......KWYYOK....",
      ".....KWYYOK.....",
      "....KWYYYOK.....",
      "...KWYYYYKKKK...",
      "..KWYYYYYYYYOK..",
      "..KbbccKWYYOK...",
      ".......KWYOK....",
      "......KWYOK.....",
      ".....KWYOK......",
      "....KWYOK.......",
      "...KWYOK........",
      "...KOOOK........",
      "...KKKK.........",
      "................",
    ],
    shield: [
      ".......KK.......",
      "....KKKCCKKK....",
      "..KKCCbbbBCCKK..",
      "..KCbbBBBBCCCK..",
      "..KCbBBbBBBcCK..",
      "..KCbBBBBBBcCK..",
      "..KCBbBCcBBcCK..",
      "..KCBBCCCCBcCK..",
      "...KCBBCCBBcK...",
      "...KCBBBBBBcK...",
      "....KCBcBcCK....",
      ".....KCBcCK.....",
      "......KCCK......",
      ".......KK.......",
      "................",
      "................",
    ],
    tech: [
      "........KKK.....",
      ".......KPPPK....",
      "......KPpPK.....",
      ".....KSPppK.....",
      "....KSSPKKPK....",
      "....KsSKSKKPK...",
      ".....KSK..KPK...",
      "....KcbK..KPK...",
      "...KbbCK..KPK...",
      "...KCCcK.KddK...",
      "....KKK.KdddK...",
      "..KKKKKKdddKK...",
      ".KddSSssssddK...",
      ".KddddddddddK...",
      "..KKKKKKKKKK....",
      "................",
    ],
    factory: [
      "............KKK.",
      "...........KsSK.",
      "..........KKssK.",
      ".........KssddK.",
      "........K..KddK.",
      ".KK..KK.K..KddK.",
      "KddKKddKK..KddK.",
      "KSSdKSSdKKKKddK.",
      "KddKdSddKdSdddK.",
      "KdYYKdYYKdYYddK.",
      "KdYYKdYYKdYYddK.",
      "KdddddddddddddK.",
      "KddKKddddKKdddK.",
      "KddKBddddKBdddK.",
      "KKKKKKKKKKKKKKK.",
      "................",
    ],
    farm: [
      "................",
      "................",
      "....KKKK........",
      "...KGllGK...KKK.",
      "..KGllGGK..KlGGK",
      "..KGGGGgK.KGgGGK",
      "...KggggK.KgggK.",
      "....KKgKK.KggK..",
      "......KKgKKgK...",
      ".......KgKgK....",
      ".......KggK.....",
      "...KKKKKggKKKK..",
      "..KdddssBBssddK.",
      "..KdddBBBBBBddK.",
      "...KKKKKKKKKKK..",
      "................",
    ],
    crane: [
      "..KKKKKKKKKKK...",
      ".KYYYYYYYYYOYK..",
      ".KYKKYKKYKKYOK..",
      ".KOOOOOOOOOOOK..",
      "...KYOK...KOK...",
      "...KOYK...KYK...",
      "...KYOK..KOOOK..",
      "...KOYK..KddOK..",
      "...KYOK..KccOK..",
      "...KOYK...KKK...",
      "...KYOK.........",
      "..KOOOOOK.......",
      ".KddYYddK.......",
      ".KddddddK.......",
      "KKKKKKKKKKK.....",
      "................",
    ],
    city: [
      "......KKKK......",
      "......KBBK..KK..",
      "......KCBK.KMK..",
      "..KK..KCBK.KMK..",
      ".KBBK.KBBK.KBBK.",
      ".KPBK.KCBK.KMBK.",
      ".KBBK.KCBK.KBBK.",
      ".KPBKKKBBK.KMBK.",
      ".KBBKdCBBKKKBBK.",
      ".KPBKdCBBKdCMBK.",
      ".KBBKdBBBKdCBBK.",
      ".KddKdCBBKdCddK.",
      ".KddKdBBBKdCddK.",
      "KKKKKKKKKKKKKKKK",
      "................",
      "................",
    ],
    // --- 裝置與終端分頁 ---
    tv: [
      "....K......K....",
      ".....K....K.....",
      "......KKKK......",
      ".KKKKKKKKKKKKKK.",
      "KssssSSSSSSssddK",
      "KsKBBBBBBBBBKddK",
      "KsKBRRCCCCCcKddK",
      "KsKBCbBCCCCcKddK",
      "KsKBCBBCcCCcKddK",
      "KsKBBccCCCCcKddK",
      "KsKBBBBBBBBBKddK",
      "KssKKKKKKKKKsddK",
      "KddddKdGKdRKdddK",
      ".KKKKKKKKKKKKKK.",
      "...KK......KK...",
      "................",
    ],
    computer: [
      "..KKKKKKKKKKKK..",
      ".KSSssssssssddK.",
      ".KsKBBBBBBBBKdK.",
      ".KsKBGGGGGBBKdK.",
      ".KsKBGlGGGBBKdK.",
      ".KsKBGBBBBBBKdK.",
      ".KsKBGGgGBBBKdK.",
      ".KsKBBBBBBBBKdK.",
      ".KssKKKKKKKKKdK.",
      ".KddddddddddddK.",
      "..KKKKKKKKKKKK..",
      ".....KddddK.....",
      ".KKKKKKKKKKKKKK.",
      "KssSSsSSsSsSSddK",
      "KKKKKKKKKKKKKKKK",
      "................",
    ],
    shop: [
      ".KKKKKKKKKKKKKK.",
      "KMMCCMMCCMMCCMMK",
      "KmMcCmMcCmMcCmMK",
      "KKKKKKKKKKKKKKKK",
      ".KddddddddddddK.",
      ".KdKBBBBBBBBKdK.",
      ".KdKBYYBBYYBKdK.",
      ".KdKBYYYYYYBKdK.",
      ".KdKBBccccBBKdK.",
      ".KdKBBcCCcBBKdK.",
      ".KdKBBcCCcBBKdK.",
      ".KdKBBBBBBBBKdK.",
      ".KddddddddddddK.",
      "KKKKKKKKKKKKKKKK",
      "................",
      "................",
    ],
    chart: [
      "................",
      ".KK.............",
      ".KsK............",
      ".KsK........KKK.",
      ".KsK.......KGGK.",
      ".KsK...KKK.KGgK.",
      ".KsK..KCCK.KGgK.",
      ".KsK..KCcK.KGgK.",
      ".KsK..KCcK.KGgK.",
      ".KsKK.KCcK.KGgK.",
      ".KsYYKKCcK.KGgK.",
      ".KsYOKKCcK.KGgK.",
      ".KsYOKKCcK.KGgK.",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................",
    ],
    trophy: [
      "..KKKKKKKKKKKK..",
      ".KSSYYYYYYYYSSK.",
      "KSSKYWYYYYOOKSSK",
      "KS.KYWYYYYOOK.SK",
      "KSSKYYYYYYOOKSSK",
      ".KKKYYYYYYOOKKK.",
      "...KYYOOYYOOK...",
      "....KOOOOOOK....",
      ".....KKOOKK.....",
      "......KOOK......",
      "......KYYK......",
      ".....KOOOOOK....",
      "....KddSSddK....",
      "...KddddddddK...",
      "...KKKKKKKKKK...",
      "................",
    ],
    radar: [
      "............KK..",
      "...........KCCK.",
      "........KK..KK..",
      "......KKccK.....",
      ".....KSSbbK.....",
      "....KSSsSSK.....",
      "....KsKsSsK.....",
      "....KssKsSK.....",
      ".....KssSSK.....",
      "......KsssK.....",
      ".....KddKK......",
      "....KdddK.......",
      "...KdddddK......",
      "..KssssssK......",
      "..KKKKKKKK......",
      "................",
    ],
    music: [
      "........KKKKKKK.",
      ".......KbbCCCCK.",
      ".......KCCPPPPK.",
      ".......KPPKKKKK.",
      ".......KPK...KK.",
      ".......KPK..KPK.",
      ".......KPK..KPK.",
      ".......KPK..KPK.",
      "...KKKKKPK..KPK.",
      "..KbbCCCPK.KKPK.",
      "..KCCCPPPK.KCCK.",
      "..KPPPPPPK.KPPK.",
      "...KKKKKK..KKKK.",
      "................",
      "................",
      "................",
    ],
    cards: [
      "......KKKKKKKK..",
      ".....KPMMMMMMK..",
      "....KPBBBBBBMK..",
      "..KKKKKKKKKBMK..",
      ".KSSCCbbCCKBMK..",
      ".KsKBBBBBBKBMK..",
      ".KsKBCCCCBKBMK..",
      ".KsKBbBBbBKBMK..",
      ".KsKBBCCBBKBMK..",
      ".KsKBBbBBBKBMK..",
      ".KsKBCCCCBKBMK..",
      ".KsKBBBBBBKKKK..",
      ".KsKSSSSSSK.....",
      ".KKKKKKKKKK.....",
      "................",
      "................",
    ],
    calendar: [
      "....KK....KK....",
      "...KSSK..KSSK...",
      ".KKKKKKKKKKKKKK.",
      "KRRRRRRRRRRRRRRK",
      "KRrrRRRRRRRRrrRK",
      "KKKKKKKKKKKKKKKK",
      "KSSSSSSSSSSSSSSK",
      "KSKBBKSSSSKBBKSK",
      "KSKSSKSSSSKSSKSK",
      "KSSSSSSSSSSSSSSK",
      "KSKccKSSSSKccKSK",
      "KSKccKSSSSKSSKSK",
      "KSSSSSSSSSSSSSSK",
      "KssssssssssssssK",
      ".KKKKKKKKKKKKKK.",
      "................",
    ],
    // --- 操作、狀態與控制 ---
    gear: [
      "......KKKK......",
      "......KSSK......",
      "..KK.KSSssK.KK..",
      ".KSSKKSssSKKSSK.",
      ".KSsSSssSSssSSK.",
      "..KKSSKKKKSSKK..",
      "KKKSSKBBBBKSSKKK",
      "KSSssKBBBBKssSSK",
      "KssddKBBBBKddssK",
      "KKKddKBBBBKddKKK",
      "..KKddKKKKddKK..",
      ".KddssddssddssK.",
      ".KddKKddddKKddK.",
      "..KK.KddddK.KK..",
      "......KddK......",
      "......KKKK......",
    ],
    book: [
      "..KKKKKKKKKKKK..",
      ".KbbCCCCCCCCcCK.",
      ".KbCBBBBBBBBcCK.",
      ".KbCBWWWWWWBcCK.",
      ".KbCBBBBBBBBcCK.",
      ".KbCBCCCCBBBcCK.",
      ".KbCBBBBBBBBcCK.",
      ".KbCBccccBBBcCK.",
      ".KbCBBBBBBBBcCK.",
      ".KccCCCCCCCCcCK.",
      ".KccSSSSSSSSccK.",
      ".KcSssssssssscK.",
      ".KccCCCCCCCCccK.",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
    ],
    warn: [
      ".......KK.......",
      "......KWWK......",
      "......KYYK......",
      ".....KYYYYK.....",
      ".....KYKKYK.....",
      "....KYYKKYYK....",
      "....KYYKKYYK....",
      "...KYYYKKYYYK...",
      "...KYYYKKYYYK...",
      "..KYYYYKKYYYYK..",
      "..KYYYYYYYYYYK..",
      ".KYYYYYKKYYYYYK.",
      ".KYYYYYKKYYYYYK.",
      "KOOOOOOOOOOOOOOK",
      "KKKKKKKKKKKKKKKK",
      "................",
    ],
    siren: [
      ".......KK.......",
      "..K....KK....K..",
      "...K..KKKK..K...",
      ".....KRRRRK.....",
      "....KRRHHRRK....",
      "....KRRHHRRK....",
      "....KRRRRrrK....",
      "....KRRRRrrK....",
      "...KKrrrrrrKK...",
      "..KSSssssssSSK..",
      "..KddddddddddK..",
      ".KKKKKKKKKKKKKK.",
      ".KddSSssssSSddK.",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................",
    ],
    skull: [
      "....KKKKKKKK....",
      "..KKSSSSSSSSKK..",
      ".KSSHHSSSSSSSSK.",
      ".KSHSSSSSSSSssK.",
      "KSSSSSSSSSSSSssK",
      "KSSKKKSSSSKKKssK",
      "KSSKRKSSSSKRKssK",
      "KSSKKKSSSSKKKssK",
      ".KSSSSSKKSSSSsK.",
      ".KssSSSKKSSSssK.",
      "..KKssSSSSssKK..",
      "...KSKSKSKSKK...",
      "...KSKSKSKSK....",
      "...KKKKKKKKK....",
      "................",
      "................",
    ],
    lock: [
      ".....KKKKKK.....",
      "....KSSssSSK....",
      "...KSSK..KSSK...",
      "...KSK....KSK...",
      "...KSK....KSK...",
      "...KSK....KSK...",
      "..KKKKKKKKKKKK..",
      ".KYYYYYYYYYYOOK.",
      ".KYWYYYYYYYYOOK.",
      ".KYYYYYKKYYYOOK.",
      ".KYYYYKBBKYYOOK.",
      ".KYYYYYKKYYYOOK.",
      ".KYYYYYKKYYYOOK.",
      ".KOOOOOOOOOOOOK.",
      "..KKKKKKKKKKKK..",
      "................",
    ],
    refresh: [
      ".....KKKKKK.....",
      "...KKCCbbCCKK...",
      "..KCCbKKKKCbCK..",
      ".KCCK......KCKK.",
      ".KCK......KKCCKK",
      "KCK........KbbK.",
      "KCK.........KK..",
      "................",
      "..KK.........KCK",
      ".KbbK........KCK",
      "KKCCKK......KCK.",
      ".KKCK......KCCK.",
      "..KCbCKKKKbCCK..",
      "...KKCCbbCCKK...",
      ".....KKKKKK.....",
      "................",
    ],
    target: [
      ".....KKKKKK.....",
      "...KKRRRRRRKK...",
      "..KRRSSSSSSRRK..",
      ".KRRSKKRRKKSRRK.",
      ".KRKSKSSSSKSKRK.",
      "KRRSSSKKKKSSSRRK",
      "KRRSKSKRRKSKSRRK",
      "KRRSSKRRRRKSSRRK",
      "KRRSSKRRRRKSSRRK",
      "KRRSKSKRRKSKSRRK",
      "KRRSSSKKKKSSSRRK",
      ".KRKSKSSSSKSKRK.",
      ".KRRSKKRRKKSRRK.",
      "..KRRSSSSSSRRK..",
      "...KKRRRRRRKK...",
      ".....KKKKKK.....",
    ],
    radar_orb: [
      ".....KKKKKK.....",
      "...KKPPPPPPKK...",
      "..KPbbPPPPpPPK..",
      ".KPbHPPPPPPpPPK.",
      ".KPbPPPPPPppPPK.",
      "KPPPPPPbbPPPppPK",
      "KPPPPPbCCbPPppPK",
      "KPPPPPbCCbPPppPK",
      "KPPPPPPbbPPPppPK",
      ".KPpPPPPPPPPpPK.",
      ".KPppPPPPPPppPK.",
      "..KpppPPPPpppK..",
      "...KKppppppKK...",
      "...KSSddddSSK...",
      "..KKKKKKKKKKKK..",
      "................",
    ],
    spk_on: [
      "......KK...b....",
      ".....KCK....C...",
      "....KCCK..b..C..",
      ".KKKSSCK...C.C..",
      "KssSSSCK.b.C.C..",
      "KsSSbbCK.C.C.C..",
      "KsSSCCCK.C.C.C..",
      "KsSSCCCK.C.C.C..",
      "KsSSbbCK.C.C.C..",
      "KssSSSCK.b.C.C..",
      ".KKKSSCK...C.C..",
      "....KCCK..b..C..",
      ".....KCK....C...",
      "......KK...b....",
      "................",
      "................",
    ],
    spk_off: [
      "......KK........",
      ".....KCK........",
      "....KCCK........",
      ".KKKSSCK........",
      "KssSSSCK.RR..RR.",
      "KsSSssCK.RRR.RR.",
      "KsSSssCK..RRRR..",
      "KsSSssCK...RR...",
      "KsSSssCK..RRRR..",
      "KssSSSCK.RR..RR.",
      ".KKKSSCK.RR..RR.",
      "....KCCK........",
      ".....KCK........",
      "......KK........",
      "................",
      "................",
    ],
    rain: [
      ".....KKKKKK.....",
      "...KKSSSSSSKK...",
      "..KSSHHSSsssSK..",
      ".KSSHHSSSssssSK.",
      ".KSSSSSSSSssssK.",
      ".KssssssssssssK.",
      "..KKKKKKKKKKKK..",
      "................",
      "...KK..KK..KK...",
      "..KCK.KCK.KCK...",
      "..KK..KK..KK....",
      ".....KK..KK..KK.",
      "....KCK.KCK.KCK.",
      "....KK..KK..KK..",
      "................",
      "................",
    ],
    home: [
      ".......KK.......",
      "......KCCK......",
      ".....KCMMCK.....",
      "....KCMMMMCK....",
      "...KCMMMMMMCK...",
      "..KCMMMMMMMMCK..",
      ".KCMMMMMMMMMMCK.",
      "KKKBBBBBBBBBBKKK",
      "..KBSSBBBBSSBK..",
      "..KBSBKKKKBSBK..",
      "..KBBBKYYKBBBK..",
      "..KBBBKYYKBBBK..",
      "..KBBBKYYKBBBK..",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
    ],
    check: [
      "................",
      "..KKKKKKKKKKKK..",
      ".KGGGGGGGGGGGGK.",
      ".KGllGGGGGGGGgK.",
      ".KGGGGGGGGGHHgK.",
      ".KGGGGGGGGHHGgK.",
      ".KGGGGGGGHHGGgK.",
      ".KGGHHGGHHGGGgK.",
      ".KGGGHHHHGGGGgK.",
      ".KGGGGHHGGGGGgK.",
      ".KGGGGGGGGGGGgK.",
      ".KggggggggggggK.",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
      "................",
    ],
    bot: [
      ".......KK.......",
      "......KCCK......",
      ".......KK.......",
      "...KKKKKKKKKK...",
      "..KSSSSSSSSSSK..",
      ".KKsBBBBBBBBsKK.",
      "KSSKBCCBBCCBKSSK",
      "KddKBbbBBbbBKddK",
      ".KKsBBBBBBBBsKK.",
      "..KsKBMMMMBKdK..",
      "..KssKKKKKKddK..",
      "...KKKKKKKKKK...",
      "....KddSSddK....",
      "...KddssssddK...",
      "...KKKKKKKKKK...",
      "................",
    ],
    users: [
      "....KKKK........",
      "...KCCbbK..KKK..",
      "...KCCCCK.KMMMK.",
      "...KCCcCK.KMMmK.",
      "....KKKK...KKK..",
      "..KKKKKKKKKKKKK.",
      ".KccCCCCcKmmMMMK",
      ".KcCCCCCCKmMMMMK",
      ".KccCCCCcKmmMMMK",
      ".KBBBBBBBKBBBBBK",
      "..KKKKKKKKKKKKK.",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    hammer: [
      "......KKKKKK....",
      ".....KSSSSSSK...",
      "....KSsHHHHsSK..",
      "....KssSSSSssK..",
      ".....KKKOOOKK...",
      "......KOOOYK....",
      ".....KOOOKKK....",
      "....KOOOK.......",
      "...KOOOK........",
      "..KOOOK.........",
      ".KOOOK..........",
      ".KOOK...........",
      "..KK............",
      "................",
      "................",
      "................",
    ],
    gradcap: [
      ".......KK.......",
      ".....KKCCKK.....",
      "...KKCCCCCCKK...",
      ".KKCCCCbbCCCCKK.",
      "KCCbbbbBBBBbbCCK",
      ".KKCCBBBBBBCCKK.",
      "...KKKBBBBKKK.K.",
      "...KPPBBBBPPK.K.",
      "...KPPpBBpPPK.K.",
      "...KPPPPPPPPK.Y.",
      "....KKKKKKKK.KY.",
      ".............KK.",
      "................",
      "................",
      "................",
      "................",
    ],
    bulb: [
      ".....KKKKKK.....",
      "...KKWWYYYYKK...",
      "..KWWHHYYYYYYK..",
      "..KWWYYYYYYYYK..",
      "..KYYYYYYYYYYK..",
      "...KYYYYYYYYK...",
      "...KOOYYYYOOK...",
      "....KOOOOOOK....",
      "....KSSssSSK....",
      "....KddSSddK....",
      "....KSSssSSK....",
      ".....KddddK.....",
      "......KKKK......",
      "................",
      "................",
      "................",
    ],
    led_ok: [
      "................",
      "................",
      ".....KKKKKK.....",
      "...KKGGGGGGKK...",
      "..KGllGGGGGGgK..",
      "..KGlHGGGGGGgK..",
      "..KGGGGGGGGggK..",
      "..KGGGGGGGGggK..",
      "..KGGggggggggK..",
      "...KKggggggKK...",
      ".....KKKKKK.....",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    storm: [
      "..KKKKKKKKKKKK..",
      ".KPPPPppppppppK.",
      "..KKPppppppKKK..",
      "...KPPPPppppK...",
      "....KKpPPPpK....",
      ".....KppCCK.....",
      "......KCCK......",
      ".....KbbCK......",
      "......KccK......",
      ".....KCCCK......",
      "......KcK.......",
      ".......K........",
      "................",
      "................",
      "................",
      "................",
    ],
    info: [
      ".....KKKKKK.....",
      "...KKCCCCCCKK...",
      "..KCbbCCCCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KCCCCCCCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KCCCCWWCCCcK..",
      "..KcccCCCCcccK..",
      "...KKccccccKK...",
      ".....KKKKKK.....",
      "................",
      "................",
      "................",
    ],
    wrench: [
      ".........KKK....",
      "........KSSsK...",
      ".......KSsKK....",
      ".......KSsK..K..",
      ".......KSsK.KsK.",
      "......KSSsKKsSK.",
      ".....KSsSSsssSK.",
      "....KSsSK.KKKK..",
      "...KSsSK........",
      "..KSsSK.........",
      ".KSsSK..........",
      ".KssK...........",
      "..KK............",
      "................",
      "................",
      "................",
    ],
    rice: [
      "................",
      "....KKKKKKKK....",
      "..KKSSSSSSSSKK..",
      ".KSSHHHHHHHHSSK.",
      ".KSSSSHSSSHSSSK.",
      ".KKKKKKKKKKKKKK.",
      ".KCCbbbbbbbbCCK.",
      ".KcCCCCCCCCCCcK.",
      "..KccCCCCCCccK..",
      "..KddddddddddK..",
      "...KKKKKKKKKK...",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
    scale: [
      ".......KK.......",
      "......KYYK......",
      "..KKKKKKKKKKKK..",
      ".K..KK.KK.KK..K.",
      ".K.K..KYYK..K.K.",
      "KKK...KYYK...KKK",
      "KSSK..KYYK..KSSK",
      ".KK...KYYK...KK.",
      "......KYYK......",
      "......KYYK......",
      ".....KOOOOOK....",
      "....KYYOOYYOK...",
      "...KKKKKKKKKK...",
      "................",
      "................",
      "................",
    ],
    gift: [
      "...KK..KK..KK...",
      "..KMMK.KK.KMMK..",
      "...KMMKMMKMMK...",
      ".KKKKKKKKKKKKKK.",
      ".KCCbbKMMKbbCCK.",
      ".KcCCCKMMKCCCcK.",
      ".KKKKKKKKKKKKKK.",
      "..KcCCKMMKCCcK..",
      "..KcCCKMMKCCcK..",
      "..KcCCKMMKCCcK..",
      "..KcCCKMMKCCcK..",
      "..KcccKmmKcccK..",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
      "................",
    ],
  };

  // 校正：移除任何誤填寬度，並在開發期間提早警示
  const EMOJI_MAP = {
    "\u{1F4B0}": "money",     // 💰
    "\u{1F957}": "food",      // 🥗
    "\u26A1": "power",        // ⚡
    "\u{1F6E1}": "shield",    // 🛡️
    "\u{1F52C}": "tech",      // 🔬
    "\u{1F3ED}": "factory",   // 🏭
    "\u{1F331}": "farm",      // 🌱
    "\u{1F3D7}": "crane",     // 🏗️
    "\u{1F3D9}": "city",      // 🏙️
    "\u{1F4FA}": "tv",        // 📺
    "\u{1F4BB}": "computer",  // 💻
    "\u{1F3EA}": "shop",      // 🏪
    "\u{1F4CA}": "chart",     // 📊
    "\u{1F3C6}": "trophy",    // 🏆
    "\u{1F4E1}": "radar",     // 📡
    "\u{1F3B5}": "music",     // 🎵
    "\u{1F3B4}": "cards",     // 🎴
    "\u{1F4C5}": "calendar",  // 📅
    "\u2699": "gear",         // ⚙️
    "\u{1F4D8}": "book",      // 📘
    "\u26A0": "warn",         // ⚠️
    "\u{1F6A8}": "siren",     // 🚨
    "\u{1F480}": "skull",     // 💀
    "\u{1F512}": "lock",      // 🔒
    "\u{1F504}": "refresh",   // 🔄
    "\u{1F3AF}": "target",    // 🎯
    "\u{1F52E}": "radar_orb", // 🔮
    "\u{1F50A}": "spk_on",    // 🔊
    "\u{1F507}": "spk_off",   // 🔇
    "\u{1F327}": "rain",      // 🌧️
    "\u{1F3E0}": "home",      // 🏠
    "\u2705": "check",        // ✅
    "\u{1F916}": "bot",       // 🤖
    "\u{1F465}": "users",     // 👥
    "\u{1F528}": "hammer",    // 🔨
    "\u{1F393}": "gradcap",   // 🎓
    "\u{1F4A1}": "bulb",      // 💡
    "\u{1F7E2}": "led_ok",    // 🟢
    "\u{1F32A}": "storm",     // 🌪️
    "\u2139": "info",         // ℹ️
    "\u{1F527}": "wrench",    // 🔧
    "\u{1F35A}": "rice",      // 🍚
    "\u2696": "scale",        // ⚖️
    "\u{1F381}": "gift",      // 🎁
  };

  function buildSvgString(key) {
    const grid = GRIDS[key];
    if (!grid || grid.length !== 16) return "";
    let rects = "";
    for (let y = 0; y < 16; y++) {
      const row = grid[y];
      if (!row || row.length !== 16) continue;
      let x = 0;
      while (x < 16) {
        const ch = row[x];
        let x2 = x + 1;
        while (x2 < 16 && row[x2] === ch) x2++;
        const fill = PALETTE[ch];
        if (fill) {
          rects += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${fill}"/>`;
        }
        x = x2;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" class="px-ico px-ico-${key}" aria-hidden="true">${rects}</svg>`;
  }

  const SVG_CACHE = {};
  const TEMPLATE_CACHE = {};
  Object.keys(GRIDS).forEach((key) => {
    SVG_CACHE[key] = buildSvgString(key);
    const tpl = document.createElement("template");
    tpl.innerHTML = SVG_CACHE[key];
    TEMPLATE_CACHE[key] = tpl;
  });

  // 依長度排序並加上 optional variation selector (\uFE0F?)
  const emojiKeys = Object.keys(EMOJI_MAP).sort((a, b) => b.length - a.length);
  const emojiPattern = new RegExp(
    `(?:${emojiKeys.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\uFE0F?`,
    "gu"
  );

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION", "TITLE", "SVG"]);

  function shouldSkipParent(node) {
    let el = node.parentNode;
    while (el && el.nodeType === 1) {
      if (SKIP_TAGS.has(el.tagName)) return true;
      if (el.classList && el.classList.contains("px-ico")) return true;
      el = el.parentNode;
    }
    return false;
  }

  function replaceTextNode(textNode) {
    const val = textNode.nodeValue;
    if (!val) return;
    emojiPattern.lastIndex = 0;
    if (!emojiPattern.test(val)) return;
    if (shouldSkipParent(textNode)) return;

    emojiPattern.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let lastIdx = 0;
    let match;
    while ((match = emojiPattern.exec(val)) !== null) {
      if (match.index > lastIdx) {
        frag.appendChild(document.createTextNode(val.slice(lastIdx, match.index)));
      }
      const raw = match[0].replace(/\uFE0F/g, "");
      const key = EMOJI_MAP[raw];
      const tpl = key && TEMPLATE_CACHE[key];
      if (tpl) {
        frag.appendChild(tpl.content.cloneNode(true));
      } else {
        frag.appendChild(document.createTextNode(match[0]));
      }
      lastIdx = emojiPattern.lastIndex;
    }
    if (lastIdx < val.length) {
      frag.appendChild(document.createTextNode(val.slice(lastIdx)));
    }
    if (textNode.parentNode) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  let observer = null;
  let isMutating = false;

  function processSubtree(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      replaceTextNode(root);
    } else {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let cur;
      while ((cur = walker.nextNode())) {
        if (cur.nodeValue) {
          emojiPattern.lastIndex = 0;
          if (emojiPattern.test(cur.nodeValue) && !shouldSkipParent(cur)) {
            nodes.push(cur);
          }
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        replaceTextNode(nodes[i]);
      }
    }
  }

  function replaceInNode(root) {
    if (!root || isMutating) return;
    isMutating = true;
    if (observer) observer.disconnect();
    try {
      processSubtree(root);
    } finally {
      if (observer && document.body) {
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
      isMutating = false;
    }
  }

  function init() {
    if (!document.body) return;
    observer = new MutationObserver((mutations) => {
      if (isMutating) return;
      isMutating = true;
      observer.disconnect();
      try {
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === "characterData") {
            processSubtree(m.target);
          } else if (m.addedNodes && m.addedNodes.length) {
            for (let j = 0; j < m.addedNodes.length; j++) {
              processSubtree(m.addedNodes[j]);
            }
          }
        }
      } finally {
        if (observer && document.body) {
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
          });
        }
        isMutating = false;
      }
    });
    replaceInNode(document.body);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.NeonIcons = {
    svg: (key) => SVG_CACHE[key] || "",
    replaceInNode,
    keys: () => Object.keys(GRIDS),
    grids: GRIDS,
    palette: PALETTE,
  };
})();
