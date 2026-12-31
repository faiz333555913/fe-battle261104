# v1.9.10:アシュナードの戦闘ドット(作り直し。オリジナルの見た目)
#  - 黒い竜に乗る(竜騎士の飛竜の形をもとに、黒いうろこ・赤黒い翼の膜・赤い目・赤いとげと角を足す)
#  - 乗り手はこれまでのアシュナード(金の冠のかぶと・赤い髪とひげ・赤黒の鎧)に深紅のマント
#  - 剣は長く、峰がぎざぎざの大剣(片手で振るう)
import fighter
from fighter import Ray, snap, _hand, _arm
from mounted import mframe
import flyer
from flyer import DRAGON, DLEGS, _dleg, FLAP, DBIT, MFOOT
from mounted import Body, capsule, ellipse, fill_shape
import bosses

# 黒い竜
BLACK_DRAGON = {
    '1': '#4a4656', '2': '#2a2834', '3': '#16141c', '&': '#060509',      # 黒いうろこ
    '%': '#7a2a2a', '#': '#461418',                                      # 腹は赤黒いうろこ
    '@': '#b0202c', '!': '#ff4020',                                      # とげ・角は赤、目は赤く光る
    '*': '#3c3248', '=': '#231c2c', '$': '#0a080c',                      # 翼:黒紫の膜・黒い骨
    '7': '#7a1018', '8': '#e0b040', '9': '#2a1a14', '0': '#c8ccd8',      # 深紅の鞍・金の縁
}

# 剣:長く、峰がぎざぎざ。刃は赤みがかった鋼、真ん中に深紅の溝、刃先は明るく光る
SWORD = {'M': '#fff4f0', 'A': '#c8a8aa', 'm': '#6a3a42', 'N': '#e8d4d4', 'O': '#a01c28', 'J': '#2a1a14', 'G': '#f0c850', 'g': '#9a7020'}

# 2回目(ガトー指示):黒いごわごわのマント。毛皮のように ふちがぎざぎざで、すじ(D)が入る
CAPE = {
    'hang': ([
        "..C.CC.",
        ".CCCCCc",
        "CCDCCcc",
        "CCCDCcc",
        "CDCCDcc",
        "CCDCCcc",
        "CCCDCcc",
        "CDCCcDc",
        "CCDCcc.",
        "CcCDcc.",
        "CCDCcc.",   # v2.0.9:藍色の毛皮のマントを長く(鞍のあたりまで。ガトー指示)
        "CDCCDc.",
        "CCDCcc.",
        "CcCDcc.",
        "C.cCc.c",
        "c..c...",
    ], -10, -25),
    'flow': ([
        ".............C.CC",
        ".........CCCCCCCc",
        "......CCDCCCDCcc.",
        "...C.CCCDCCCDcc..",
        "..CCDCCCCDccc....",
        ".CCCCDCcccDc.....",
        "CCDCCcc.c..c.....",
        "CCCDcc...........",   # v2.0.9:長く
        "CDCCcDc..........",
        "C.CcDc...........",
        "c..c.............",
    ], -19, -25),
}

# 胴:えりと両肩に黒い毛皮(ごわごわのマントの続き)
TORSO = [
    "CCDCCIGICCDC.",
    "CDCeIIGIIICCc",
    "iCeIIIGIIIIIi",
    "iIIIIGGGIIIIi",
    ".iIIIIGIIIIi.",
    ".iIIIIIIIIIi.",
    ".yYYYYYYYYYy.",
    ".iIIIIIIIIIi.",
    ".iIIiIIIiIIi.",
    ".iiIIiiiIIii.",
    "..iiIIIIIii..",
]


# ---------------- 2回目:もっとマッシブな黒い竜 ----------------
#   竜騎士の飛竜より 胴・胸・首・頭・脚・しっぽを太く大きく、翼も大きく。背中が高くなるので鞍も上げる
SADDLE2 = (-2, -38)


def draw_black_back(cv, pose, P):
    h = DRAGON[pose]
    B = Body(h['ang'], (0, -26), 0, h['dy'])
    C = ('1', '2', '3')
    capsule(cv, B, (-13, -27), (-26, -24), 7, 5, C)            # 太いしっぽ
    capsule(cv, B, (-26, -24), (-37, -26), 5, 3, C)
    capsule(cv, B, (-37, -26), (-44, -32), 3, 1, C)
    for (x, y) in ((-18, -33), (-23, -30), (-28, -29), (-33, -29), (-38, -31)):   # しっぽの上のとげ(ふちに付ける)
        X, Y = B.T(x, y); cv.put(X, Y, '@'); cv.put(X, Y - 1, '@'); X, Y = B.T(x, y + 1); cv.put(X, Y, '@')
    hind, front = DLEGS[h['legs']]
    _dleg(cv, B, [(-6, -24)] + hind[1:], [5, 3.2, 2.2, 1.6], ('3', '3', '&'), '@')
    _dleg(cv, B, [(9, -24)] + front[1:], [3.4, 2.2, 1.5], ('3', '3', '&'), '@')
    return B


