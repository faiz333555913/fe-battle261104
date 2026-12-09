# 2人の剣士の手描きパーツ（頭・胴・髪）と色。1文字＝1ドット、右向き
from fighter import build_frames

# ---------------- 男剣士アレン ----------------
# v1.9.7:ガトー指示で作り直し(前は短髪と鉢巻で、額が広く中年に見えた)。
#   若々しい長髪(前髪で額をかくし、後ろ髪は背中まで)・赤いロングコート(金の縁どり・白いタイ)のクールな剣士。オリジナルのデザイン
MALE = {
    'name': 'male',
    'pal': {
        'K': '#0e1220', 'H': '#262c48', 'h': '#4e5c8c',          # 長い黒髪(青いつや)。好きな色で差し替わる
        'S': '#f6cfa6', 's': '#d49870', 'E': '#1a1428', 'e': '#ffffff',
        'B': '#c42a36', 'b': '#7a1622', 'L': '#f06a6a',          # 赤いコート
        'T': '#f0c850', 't': '#a07820',                          # 金の縁どり
        'D': '#f6f2ec', 'd': '#b8b0b4',                          # 白いタイ
        'P': '#2e2a3c', 'p': '#1a1626', 'Q': '#110e1a',          # 黒いズボン
        'W': '#3e2c2c', 'w': '#241618', 'V': '#120a0c',          # 黒茶のブーツ
        'Y': '#2a1a22', 'y': '#140c12',                          # 黒い帯
        'R': '#d03440', 'r': '#80202c',
        'M': '#f4f8ff', 'm': '#b0bcd4', 'n': '#6a7690', 'G': '#f0c850', 'g': '#a07820', 'U': '#3a1a18',
    },
    'blade': 14, 'thin': False,
    'head': [
        "....KKKKK....",
        "..KKHHHHHKK..",
        ".KHHHHHHHhhK.",
        "KHHHHHHHHHhhK",
        "KHHHHHHHHhHhK",
        "KHHHHHHHhShHh",
        "KHHHHHhSSKKS.",
        "KHHHHhSSSeES.",
        "KHHHHhSSSSESS",
        ".KHHHhsSSSSS.",
        ".KHHHhssSSs..",
        "..KHH..ss....",
    ],
    'torso': [
        "...TtBBBDT..",
        "...bbBBBDDLB",
        "...bbBBBBDBB",
        "..bbbBBBBTBB",
        "..bbbBBBBTBB",
        "..bbbBBBBTBb",
        "..yYYYYYYTYy",
        "..bbBBBBBTbb",
        "..bbBBBBBTb.",
        "..bbbBBBTbb.",
        "..tbbbbbTbb.",
    ],
    # 長い後ろ髪(結ばずに下ろした髪。頭の後ろ全体から背中まで)
    'tail': {
        'hang': ([
            "...KH",
            "..KHH",
            ".KHHH",
            ".KHHh",
            "KHHHh",
            "KHHHh",
            "KHHHh",
            "KHHHh",
            "KHHh.",
            "KHHh.",
            "KHHhh",
            "KHhKh",
            "KhKh.",
            "K.K..",
        ], -9, -32),
        'flow': ([
            "......KKHH",
            "....KKHHHH",
            "..KKHHHHHH",
            ".KHHHHhHHH",
            "KHHHHhHHHH",
            "KHHHhHHHHH",
            ".KHHHHHHHH",
            "KHHhHHHHH.",
            "KHHHHHHh..",
            ".KHhKHHh..",
            "KHh.KHh...",
            "Kh..Kh....",
            "K...K.....",
        ], -14, -34),
    },
    # コートのすそ(体の後ろ)
    'cape': {
        'hang': ([
            ".bB",
            "bbB",
            "bbB",
            "bbB",
            "bbb",
            "Tt.",
        ], -7, -13),
        'flow': ([
            "....bB",
            "..bbbB",
            ".bbbB.",
            "Ttt...",
        ], -9, -13),
    },
}

