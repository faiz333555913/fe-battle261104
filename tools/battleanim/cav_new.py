"""見本v37:騎馬ユニット(ガトー指示 2026-12-12)
  1) 追撃のない騎馬クラスに追撃のコマを追加(剣・槍・斧・弓の騎馬 男女とワルキューレ)
  2) かぶとをつけている騎馬(ランスナイト男女・アクスナイト男女)はかぶとを外し、新しく髪を描く
"""
import mounted, bosses
from mounted import mframe, RUN

# ---------------- かぶとを外した頭 ----------------
# ランスナイト(男)ハロルド:茶色の短い髪(後ろへなでつけ、えりあしが少し長い)
HEAD_LK = [
    "...KKKKKK....",
    "..KHHHHHhK...",
    ".KHHHHHHHhK..",
    "KHHHHHHHHHhK.",
    "KHHHHHHHHHHK.",
    "KHHHHHSHHSSK.",
    "KHHHSSSSSES..",
    ".KHHSSSSSES..",
    ".KKHsSSSSSSS.",
    "..K.ssSSSSs..",
    ".....sssSs...",
    ".......ss....",
]
# アクスナイト(男)ダリオ:こげ茶の短いくせ毛とひげ
HEAD_AK = [
    "..K.KKK.K....",
    "..KKHHHKHK...",
    ".KHHHHHHHhK..",
    "KHHHHHHHHHhK.",
    "KHHHHHHHHHHK.",
    "KHHHHSSHHSSK.",
    ".KHHSSSSSES..",
    "..KHSSSSSES..",
    "...KDSSSSSSS.",
    "...dDDDSDDD..",
    "....dDDDDD...",
    ".....ddDd....",
]
# アクスナイト(女)イルゼ:銀色のまっすぐな長い髪(背中まで)
HEAD_AKF = [
    "....KKKKKK...",
    "..KKHhhHHhK..",
    ".KHhHHHHhHhK.",
    ".KHHHHHHHHhhK",
    ".KHHHHHHHHHhK",
    ".KHHHHSHHHSSK",
    ".KHHHSSSSSKS.",
    ".KHHHSSSSSES.",
    ".KHHHSSSSSES.",
    ".KHHHsSSSSSS.",
    ".KHH.KssSSRs.",
    ".KK.....sss..",
]
LONG = {
    'hang': ([
        ".KK.",
        "KHHK",
        "KHhK",
        "KHhK",
        "KHhK",
        "KHhK",
        "KHHK",
        "KHhK",
        ".KK.",
    ], -7, -31),
    'flow': ([
        "......KKKK.",
        "...KKKHHHhK",
        ".KKHHHHHhh.",
        "KHHHHhhKK..",
        ".KKKK......",
    ], -13, -33),
}


def _helmets_off():
    LK, AK = mounted.LANCE_KNIGHT, mounted.AXE_KNIGHT
    LK['head'] = HEAD_LK
    LK['pal'] = dict(LK['pal'], h='#9a6e44')
    AK['head'] = HEAD_AK
    AK['pal'] = dict(AK['pal'], H='#4a2e1a', h='#6e4a2c')
    # ランスナイト(女)マリカ:金髪のポニーテール(赤いリボン)
    LKF = mounted.LANCE_KNIGHT_F
    LKF['head'] = mounted.FEM_HEAD
    LKF['tail'] = mounted.PONY
    LKF['pal'] = dict(LKF['pal'], r='#c8303a')
    AKF = mounted.AXE_KNIGHT_F
    AKF['head'] = HEAD_AKF
    AKF['tail'] = LONG
    AKF['pal'] = dict(AKF['pal'], K='#4e5470', H='#d4d8ec', h='#ffffff')


# ---------------- 追撃のコマ ----------------
def follow_sword(ch, f):
    # 振り下ろした剣を後ろ下へ流して構え直す → 馬が踏み込み、下から斜め上へ斬り上げる
    f['fback'] = mframe(ch, 'gather', (-4, -13), 153, lean=-2)
    f['fup'] = mframe(ch, 'brace', (12, -31), -45, lean=2)


def follow_lance(ch, f):
    # 槍を頭上へ引き上げて構え直す → 馬が前へ跳ねる勢いで、上から突き下ろす
    f['fover'] = mframe(ch, 'gather', (5, -38), 27, lean=-2)
    f['fdown'] = mframe(ch, 'g4', (13, -26), 27, lean=5)


def follow_axe(ch, f):
    # 叩き割った斧を返し、馬が踏み込みながら下から斜め上へすくい上げる → 振り抜く
    f['flow'] = mframe(ch, 'gather', (9, -12), 117, lean=3)
    f['fup'] = mframe(ch, 'brace', (11, -31), -63, lean=1)


def follow_bow(ch, f):
    # 馬を返して少し下がりながら矢をつがえる(駆けながら引きしぼる) → 振り向きざまに射る
    for i, p in enumerate(RUN):
        f['raim%d' % (i + 1)] = mframe(ch, p, (13, -21), 1, lean=0, pull=(1, -21))


def add_all():
    _helmets_off()
    for name, ch, fn, src in (
        ('sknight', mounted.SWORD_KNIGHT, follow_sword, mounted.frames_sknight),
        ('sknight_f', mounted.SWORD_KNIGHT_F, follow_sword, mounted.frames_sknight),
        ('lknight', mounted.LANCE_KNIGHT, follow_lance, mounted.frames_lknight),
        ('lknight_f', mounted.LANCE_KNIGHT_F, follow_lance, mounted.frames_lknight),
        ('aknight', mounted.AXE_KNIGHT, follow_axe, mounted.frames_aknight),
        ('aknight_f', mounted.AXE_KNIGHT_F, follow_axe, mounted.frames_aknight),
        ('bknight', mounted.BOW_KNIGHT, follow_bow, mounted.frames_bknight),
        ('bknight_m', mounted.BOW_KNIGHT_M, follow_bow, mounted.frames_bknight),
    ):
        f = src(ch) if name in ('lknight', 'lknight_f', 'aknight', 'aknight_f') else mounted.FRAMES[name][1]
        fn(ch, f)
        mounted.FRAMES[name] = (ch, f)
    ch, f = bosses.MFRAMES['valkyrie']
    follow_sword(ch, f)
