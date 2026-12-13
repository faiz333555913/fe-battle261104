# v1.9.10:ロード(アイク)の戦闘ドット(作り直し。オリジナルの見た目)
#  - これまではレンジャーの絵の色違い → 専用の絵と動きに(ガトー指示)
#  - 緑のはちまき(結び目のすそが後ろへなびく)・紺の髪・青い上着に銀の胸当て
#  - マント:外側は青、裏地は赤(動くと裏地の赤が見える)
#  - 大剣ラグネル:片手で振るう幅広の大剣。金の刃・黒鉄のつばと飾り・緑の玉(2回目:ガトーの見本の剣に寄せた)
#  - 動き:通常=大剣を後ろに引いてから体ごと横に大きく薙ぐ。追撃=構え→斬り上げ→バク転。
#          必殺=大剣を腰に構えて力をため、相手を駆け抜けざまに一閃 → 背を向けたまま決めポーズ
import math
import fighter
import classes
from fighter import frame, Ray, snap, _hand, _arm

PAL = dict(classes.RANGER['pal'], **{
    'K': '#141a36', 'H': '#2a3a78', 'h': '#4a64b0',                  # 紺の髪
    'N': '#3aa040', 'n': '#1e6424',                                  # 緑のはちまき
    'S': '#f2c49a', 's': '#cc8a60', 'E': '#1e2a4a',
    'B': '#2a4a8a', 'b': '#18284e', 'L': '#5a7ac0',                  # 青い上着
    'T': '#c8ceda', 't': '#7a8296',                                  # 銀の胸当て・肩当て
    'C': '#2a56b8', 'c': '#16306e', 'D': '#c8262c', 'd': '#7a1216',  # マント(外 青 / 裏 赤)
    'Y': '#8a5a2a', 'y': '#5a3818',                                  # 皮のベルト
    'P': '#3a3a4a', 'p': '#22222e', 'Q': '#121218',                  # ズボン
    'W': '#5a3a20', 'w': '#36220e', 'V': '#24160a',                  # ブーツ
    # ラグネル:M 光る刃 / A a 刃 / m 影 / G g 黒鉄のつば・飾り・柄頭 / J j 柄 / R r 緑の玉 / F 金(ベルトの留め金)
    'M': '#fff2b8', 'A': '#e8c860', 'a': '#cfa840', 'm': '#8a6a28', 'F': '#e8b030', 'f': '#a07018',
    'G': '#6a7078', 'g': '#2e3238', 'J': '#3a3e46', 'j': '#22252b', 'R': '#40e080', 'r': '#18884a', 'U': '#4a2a14',
})

HEAD = [
    "...K.KK.K....",
    "..KHKHHKHK...",
    ".KHHHHHHHhK..",
    "KHHHHHHHHHhK.",
    "nNNNNNNNNNNK.",
    "KHHHHSSHHSSK.",
    ".KHHSSSSSES..",
    "..KHSSSSSES..",
    "...KsSSSSSSS.",
    "....ssSSSSs..",
    ".....sssSs...",
    ".......ss....",
]

TORSO = [
    "...bBBTTTTt.",
    "...bbTTTTTTt",
    "...bbBtTTTtB",
    "...bbBBttBBB",
    "...bbBBBBBBB",
    "...bBBBBBBBb",
    "...yYYFYYYYy",
    "...bbBBBBBbb",
    "...bbBBBBBb.",
    "...pbbBBbbb.",
    "...ppPPPPpp.",
]

