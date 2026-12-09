# v1.9.10:漆黒の騎士の戦闘ドット(作り直し。オリジナルの見た目)
#  - 角ばった黒い全身鎧に白い線。目のすき間は赤
#  - 赤いマフラー(首に巻き、すそは後ろへなびく)と赤いマント
#  - 鎧をつけた太い脚(ひざ当て・すね当て・大きな鉄靴)と腰の草摺り
#  - 銀色の幅広い大剣(両手持ち)
import fighter
from fighter import Ray, snap, _hand, _arm

PAL = {
    # 鎧:黒(I 明るい面 / i 影 / e つや)と白い線(Z / z)
    'I': '#2c2c36', 'i': '#15151c', 'e': '#4a4a5a', 'Z': '#eef0f6', 'z': '#9ea2b2',
    'U': '#262630', 'u': '#121218', 'v': '#4a4a5a', 'k': '#060608', 'R': '#ff2a2a',
    # 手(こぶし)も鎧の色
    'S': '#2c2c36', 's': '#15151c', 'E': '#ff2a2a',
    # 脚
    'P': '#2c2c36', 'p': '#15151c', 'Q': '#0e0e13',
    'W': '#24242e', 'w': '#101016', 'V': '#08080b',
    # 赤いマフラー(X / x)と赤いマント(C / c / D 裏地)
    'X': '#e0262c', 'x': '#8e1218', 'C': '#c41e26', 'c': '#7a0e14', 'D': '#4a070b',
    # 銀の大剣:M 光る刃 / A 刃 / m 影 / G g つばと柄頭(銀) / J 柄
    'M': '#f4f7fb', 'A': '#b4bccb', 'm': '#7c8597', 'O': '#4c5466', 'G': '#e8b840', 'g': '#8a6420', 'J': '#3a3440', 'N': '#40d880',
    'Y': '#eef0f6', 'y': '#9ea2b2',
}

# 頭:角ばった兜(上が平ら・前へ突き出たまびさし・あごの角)。白い線でふちどり
HEAD = [   # 5回目(ガトー指示):長細くシュッとした兜。上にとさか、前は縦のすき間(赤い目)。2段高い(head_dy=-2)
    ".....ZZ......",
    "....ZUUZ.....",
    "...ZUUUUZ....",
    "..ZUUvUUUZ...",
    "..zUUvUUUUZ..",
    "..zUUUUUUZZZ.",
    "..zUUUUUkkkkZ",
    "..zUUUUUkRRkZ",
    "..zUUUUUkZkZZ",
    "..zUUUUUkZkZ.",
    "..zUUUUUUUUZ.",
    "..zUUUUUUUZ..",
    "...zzzZZZZ...",
    "..XXXXXXXXXx.",
]

# 胴:赤いマフラー(首)・角ばった胸当て(前と下のふちに白い線)・腹の板・白い帯
TORSO = [
    ".xXXXXXXXXXx.",
    "..xxXXXXXxx..",
    "iIIIIIIIIIZIi",
    "iIeeIIIIIIZIi",
    "iIIIIIIIIIZIi",
    "izZZZZZZZZZIi",
    ".iIIIIIIIIIi.",
    ".zzzzzzzzzzz.",
    ".iIIIIIIIIIi.",
    ".iIIIIIIIIIi.",
    "..iIIIIIIIi..",
]

# 肩当て:大きく角ばった板。上と前のふちが白い線
PAULDRON = [
    "ZZZZZZZ.",
    "ZIIeIIIZ",
    "ZIIIIIIZ",
    "zIIIIIIz",
    ".iiiiii.",
]

# マント:両肩から背中へ。立ちはかかとの近くまで、動くと後ろへ大きく流れる(D は裏地)
CAPE = {
    'hang': ([
        ".......CC",
        "......CCc",
        ".....CCCc",
        "....CCCCc",
        "...CCCCcc",
        "...CCCCcc",
        "..CCCCCcc",
        "..CCCCCcc",
        "..CCCCCcc",
        ".CCCCCCcc",
        ".CCCCCccc",
        ".CCCCCccc",
        "CCCCCCccc",
        "CCCCCCcc.",
        "CCCCCCcc.",
        "CCCcCCcc.",
        "CcCcCcc..",
        "c.c.cc...",
    ], -12, -23),
    'flow': ([
        "..............CC",
        "............CCCc",
        "..........CCCCcc",
        "........CCCCCcc.",
        "......CCCCCCcc..",
        ".....CCCCCCcc...",
        "....CCCCCCcc....",
        "...CCCCCDDc.....",
        "..CCCCCDDc......",
        "..CCCCDDc.......",
        ".CCCCDDc........",
        ".CCCDDc.........",
        "CCCDcc..........",
        "CCc.c...........",
        "Cc..............",
    ], -18, -23),
}