# ---------------- 女剣士 ----------------
# 黒髪ポニーテール・紫の上着・白い帯・黒いズボン・茶色のブーツ・細身の剣
FEMALE = {
    'name': 'female',
    'pal': {
        'K': '#141020', 'H': '#2c2840', 'h': '#55507a',          # 黒髪（青みのつや）
        'S': '#f6d0aa', 's': '#d49a72', 'E': '#2a1a3a', 'e': '#f4f4fa',
        'B': '#7a3cb4', 'b': '#4c2278', 'L': '#a872dc',          # 紫の上着
        'P': '#3e3850', 'p': '#24202e', 'Q': '#141018',          # 黒いズボン（奥の脚はさらに暗く）・籠手
        'W': '#9a6034', 'w': '#56321a', 'V': '#3a2010',          # 茶色のブーツ
        'Y': '#f2f2f8', 'y': '#b4b4c8',                          # 白い帯
        'R': '#d84a8a', 'r': '#8a2a5a',                          # 口もと・髪ひも
        'M': '#f8fbff', 'm': '#c0cadc', 'n': '#7a86a0',          # 細身の刃
        'G': '#d8c070', 'g': '#8a7430', 'U': '#6a3a1c',          # つば・柄
    },
    'blade': 16, 'thin': True, 'bracer': True,
    'head': [
        "....KKKKKK...",
        "..KKHHHHHhK..",
        ".KHHHHHHHHhK.",
        ".KHHHHHHHHhhK",
        ".KHHHHHHHHHhK",
        ".KHHHHSHHHSSK",
        ".KHHHSSSSSKS.",
        ".KHHHSSSSSES.",
        "..KHHSSSSSES.",
        "..KHHsSSSSSS.",
        "...KHssSSRs..",
        "....K..sss...",
    ],
    'torso': [
        "....bBBBLL..",
        "...bbBBBBLB.",
        "...bbBBBBBLB",
        "...bbBBBBBBB",
        "...bbBBBBBBB",
        "...bbBBBBBBb",
        "..yyYYYYYYYy",
        ".yybbBBBBBbb",
        ".y.bbBBBBBbb",
        "..bbBBBBBBBb",
        "..bbbbbbbbbb",
    ],
    # ポニーテール（頭の後ろ）: (絵, 左上x, 左上y) 体の基準からの位置
    'tail': {
        'hang': ([
            "....rrK",
            "...KHHK",
            "..KHHhK",
            "..KHHh.",
            ".KHHH..",
            ".KHHh..",
            ".KHHh..",
            "KHHH...",
            "KHHh...",
            "KHH....",
            ".KH....",
            ".KK....",
            "..K....",
        ], -9, -34),
        'flow': ([
            "..........rrK",
            "......KKKHHHK",
            "...KKHHHHHHh.",
            ".KKHHHHhhHh..",
            "KHHHHHKK.....",
            "KHHhKK.......",
            ".KK..........",
        ], -16, -34),
    },
}

FRAMES_M = build_frames(MALE)