# マント:立ちは背中に垂れ(すその内側に赤い裏地がのぞく)、動くと大きく流れて裏地の赤が見える
CAPE = {
    'hang': ([
        ".....CC",
        "....CCc",
        "...CCCc",
        "...CCCc",
        "..CCCCc",
        "..CCCcD",
        "..CCCcD",
        ".CCCCcD",
        ".CCCCcD",
        ".CCCcD.",
        "CCCCcD.",
        "CCCCcD.",
        "CCcCcD.",
        "CcCcDd.",
        "c.cDd..",
    ], -9, -23),
    'flow': ([
        "..........CC",
        "........CCCc",
        ".......CCCcc",
        "......CCCCDD",
        ".....CCCCDDd",
        "....CCCCDDd.",
        "...CCCCDDd..",
        "..CCCCDDd...",
        "..CCCDDd....",
        ".CCCDDd.....",
        ".CCDDd......",
        "CCDDd.......",
        "CDd.d.......",
        "Dd..........",
    ], -15, -23),
}

# はちまきのすそ(頭の後ろの結び目から)。立ちは少し垂れ、動くと後ろへ横になびく
BAND = {
    'hang': ([
        "NNn",
        ".Nn",
        ".nN",
        "..n",
    ], -9, -31),
    'flow': ([
        "...nNN",
        "NNNNn.",
        ".nnN..",
        "....n.",
    ], -12, -32),
}


def back_fn(cv, hair, lean, hy2):
    rows, tx, ty = BAND[hair]
    cv.stamp(rows, tx + lean, ty + hy2)


def ragnell_arm(cv, ch, sx, sy, hx, hy, ang, arm=True, **kw):
    """大剣ラグネル(片手持ち。2回目:ガトーの見本の剣に寄せる)
    - 刃:金色の平たい幅広の刃(幅4。光る面・刃・刃・影)。根元は少し広い肩、先の手前で葉の形にふくらんでからとがる
    - 根元:刃の上にかぶさる黒鉄の飾り金具に緑の玉
    - つば:黒鉄。両はしが刃のほうへ反って広がる。真ん中に緑の玉
    - 柄:黒鉄に銀の帯、丸い柄頭"""
    hx, hy = int(round(hx)), int(round(hy))
    d = snap(ang)
    r = Ray(hx, hy, d)
    blade = ch['blade']
    ox, oy = r.shade()
    def put(i, w, c):
        x, y = r.at(i)
        cv.put(x + w * ox, y + w * oy, c)
    # 柄(黒鉄・銀の帯)と丸い柄頭
    n4 = r.steps(4)
    for i in range(-n4, r.steps(2) + 1):
        c = 'T' if i == -n4 // 2 else 'J'
        put(i, 0, c); put(i, 1, 'j' if c == 'J' else 't')
    for w in (-1, 0, 1, 2):
        put(-n4 - 1, w, 'G' if w < 1 else 'g')
    put(-n4 - 2, 0, 'g'); put(-n4 - 2, 1, 'g')
    i0, i1 = r.steps(4), r.steps(blade + 3)
    # v2.0.1(ガトー指示:剣先がきたない → 整える):刃は1歩ずつ点を置くのをやめ、本当の向きと幅で形を決めて塗る。
    #   どの傾きでも縁がまっすぐ、剣先は左右対称にすっと細くなってとがる(葉の形のふくらみ → 先へ細る)。
    #   幅(刃の中心から片側):ふつう 2.0 / 根元の肩 2.6 / 葉のふくらみ 2.5 / 先の 7 ドットで 0 へ
    L = math.hypot(*d); ux, uy = d[0] / L, d[1] / L
    nx, ny = -uy, ux
    if nx * ox + ny * oy < 0:
        nx, ny = -nx, -ny                           # n は影の側(m)を向く
    cx, cy = hx + 0.5 * ox, hy + 0.5 * oy           # 刃の中心線(これまでの幅4の真ん中)
    t0, t1 = i0 / r.k, (i1 + 1) / r.k                # 刃の始まりと先(手からのドット数)
    def half(t):
        tt = t1 - t
        if tt < 7:
            return 2.5 * tt / 7                     # 先の 7 ドットでまっすぐ細くなってとがる
        if tt < 10:
            return 2.5                              # 葉の形のふくらみ
        if tt < 11.5:
            return 2.5 - 0.5 * (tt - 10) / 1.5
        if t < t0 + 2.5:
            return 2.6                              # 根元の肩
        return 2.0
    xs = [cx + ux * t0, cx + ux * t1]; ys = [cy + uy * t0, cy + uy * t1]
    for py in range(int(min(ys)) - 4, int(max(ys)) + 5):
        for px in range(int(min(xs)) - 4, int(max(xs)) + 5):
            vx, vy = px - cx, py - cy
            t, u = vx * ux + vy * uy, vx * nx + vy * ny
            if not (t0 - 0.5 <= t <= t1):
                continue
            hw = half(t)
            if abs(u) > hw:
                continue
            c = 'M' if u < -hw + 1.0 else 'm' if u > hw - 1.0 else ('A' if u < 0.3 else 'a')
            cv.put(px, py, c)
    # 刃の根元にかぶさる黒鉄の飾り(盾の形)と緑の玉
    for j, ws in enumerate(((-1, 0, 1, 2), (-1, 0, 1, 2), (0, 1), )):
        for w in ws:
            put(i0 + j, w, 'G' if w < 1 else 'g')
    put(i0, 0, 'R'); put(i0, 1, 'r')
    # つば:刃に直角。両はしは刃のほうへ反って広がる
    gx, gy = r.at(r.steps(3))
    g = Ray(gx, gy, (-d[1], d[0]))
    for k in range(-4, 6):
        x, y = g.at(k)
        cv.put(x, y, 'G' if k < 1 else 'g')
    for k in (-4, 5):
        x, y = g.at(k)
        dx, dy = (1 if d[0] > 0 else -1 if d[0] < 0 else 0), (1 if d[1] > 0 else -1 if d[1] < 0 else 0)
        cv.put(x + dx, y + dy, 'g')
        x2, y2 = g.at(k - 1 if k > 0 else k + 1)
        cv.put(x2 - dx, y2 - dy, 'G')
    cv.put(gx, gy, 'R')
    if arm:
        _arm(cv, ch, sx, sy, hx, hy)
    _hand(cv, hx, hy)