# マフラーのすそ:首の後ろから。立ちは背中に垂れ、動くと後ろへ横に流れる(マントの上に描く)
SCARF = {
    'hang': ([
        "XXx.",
        "XXx.",
        ".XXx",
        ".XXx",
        ".Xxx",
        "..Xx",
        "..xx",
    ], -6, -24),
    'flow': ([
        "........XXX",
        "...XXXXXXXx",
        "XXXXXxxxxx.",
        ".XXxx..XXx.",
        "...XXXXxx..",
        "......xx...",
    ], -15, -25),
}


def back_fn(cv, hair, lean, hy2):
    rows, tx, ty = SCARF[hair]
    cv.stamp(rows, tx + lean, ty + hy2)


# ---------------- 鎧の太い脚 ----------------
def armored_leg(cv, hip, knee, foot, near):
    """股→ひざ→足首を太く(5ドット)。手前の脚だけ ひざ当てとすね当ての白い線、奥の脚は暗い色だけ。大きな鉄靴"""
    P, p = ('P', 'p') if near else ('Q', 'Q')
    Wc, wc = ('W', 'w') if near else ('V', 'V')
    ax, ay = foot[0], foot[1] - 4
    cv.line(hip[0], hip[1], knee[0], knee[1], P, p, 5)
    cv.line(knee[0], knee[1], ax, ay, P, p, 5)
    kx, ky = int(round(knee[0])), int(round(knee[1]))
    fx, fy = foot
    # 鉄靴:かかとから つま先まで 7ドット、高さ4。つま先は前へとがる
    for yy in (-4, -3, -2, -1):
        for xx in range(-2, 3):
            cv.put(fx + xx, fy + yy, wc if xx == -2 else Wc)
    for xx in range(-2, 5):
        cv.put(fx + xx, fy, wc)
    cv.put(fx + 3, fy - 1, Wc); cv.put(fx + 4, fy - 1, Wc); cv.put(fx + 3, fy - 2, Wc)
    Z = 'Z' if near else 'z'        # 奥の脚は灰色の線(暗くても形がわかるように)
    # すね当ての前の線(ひざの下から足首まで)
    n = max(abs(ax - kx), abs(ay - ky), 1)
    for i in range(2, n + 1):
        x, y = kx + (ax - kx) * i / n, ky + (ay - ky) * i / n
        cv.put(x + 2, y, Z)
    # ひざ当て:横長の板(上が線)
    for dx in range(-2, 4):
        cv.put(kx + dx, ky - 1, Z)
        if near:
            cv.put(kx + dx, ky, 'e' if dx < 3 else 'Z')
    if near:
        cv.put(kx - 2, ky, 'p')
    # 靴の口とつま先の線
    for xx in range(-2, 3):
        cv.put(fx + xx, fy - 4, Z)
    cv.put(fx + 3, fy - 2, Z); cv.put(fx + 4, fy - 1, Z)


def hip_fn(cv, hip_y, knees, lean):
    """腰の草摺り:前に角ばった板(下のふちが白い線)。太ももの付け根をおおう"""
    x0 = -1 + lean // 2
    for y in range(4):
        for x in range(x0, x0 + 6):
            c = 'z' if y == 3 else ('i' if x == x0 else 'I')
            cv.put(x, hip_y + y, c)