# v1.9.7:通常攻撃「円を描くようにジャンプ→振り下ろす」の回転のコマ(ひざを抱えた姿を90度ずつ回す)
def _rolls(fr, ch=None):
    import fighter
    fighter.LEGS.setdefault('tuck', (((10, -12), (4, -6)), ((8, -11), (2, -5)), 0))
    g = fighter.frame(ch or MALE, 'tuck', (8, -22), 20, lean=3, hy=0, back=(6, -19), hair='flow')
    pts = [(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c != '.']
    cx = round((min(p[0] for p in pts) + max(p[0] for p in pts)) / 2)
    cy = round((min(p[1] for p in pts) + max(p[1] for p in pts)) / 2)
    fr['tuck'] = g
    for n in range(4):
        out = [['.'] * fighter.W for _ in range(fighter.H)]
        for x, y in pts:
            dx, dy = x - cx, y - cy
            for _ in range(n):
                dx, dy = -dy, dx          # 右向きで前へ回る(画面で時計回り)
            X, Y = cx + dx, cy + dy
            if not (0 < X < fighter.W - 1 and 0 < Y < fighter.H):
                raise fighter.Clip(('roll', n))
            out[Y][X] = g[y][x]
        fr['roll%d' % (n + 1)] = out


_rolls(FRAMES_M)
FRAMES_F = build_frames(FEMALE)
_rolls(FRAMES_F, FEMALE)   # v1.9.7:必殺の最後の回転ジャンプ
# 必殺の最後の突きの構え(剣を顔の横まで引いて刃を水平に、奥の手を刃先に添える。ガトー指示)
import fighter as _f
FRAMES_F['gatotsu'] = _f.frame(FEMALE, 'low', (-8, -21), 0, lean=1, hy=1, back=(10, -19), arm_behind=True, hair='flow')
# 分身の前のポーズ(相手に背を向け、剣を顔の前に立てる。ガトー指示)
FRAMES_F['backpose'] = _f.frame(FEMALE, 'stand', (5, -19), -90, back=(-3, -14))
# 分身の突き:剣先を相手に向ける(斜め上から突き下ろす角度ごと。0度はふつうの thrust を使う)
for _a, (_h, _l) in {27: ((13, -17), 4), 45: ((11, -17), 4), 63: ((8, -20), 3), 90: ((5, -22), 1)}.items():
    FRAMES_F['cthr%d' % _a] = _f.frame(FEMALE, 'run2', _h, _a, lean=_l, back=(-6, -18), hair='flow')

if __name__ == '__main__':
    import sys
    from fighter import preview
    preview([(MALE, FRAMES_M), (FEMALE, FRAMES_F)], sys.argv[1] if len(sys.argv) > 1 else 'preview.png')

# ---------------- 旧剣士(男) ----------------
# v1.9.6 までの剣士(男)の見た目(短髪・鉢巻・青い服)。戦闘アニメの設定「旧剣士(男)」がONのとき使う(ガトー指示)。
# ふだんの動きも v1.9.6 のまま。流星・追撃の必殺だけ新しい動き(回転のコマ roll1〜4 を追加)
MALE_OLD = {
    'name': 'male',
    'pal': {
        'K': '#4a2414', 'H': '#7a3e1c', 'h': '#b0642c',
        'S': '#f4c89c', 's': '#d08e64', 'E': '#1e1a2a', 'e': '#ffffff',
        'B': '#3a64c8', 'b': '#26428e', 'L': '#7aa0f0',
        'P': '#4a4468', 'p': '#2c2842', 'Q': '#1e1a2e', 'W': '#8a5632', 'w': '#4a2a18', 'V': '#3a2414',
        'Y': '#e0b040', 'y': '#9a6e20', 'R': '#d03440', 'r': '#80202c',
        'M': '#f4f8ff', 'm': '#b0bcd4', 'n': '#6a7690', 'G': '#f0c850', 'g': '#a07820', 'U': '#5a3018',
    },
    'blade': 14, 'thin': False,
    'head': [
        ".....KKKKK...",
        "...KKHHHhhK..",
        "..KHHHHHHhhK.",
        "..KHHHHHHHhhK",
        "rRRRRRRRRRRRK",
        "r.RKHHSSSSSS.",
        "...KHSSSSSES.",
        "...KHSSSSSEs.",
        "...KHsSSSSSSS",
        "....KssSSSSs.",
        ".....sssSss..",
        ".......ss....",
    ],
    'torso': [
        "..rRbBBBBLLB",
        ".rRbbBBBBBLB",
        ".rRbbBBBBBBB",
        "rRRbbBBBBBBB",
        "rR.bbBBBBBBB",
        "r..bbBBBBBBb",
        "r..yYYYYYYYy",
        "...bbBBBBBbb",
        "...bbBBBBBb.",
        "...pbbBBbbb.",
        "...ppPPPPpp.",
    ],
}

FRAMES_M_OLD = build_frames(MALE_OLD)
_rolls(FRAMES_M_OLD, MALE_OLD)