fighter.WEAPONS['ragnell'] = ragnell_arm

IKE = dict(classes.RANGER, name='lord', weapon='ragnell', blade=22,
           pal=PAL, head=HEAD, torso=TORSO, cape=CAPE, back_fn=back_fn)


def _rolls_back(f, ch):
    """バク転のコマ:ひざを抱えた姿を、後ろ向き(画面で反時計回り)に90度ずつ回す(bflip1〜4)"""
    g = frame(ch, 'tuck', (6, -22), -63, lean=1, back=(4, -19), hair='flow')
    pts = [(x, y) for y, r in enumerate(g) for x, c in enumerate(r) if c != '.']
    cx = round((min(p[0] for p in pts) + max(p[0] for p in pts)) / 2)
    cy = round((min(p[1] for p in pts) + max(p[1] for p in pts)) / 2)
    f['tuck'] = g
    for n in range(4):
        out = [['.'] * fighter.W for _ in range(fighter.H)]
        for x, y in pts:
            dx, dy = x - cx, y - cy
            for _ in range(n):
                dx, dy = dy, -dx          # 後ろへ回る
            X, Y = cx + dx, cy + dy
            if not (0 < X < fighter.W - 1 and 0 < Y < fighter.H):
                raise fighter.Clip(('bflip', n))
            out[Y][X] = g[y][x]
        f['bflip%d' % (n + 1)] = out