# ---------------- 銀の大剣 ----------------
def great_arm(cv, ch, sx, sy, hx, hy, ang, arm=True, **kw):
    """5回目(ガトー指示・参考画像の方向性):白く輝く幅広の大剣。刃は根元で5ドットの幅、先へ向かって細くなる。
    金の十字のつば(両端が刃のほうへ曲がる・真ん中に緑の宝石)、長い金の柄と柄頭"""
    hx, hy = int(round(hx)), int(round(hy))
    d = snap(ang)
    r = Ray(hx, hy, d)
    blade = ch['blade']
    ox, oy = r.shade()
    # 長い金の柄(帯の模様)と柄頭
    for i in range(-r.steps(7), r.steps(2) + 1):
        x, y = r.at(i)
        c = 'G' if i % 2 else 'g'
        cv.put(x, y, c); cv.put(x + ox, y + oy, 'g')
    x, y = r.at(-r.steps(7) - 1)
    cv.put(x, y, 'G'); cv.put(x + ox, y + oy, 'G'); cv.put(x - ox, y - oy, 'g')
    x, y = r.at(-r.steps(7) - 2)
    cv.put(x, y, 'g')
    i0, i1 = r.steps(4), r.steps(blade + 3)
    n = i1 - i0
    for i in range(i0, i1 + 1):
        x, y = r.at(i)
        t = (i - i0) / max(1, n)
        w = 2 if t < 0.62 else (1 if t < 0.92 else 0)      # 幅:5 → 3 → 1(先)
        # 6回目(ガトー指示):銀色に見えるよう、明るい刃先・光の筋・灰色の面・暗い影の濃淡にする
        cv.put(x, y, 'A' if w >= 1 else 'M')
        if w >= 1:
            cv.put(x - ox, y - oy, 'M'); cv.put(x + ox, y + oy, 'm')
        if w >= 2:
            cv.put(x - 2 * ox, y - 2 * oy, 'A'); cv.put(x + 2 * ox, y + 2 * oy, 'O')
    x, y = r.at(i1 + 1)
    cv.put(x, y, 'A')
    # 金の十字のつば:刃に直角に両側5、両端は刃のほうへ1ドット曲がる。真ん中に緑の宝石
    gx, gy = r.at(r.steps(3))
    g = Ray(gx, gy, (-d[1], d[0]))
    for k in range(-5, 6):
        x, y = g.at(k)
        cv.put(x, y, 'G' if k < 1 else 'g')
        if abs(k) <= 3:
            cv.put(x + ox, y + oy, 'g')
    for k in (-5, 5):
        x, y = g.at(k)
        fx, fy = r.at(1)
        bx, by = r.at(0)
        cv.put(x + (fx - bx), y + (fy - by), 'G')
    cv.put(gx, gy, 'N')
    if arm:
        _arm(cv, ch, sx, sy, hx, hy)
    _hand(cv, hx, hy)


fighter.WEAPONS['great'] = great_arm

KURO = {
    'name': 'kuro', 'weapon': 'great', 'blade': 24, 'head_dy': -2, 'thin': False, 'two_hand': 3, 'arm': ('I', 'i'),
    'pal': PAL, 'head': HEAD, 'torso': TORSO, 'cape': CAPE, 'pauldron': PAULDRON,
    'back_fn': back_fn, 'leg_fn': armored_leg, 'hip_fn': hip_fn,
    'fist_outline_on': 'SsTtIi',
}