def draw_black_front(cv, pose, P, B):
    h = DRAGON[pose]
    nx, ny = h['nod']
    C = ('1', '2', '3')
    ellipse(cv, B, -1, -27, 15, 9, C)           # 胴(太い)
    ellipse(cv, B, 11, -29, 9, 9, C)            # 厚い胸
    fill_shape(cv, B, (-16, -24, 14, -18), lambda x, y: ((x + 1) / 15) ** 2 + ((y + 27) / 9) ** 2 <= 1 and y >= -22.5,
               lambda x, y: '#' if y > -20 else '%')
    for i in range(-12, 15, 3):
        X, Y = B.T(i, -20); cv.put(X, Y, '#')
    # 太い首と大きな頭
    capsule(cv, B, (13, -33), (20, -43), 7, 5.2, C)
    capsule(cv, B, (20, -43), (23 + nx, -49 + ny), 5.2, 4.4, C)
    # v2.1.1:首に金の円い飾り(首輪の帯と、のどの前の円いメダル。ガトー指示)
    neck_ring(cv, B)
    hx, hy = 23 + nx, -52 + ny
    capsule(cv, B, (hx, hy), (hx + 12, hy + 3), 4.6, 2.6, C)          # 上あご
    capsule(cv, B, (hx + 1, hy + 4), (hx + 11, hy + 6), 2.6, 1.6, ('3', '3', '&'))   # 下あご
    capsule(cv, B, (hx - 1, hy - 3), (hx - 8, hy - 7), 1.6, 0.5, ('@', '@', '@'))     # 角(上)
    capsule(cv, B, (hx - 2, hy), (hx - 10, hy - 2), 1.4, 0.4, ('@', '@', '@'))        # 角(後ろ)
    for (x, y, c) in ((hx + 3, hy - 1, '!'), (hx + 4, hy - 1, '!'), (hx + 11, hy + 1, '&'), (hx + 5, hy + 4, '@'), (hx + 8, hy + 5, '@'), (hx + 2, hy + 5, '@')):
        X, Y = B.T(x, y); cv.put(X, Y, c)
    # 首すじと背中のとげ
    for (x, y) in ((16, -41), (18, -45), (20, -49), (12, -38), (7, -37), (-10, -37), (-14, -36)):
        X, Y = B.T(x, y); cv.put(X, Y, '@'); X, Y = B.T(x - 1, y - 1); cv.put(X, Y, '@'); X, Y = B.T(x - 1, y - 2); cv.put(X, Y, '@')
    # 太い脚
    hind, front = DLEGS[h['legs']]
    _dleg(cv, B, hind, [6, 4, 2.6, 1.8], C, '@')
    _dleg(cv, B, [(11, -24)] + front[1:], [4, 2.6, 1.8], C, '@')
    # 鞍(背中が高くなったぶん上げる)
    fill_shape(cv, B, (-8, -39, 5, -29), lambda x, y: -7 <= x <= 4 and -38 <= y <= -30 - (2 if x < -5 or x > 2 else 0),
               lambda x, y: '8' if y > -31.5 - (2 if x < -5 or x > 2 else 0) else '7')
    for x in range(-6, 4):
        X, Y = B.T(x, -39); cv.put(X, Y, '9')


def neck_ring(cv, B):
    import math
    (x0, y0), (x1, y1) = (16, -37), (22, -46)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2                       # 首の上のほう(剣と重ならないところ)
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    px, py = dy / L, -dx / L                                      # 首に直角(のどの前 = +x・+y の側)
    if px < 0:
        px, py = -px, -py
    for t in [k * 0.5 for k in range(-11, 12)]:                   # 首輪の帯(2ドットの幅)
        for w in (0, 1):
            X, Y = B.T(cx + px * t + dx / L * w, cy + py * t + dy / L * w)
            cv.put(X, Y, 'G' if w == 0 else 'g')
    mx, my = cx + px * 4.5, cy + py * 4.5                         # のどの前の円いメダル(半径2.5)
    for yy in range(-3, 4):
        for xx in range(-3, 4):
            r = math.hypot(xx, yy)
            if r <= 2.6:
                X, Y = B.T(mx + xx, my + yy)
                cv.put(X, Y, 'g' if r > 1.8 else ('G' if r > 0.8 else '8'))