def frames_ike(ch):
    pb = ch['blade'] - 2      # 決めポーズで地面に突き立てたとき見える刃の長さ(刃先が地面にとどく)
    fighter.LEGS.setdefault('tuck', (((10, -12), (4, -6)), ((8, -11), (2, -5)), 0))
    rh, ra = (4, -14), 153      # 走り:大剣を後ろへ引きずるように流す
    f = {
        # 待機:腰を落とし、片手で大剣の先を前下へ向けて構える(奥の手は軽く握って前に)
        'idle':  frame(ch, 'low', (7, -15), 27, lean=0, hy=1, back=(-1, -15)),
        'run1':  frame(ch, 'run1', rh, ra, lean=2, hy=1, back=(-6, -15), hair='flow'),
        'run2':  frame(ch, 'run2', rh, ra, lean=2, hy=1, back=(-3, -14), hair='flow'),
        'run3':  frame(ch, 'run3', rh, ra, lean=2, hy=1, back=(2, -15), hair='flow'),
        'run4':  frame(ch, 'run4', rh, ra, lean=2, hy=1, back=(-3, -14), hair='flow'),
        # 通常攻撃(横に大きく薙ぐ):体をひねって大剣を後ろへ水平に引く → 体ごと前へ振り抜く → 振り切って剣先が少し上がる
        'wind':  frame(ch, 'low', (-6, -21), 180, lean=-3, hy=1, back=(3, -18), hair='flow'),
        'sweep': frame(ch, 'lunge', (13, -21), 0, lean=4, back=(-6, -18), hair='flow'),
        'sweep2': frame(ch, 'lunge', (11, -24), -27, lean=3, hy=-1, back=(-6, -17), hair='flow'),
        'hurt':  frame(ch, 'back', (5, -17), 0, lean=-3, back=(-6, -13), hair='flow'),
        'dodge': frame(ch, 'back', (3, -17), -63, lean=-5, back=(-7, -15), hair='flow'),
        'crouch': frame(ch, 'crouch', (8, -14), 27, lean=2, back=(-4, -12)),
        # 追撃:大剣を下段の後ろに引いて構える → 踏み込んで真上へ大きく斬り上げる → バク転(bflip1〜4)→ 着地
        'kamae': frame(ch, 'low', (-3, -18), 153, lean=2, hy=2, back=(4, -14), hair='flow'),
        'upcut': frame(ch, 'lunge', (9, -33), -63, lean=1, hy=-2, back=(-6, -18), hair='flow'),
        'upcut2': frame(ch, 'stand', (5, -38), -90, lean=-1, hy=-2, back=(-6, -18), hair='flow'),
        'land2': frame(ch, 'crouch', (8, -13), 27, lean=1, back=(-4, -12), hair='flow'),
        # 必殺:大剣を腰の後ろに寝かせて構える(居合のような低い構え) → 駆け抜けざまに一閃 → 振り抜いた形で止まる
        'iai':   frame(ch, 'low', (-5, -16), 180, lean=3, hy=2, back=(2, -15), hair='flow'),
        'dash':  frame(ch, 'lunge', (13, -19), 0, lean=5, back=(-7, -17), hair='flow'),
        'zan':   frame(ch, 'low', (11, -19), 27, lean=4, hy=2, back=(-7, -16), hair='flow'),
        # 決めポーズ:大剣を目の前に立ててかかげる → 足もとの地面に突き立て、柄頭に手をそえて胸を張る
        'pose1': frame(ch, 'stand', (6, -27), -90, lean=0, back=(-4, -14)),
        'pose':  frame(dict(ch, blade=pb), 'stand', (11, -(pb + 3)), 90, lean=-1, back=(9, -24)),   # 刃の先は地面の中
        # これまでの名前(奥義の演出などで使う)
        'raise': frame(ch, 'crouch', (-5, -30), -153, lean=-2, arm_behind=True),
        'swing': frame(ch, 'lunge', (13, -20), 0, lean=4, back=(-6, -18), hair='flow'),
        'follow': frame(ch, 'lunge', (12, -22), 27, lean=4, back=(-6, -17), hair='flow'),
        'low':   frame(ch, 'crouch', (8, -20), 153, lean=3, back=(-5, -13), hair='flow'),
        'leap':  frame(ch, 'run2', (2, -38), -90, lean=0, arm_behind=True, hair='flow'),
        'dive':  frame(ch, 'lunge', (12, -22), 27, lean=4, back=(-6, -18), hair='flow'),
        # 天空(アイクだけ):剣を投げ上げる → 追って跳ぶ → つかんで真下へ突き下ろす → 着地
        'toss':  frame(ch, 'lunge', (6, -40), -90, lean=1, hy=-1, back=(-6, -17), hair='flow', bare=True),
        'jump':  frame(ch, 'run2', (4, -41), -90, lean=0, back=(-4, -30), hair='flow', bare=True),
        'plunge2': frame(ch, 'run2', (9, -28), 90, lean=2, back=(-3, -17), hair='flow'),
        'land':  frame(dict(ch, blade=min(17, ch['blade'])), 'crouch', (10, -23), 90,   # 刃先は地面に刺さる
                      lean=3, back=(-3, -14), hair='flow'),
    }
    _rolls_back(f, ch)
    return f