def frames_kuro(ch):
    """v1.9.10:漆黒の騎士のコマ。大剣の振り下ろし・月光などは frames_great のまま使い、
    ふだんの構えと歩き・片手の振りかぶり・追撃の突きのコマを足す(ガトー指示:重く、ゆっくり)"""
    import bosses
    from fighter import frame
    f = bosses.frames_great(ch, flow=True)
    one = dict(ch, two_hand=0)        # 片手で持つコマ(奥の手は下ろす)
    hang = (7, -12)                   # 腕をまっすぐ斜め下へ伸ばした手の位置
    f.update({
        # 待機:構えない。手前の腕をまっすぐ斜め下に伸ばし、大剣の先を前の地面近くへ下ろす
        'idle':  frame(one, 'stand', hang, 27, back=(-4, -11)),
        # 歩き:大剣を下ろしたまま、どっしり一歩ずつ(体が少し上下する)
        'run1':  frame(one, 'run1', (8, -12), 27, back=(-5, -11)),
        'run2':  frame(one, 'stand', (7, -11), 27, hy=1, back=(-4, -10)),
        'run3':  frame(one, 'run3', (8, -12), 27, back=(-3, -11)),
        'run4':  frame(one, 'stand', (7, -11), 27, hy=1, back=(-4, -10)),
        # 通常攻撃:片手で大剣を頭の上へ持ち上げる → タメ(少し反る) → 力強く振り下ろす
        'lift':  frame(one, 'stand', (5, -30), -63, lean=-1, back=(-4, -11)),
        'hold':  frame(one, 'back', (-7, -33), -153, lean=-4, back=(-5, -12)),   # 4回目:頭の後ろまで深く振りかぶる
        'smash': frame(one, 'lunge', (13, -16), 27, lean=4, back=(-6, -14), hair='flow'),
        # 追撃:一歩下がる → 剣を横に寝かせて腰を後ろへ引きタメる → 踏み込んで突き刺す
        'stepb': frame(one, 'back', (6, -12), 27, lean=-1, back=(-5, -11)),
        'pull':  frame(ch, 'low', (-6, -17), 0, lean=-4, hy=1),
        'stab':  frame(ch, 'lunge', (15, -18), 0, lean=5, hair='flow'),
        # 5回目(月光):3回転目で腰を落として両手で頭上に力強く構える → 高速で縦に叩き割る
        'lraise': frame(ch, 'low', (-2, -36), -117, lean=-2, hy=1),
        'vsplit': frame(ch, 'lunge', (13, -20), 45, lean=5, hair='flow'),
    })
    f.update(walk_frames(ch))   # 3回目:踏みしめる歩き
    return f


# v1.9.10(3回目):踏みしめる歩き。立ち足は地面から動かさず(体が前へ出るぶん、足のマスの中の位置が後ろへずれる)、
#   振り出す足はひざを高く上げて前へ運び、ずしんと下ろす。1歩=14ドット前へ進む。
#   stA=手前の足が前・stB=奥の足が前(どちらも着地して腰を落とした形)
#   s1_*=奥の足を振り出す(stA→stB)、s2_*=手前の足を振り出す(stB→stA)。体の前への進み:0,4,7,10,14
def _walk_legs():
    plant = [(8, 0), (4, 0), (0, 0), (-4, 0), (-8, 0)]
    swing = [None, ((3, -10), (-2, -5)), ((9, -10), (8, -5)), ((11, -7), (12, -2)), None]
    def pl(f):
        return ((f[0] + 1, -6), f)
    legs = {
        'stA': (pl((8, 0)), pl((-8, 0)), 0),
        'stB': (pl((-8, 0)), pl((8, 0)), 0),
    }
    for i in (1, 2, 3):
        legs['s1_%d' % i] = (pl(plant[i]), swing[i], 0)     # 奥の足を振り出す
        legs['s2_%d' % i] = (swing[i], pl(plant[i]), 0)     # 手前の足を振り出す
    return legs


fighter.LEGS.update(_walk_legs())


def _legs_on_top(legs):
    """歩きのコマ:両脚を胴・剣の上に描き直す(踏み出す脚が胴や剣に隠れないように)。
    奥の脚 → 手前の脚 の順に重ね、最後に草摺り"""
    (nk, nf), (fk, ff), up = fighter.LEGS[legs]
    def post(cv, lean, hy2):
        armored_leg(cv, (-1 + lean // 2, -13 + hy2), (fk[0], fk[1] + up), (ff[0], ff[1] + min(up, 0)), False)
        armored_leg(cv, (1 + lean // 2, -13 + hy2), (nk[0], nk[1] + up), (nf[0], nf[1] + min(up, 0)), True)
        hip_fn(cv, -13 + hy2, None, lean)
    return post


def walk_frames(ch):
    from fighter import frame
    one = dict(ch, two_hand=0)
    f = {
        'stA': frame(one, 'stA', (7, -12), 27, back=(-4, -11)),
        'stB': frame(one, 'stB', (7, -12), 27, back=(-4, -11)),
    }
    for s in ('s1', 's2'):
        for i, (hy, ln) in zip((1, 2, 3), ((0, 1), (0, 1), (0, 1))):   # 4回目:体は上下させず水平に
            k = '%s_%d' % (s, i)
            f[k] = frame(one, k, (7 + ln, -12), 27, lean=ln, hy=hy, back=(-4, -11), post=_legs_on_top(k))
    return f