def black_wing(cv, B, theta, near):
    flyer.wing(cv, B, (1, -37), theta, 46, 23, 'bat', near, ('*', '*', '=', '$', '$'))


def jagged_arm(cv, ch, sx, sy, hx, hy, ang, arm=True, **kw):
    """長い大剣:刃は3ドットの幅(刃先の光・刃・影)、峰に2歩ごとのぎざぎざ。先はとがる"""
    hx, hy = int(round(hx)), int(round(hy))
    d = snap(ang)
    r = Ray(hx, hy, d)
    blade = ch['blade']
    ox, oy = r.shade()
    for i in range(-r.steps(4), r.steps(2) + 1):
        x, y = r.at(i)
        cv.put(x, y, 'J'); cv.put(x + ox, y + oy, 'J')
    x, y = r.at(-r.steps(4) - 1)
    cv.put(x, y, 'G')
    i0, i1 = r.steps(4), r.steps(blade + 3)
    for i in range(i0, i1 + 1):
        x, y = r.at(i)
        left = i1 - i
        w = 2 if left >= 3 else (1 if left >= 1 else 0)
        cv.put(x, y, 'O' if (w == 2 and i0 + 1 <= i <= i1 - 5) else 'A')   # 真ん中の深紅の溝
        cv.put(x + ox, y + oy, 'M' if w >= 1 else 'A')                     # 刃先(光る)
        # v2.0.9:刃先の側にもノコギリの歯(刀身全体をぎざぎざに。ガトー指示)
        if w >= 1 and left >= 2 and (i - i0) % 3 == 1:
            cv.put(x + 2 * ox, y + 2 * oy, 'N')
        if w >= 2:
            cv.put(x - ox, y - oy, 'A')
            cv.put(x - 2 * ox, y - 2 * oy, 'm')                              # 峰
            # 峰のぎざぎざ:3歩ごとに外へ2ドットの三角の歯(のこぎり)
            k = (i - i0) % 3
            if left >= 3 and k == 0:   # v2.0.9:根もとから先まで(前は先の5歩は歯なし)
                cv.put(x - 3 * ox, y - 3 * oy, 'm')
                cv.put(x - 4 * ox, y - 4 * oy, 'N')
            elif left >= 3 and k == 1:
                cv.put(x - 3 * ox, y - 3 * oy, 'N')
    x, y = r.at(i1 + 1)
    cv.put(x, y, 'M')
    # つば:金、刃に直角に両側3
    gx, gy = r.at(r.steps(3))
    g = Ray(gx, gy, (-d[1], d[0]))
    for k in range(-3, 4):
        x, y = g.at(k)
        cv.put(x, y, 'G' if k < 1 else 'g')
    if arm:
        _arm(cv, ch, sx, sy, hx, hy)
    _hand(cv, hx, hy)


fighter.WEAPONS['jagged'] = jagged_arm

A = bosses.ASHNARD_V19
# v2.0.9:王冠を外す(ガトー指示)。冠のあった3段は、いちばん下だけ赤い髪の頭頂に(頭の高さは同じ)
HEAD_NO_CROWN = ["." * 13, "." * 13, "...KKHHHKK..."] + A['head'][3:]
# v2.1.6:髪を黒に、顔はゴツい短髪に(ガトー指示)。角ばったあご・太いまゆ・短いあごひげ(頭の高さ・首の位置は同じ)
HEAD_SHORT = [
    ".............",
    ".............",
    "...KKKKKKK...",
    "..KHHHHHHHhK.",
    ".KHHHHHHHHHK.",
    ".KHHHHSSSSSK.",
    ".KHHSssSSssS.",
    ".KHHSSSSSESS.",
    "..KHsSSSSSSSS",
    "..KsSSSSsssS.",
    "..KsSHHSSSHH.",
    "...KHHHHHHK..",
]
HAIR_BLACK = {'K': '#060608', 'H': '#1c1b22', 'h': '#3a3944'}
ASHNARD = {
    'name': 'ashnard', 'foot': (MFOOT[0] + 8, MFOOT[1]), 'cut': 27, 'cutx': 30,
    'weapon': 'jagged', 'blade': 28, 'arm': ('I', 'i'),
    'wing_fn': black_wing, 'poses': DRAGON, 'mount_back': draw_black_back, 'mount_front': draw_black_front,
    'saddle': SADDLE2, 'bit': (DBIT[0] + 2, DBIT[1] - 3),
    # 2回目:メダリオンの力で肌が緑に、目は金色に光る。マントは黒いごわごわ
    # v2.0.9:マントは藍色の毛皮に(ガトー指示)。変身前の肌は人の肌の色(battleanim.js ASH_HUMAN_PAL で変身前だけ変える)
    # v2.1.1:服(鎧・袖)を赤黒 → 黒に(ガトー指示。金の飾りはそのまま)
    'pal': dict(A['pal'], **BLACK_DRAGON, **SWORD, **{'C': '#33437e', 'c': '#1a2350', 'D': '#6676b4',
                                                     'S': '#7cba6a', 's': '#3e7a46', 'E': '#fff060',
                                                     'I': '#2e2c36', 'i': '#121016', 'e': '#585666'}, **HAIR_BLACK),
    'head': HEAD_SHORT, 'torso': TORSO,
    'tail': CAPE,
}