def ike_sword_arm(cv, ch, sx, sy, hx, hy, ang, arm=True, **kw):
    """v2.0.2見本(ガトー指示:ラグネル以外の剣の剣先が平ら → きちんととがらせる)。
    柄・つば・腕はふつうの剣(fighter.sword_arm)のまま。刃だけ ragnell_arm と同じく本当の向きと幅で形を決めて塗り、
    刃は幅3ドット(光る面・しのぎ・影の面)にして、先の2ドットを真ん中の1ドットだけにし、左右対称にとがらせる。"""
    fighter.sword_arm(cv, dict(ch, _noblade=True), sx, sy, hx, hy, ang, arm=False)
    hx, hy = int(round(hx)), int(round(hy))
    d = snap(ang)
    r = Ray(hx, hy, d)
    ox, oy = r.shade()
    L = math.hypot(*d); ux, uy = d[0] / L, d[1] / L
    nx, ny = -uy, ux
    if nx * ox + ny * oy < 0:
        nx, ny = -nx, -ny                           # n は影の側(m)を向く
    cx, cy = hx, hy                                 # 刃の中心線(手の線)
    t0, t1 = r.steps(4) / r.k, (r.steps(ch['blade'] + 3) + 1) / r.k
    def half(t):
        # 幅3ドット(光る面・しのぎ・影の面)。先の2ドットは真ん中の1ドットだけ → 左右対称にとがる
        return 0.55 if t1 - t < 2.2 else 1.5
    xs = [cx + ux * t0, cx + ux * t1]; ys = [cy + uy * t0, cy + uy * t1]
    for py in range(int(min(ys)) - 3, int(max(ys)) + 4):
        for px in range(int(min(xs)) - 3, int(max(xs)) + 4):
            vx, vy = px - cx, py - cy
            t, u = vx * ux + vy * uy, vx * nx + vy * ny
            if not (t0 - 0.5 <= t <= t1) or abs(u) > half(t):
                continue
            cv.put(px, py, 'm' if u > 0.5 else 'M')
    # 刃の上に、つば・柄・腕・手を描き直す(刃が根元にかぶらないように)
    fighter.sword_arm(cv, dict(ch, _noblade=True), sx, sy, hx, hy, ang, arm=arm)


fighter.WEAPONS['ike_sword'] = ike_sword_arm


# 2回目(ガトー指示):ラグネル以外の剣を持つときは、ふつうの剣(鋼の色)
# v2.0.1(ガトー指示):ふつうの剣でもラグネルと同じ動き(コマは frames_ike で同じ名前・同じ形、剣だけふつうの長さ)
IKE_SWORD = dict(IKE, name='lord_sword', weapon='ike_sword', blade=17,   # v2.0.2見本:剣先をとがらせた剣(ike_sword_arm)
                 pal=dict(PAL, **{'M': '#f4f8ff', 'm': '#b0bcd4', 'G': '#e0c060', 'g': '#8a7028', 'U': '#4a2a14'}))