def frames_ashnard(ch):
    """黒い竜に乗るアシュナード。竜騎士と同じ はばたき・上昇・急降下のポーズに、長い大剣の構えを合わせる"""
    f = {}
    for i, w in enumerate(FLAP):
        f['fly%d' % (i + 1)] = mframe(ch, 'hover', (8, -14), 27, wing=w)          # 待機:大剣を前下へ下ろす
        f['run%d' % (i + 1)] = mframe(ch, 'ddive' if i % 2 else 'hover', (5, -14), 153, lean=2, wing=w)   # 突進:剣を後ろへ流す
    f['idle'] = f['fly1']
    f['raise'] = mframe(ch, 'drise', (-2, -34), -135, lean=-2, arm_behind=True, wing=75)
    f['swing'] = mframe(ch, 'ddive', (13, -18), 27, lean=3, wing=-25)
    f['follow'] = mframe(ch, 'ddive', (11, -15), 63, lean=4, wing=-25)
    f['hurt'] = mframe(ch, 'dshy', (5, -15), 27, lean=-3, wing=40)
    f['dodge'] = mframe(ch, 'drise', (4, -17), -45, lean=-4, wing=75)
    f['crouch'] = mframe(ch, 'drise', (6, -15), 153, lean=1, wing=30)
    f['soar'] = mframe(ch, 'drise', (0, -32), -117, lean=1, arm_behind=True, wing=75)
    f['plunge'] = mframe(ch, 'ddive', (13, -19), 45, lean=4, wing=60)
    # 追撃:下から返して斬り上げる
    f['low'] = mframe(ch, 'hover', (6, -12), 153, lean=2, wing=-25)
    f['upcut'] = mframe(ch, 'drise', (11, -28), -63, lean=2, wing=75)
    return f


# ---------------- v2.1.7:変身後のアシュナードを倒したとき(ガトー指示) ----------------
#   アシュナードだけが消え、乗っていた黒い竜(ラジャイオン)は乗り手のいないまま地面へ倒れる。
#   'dgone' = 被弾('hurt')と同じ姿勢の竜だけ(乗り手を消していく下じき)、'dfall' = 落ちていく途中、'ddown' = 地面に倒れた
DRAGON.setdefault('dfall', dict(ang=18, dy=0, nod=(4, 8), legs='hang'))
DRAGON.setdefault('ddown', dict(ang=6, dy=12, nod=(6, 14), legs='down'))
DLEGS.setdefault('down', ([(-7, -24), (-12, -20), (-17, -17), (-21, -16)], [(9, -24), (15, -21), (20, -20)]))


def dragon_only(ch, pose, wing):
    from mounted import Mounted, ROLE
    with Mounted():
        cv = fighter.Canvas()
        B = draw_black_back(cv, pose, ROLE)
        black_wing(cv, B, wing, False)
        draw_black_front(cv, pose, ROLE, B)
        black_wing(cv, B, wing, True)
        if pose == 'ddown':          # 目の光が消える(閉じた目)
            h = DRAGON[pose]
            hx, hy = 23 + h['nod'][0], -52 + h['nod'][1]
            for x in (hx + 3, hx + 4):
                X, Y = B.T(x, hy - 1); cv.put(X, Y, '3')
        return cv.outlined()


_frames_ashnard0 = frames_ashnard


def frames_ashnard(ch):  # noqa: F811
    f = _frames_ashnard0(ch)
    f['dgone'] = dragon_only(ch, 'dshy', 40)
    f['dfall'] = dragon_only(ch, 'dfall', 5)
    f['ddown'] = dragon_only(ch, 'ddown', 4)
    return f
