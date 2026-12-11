# 重歩兵(ガルド・槍と大盾)の新しいモーション用のコマ(見本 v33)
#  - 今までのコマ(idle・run・ready・thrust・bash・hurt・dodge・crouch)は変えずに、新しいコマを足すだけ
#  - 方針(ガトー:シリアス・アーマーらしく重く): 一歩一歩 大地を踏みしめて歩く(漆黒の騎士と同じ脚の動き)。
#    通常=低い構えのまま腰を落として槍を引き、力を溜める → 踏み込んで下から突き上げる(5回目)
#    追撃=盾で押し込んで相手の体勢を崩す → 槍を低く構え直す → 下から突き上げる
#    必殺=盾を地面に打ち据えて力をためる → 盾を構えて重い突進 → 激突 → 渾身の突きで貫く
import fighter
from fighter import frame
import classes
import kuro  # noqa: F401  踏みしめる歩きの脚(stA・stB・s1_*・s2_*)を fighter.LEGS に足す


# 2回目(ガトー「足が貧相。もっとガッチリしたアーマーの足に」):脚を太い鎧の脚に(全部のコマ)
#   太もも・すねは5ドットの鋼の板、ひざに丸いひざ当て(金のびょう)、すね当ての前に光る線、大きな鉄靴。
#   腰には草摺り(鋼の板を2枚、下のふちが金)
def heavy_leg(cv, hip, knee, foot, near):
    P, p = ('P', 'p') if near else ('Q', 'Q')
    Wc, wc = ('W', 'w') if near else ('V', 'V')
    ax, ay = foot[0], foot[1] - 4
    cv.line(hip[0], hip[1], knee[0], knee[1], P, p, 5)
    cv.line(knee[0], knee[1], ax, ay, P, p, 5)
    kx, ky = int(round(knee[0])), int(round(knee[1]))
    fx, fy = foot
    # 大きな鉄靴:高さ5、つま先は前へ角ばって出る
    for yy in (-5, -4, -3, -2, -1):
        for xx in range(-2, 3):
            cv.put(fx + xx, fy + yy, wc if xx == -2 else Wc)
    for xx in range(-2, 5):
        cv.put(fx + xx, fy, wc)
    for xx in (3, 4):
        cv.put(fx + xx, fy - 1, Wc); cv.put(fx + xx, fy - 2, Wc)
    L = 'Z' if near else 'z'
    for xx in range(-2, 3):                  # 靴の口の線
        cv.put(fx + xx, fy - 5, L)
    cv.put(fx + 3, fy - 3, L); cv.put(fx + 4, fy - 3, L)
    # すね当て:前に光る線
    n = max(abs(ax - kx), abs(ay - ky), 1)
    for i in range(2, n + 1):
        x, y = kx + (ax - kx) * i / n, ky + (ay - ky) * i / n
        cv.put(x + 2, y, L)
    # ひざ当て:前へ張り出す板(上のふちが光る線・真ん中に金のびょう)
    for dx in range(-1, 4):
        cv.put(kx + dx, ky - 2, L)
        cv.put(kx + dx, ky - 1, P)
        cv.put(kx + dx, ky, p if near else 'Q')
    cv.put(kx + 4, ky - 1, L if near else 'z')
    if near:
        cv.put(kx + 1, ky - 1, 'Y')


def heavy_hip(cv, hip_y, knees, lean):
    """腰の草摺り:鋼の板を前後に2枚。下のふちは金"""
    x0 = -4 + lean // 2
    for y in range(3):
        for x in range(x0, x0 + 9):
            if y == 2:
                c = 'y' if x in (x0, x0 + 4) else 'Y'
            else:
                c = 'i' if x in (x0, x0 + 4) else ('e' if y == 0 else 'I')
            cv.put(x, hip_y + y, c)


def _legs_on_top(legs):
    """歩きのコマ:両脚を胴・盾・槍の上に描き直す(振り出す脚が隠れないように)"""
    (nk, nf), (fk, ff), up = fighter.LEGS[legs]

    def post(cv, lean, hy2):
        heavy_leg(cv, (-1 + lean // 2, -13 + hy2), (fk[0], fk[1] + up), (ff[0], ff[1] + min(up, 0)), False)
        heavy_leg(cv, (1 + lean // 2, -13 + hy2), (nk[0], nk[1] + up), (nf[0], nf[1] + min(up, 0)), True)
        heavy_hip(cv, -13 + hy2, None, lean)
    return post


# 盾を横から見た形(面を右=相手へ向ける)。左のふちが体側、右が表の面とまんなかのふくらみ(金の飾り)
SHIELD_SIDE = [
    ".GG..",
    "GbBG.",
    "GbBBG",
    "GbBBG",
    "GbBYG",
    "GbBYYG",
    "GbBYG",
    "GbBBG",
    "GbBBG",
    "GbBBG",
    "GbbG.",
    ".GG..",
]


# 4回目(ガトー「盾を左手、槍を右手に持ち替えて、盾はふだん側面に」):
#   右を向いているとき、手前の手=右手で槍、奥の手=左手で大盾。盾は横から見た形(面を相手へ向ける)で、
#   体の奥(左側)に構える。体より先に描くので、胴からはみ出した前の部分と、上下が見える。左手が内側の取っ手を握る
SHIELD_BIG = [
    ".GG..",
    "GbBG.",
    "GbBBG",
    "GbBBG",
    "GbBBG",
    "GbBYG",
    "GbBYYG",
    "GbBYYG",
    "GbBYG",
    "GbBBG",
    "GbBBG",
    "GbBBG",
    "GbBBG",
    "GbbBG",
    ".GbbG",
    "..GG.",
]


def _side(ch, sp):
    """左手(奥)で横向きの大盾を持つ。sp=盾の左上"""
    def back_fn(cv, hair, lean, hy2):
        cv.stamp(SHIELD_BIG, sp[0] + lean, sp[1] + hy2)
    return dict(ch, back_fn=back_fn)


def F(ch, legs, hand, ang, sp, **kw):
    """sp の位置の大盾を左手で持つコマ(左手は盾の内側の取っ手=盾のまんなかあたり)"""
    return frame(_side(ch, sp), legs, hand, ang, back=(sp[0] + 1, sp[1] + 8), **kw)


def frames_armor_all(ch):
    f = {
        # 今までのコマ(動きは同じ。盾の持ち方だけ変えた)
        'idle':  F(ch, 'stand', (8, -15), -63, (7, -29)),
        'run1':  F(ch, 'run1', (8, -15), -27, (8, -29), lean=1),
        'run2':  F(ch, 'stand', (8, -15), -27, (8, -29), lean=1, hy=1),
        'run3':  F(ch, 'run3', (8, -15), -27, (8, -29), lean=1),
        'run4':  F(ch, 'stand', (8, -15), -27, (8, -29), lean=1, hy=1),
        'ready': F(ch, 'crouch', (3, -17), 0, (8, -29)),
        'thrust': F(ch, 'lunge', (15, -18), 0, (5, -29), lean=3),
        'bash':  F(ch, 'lunge', (5, -15), -27, (9, -30), lean=4),
        'hurt':  F(ch, 'back', (5, -14), 27, (4, -28), lean=-2),
        'dodge': F(ch, 'back', (5, -15), -63, (5, -29), lean=-3),
        'crouch': F(ch, 'crouch', (6, -14), -27, (8, -29), lean=1),
    }
    # 踏みしめる歩き(前のめり)。stA=手前の足が前・stB=奥の足が前
    ln, hy = 4, 2
    wh, wa, sp = (9, -15), -27, (8, -29)
    f['stA'] = F(ch, 'stA', wh, wa, sp, lean=ln, hy=hy)
    f['stB'] = F(ch, 'stB', wh, wa, sp, lean=ln, hy=hy)
    for s_ in ('s1', 's2'):
        for i in (1, 2, 3):
            k = '%s_%d' % (s_, i)
            f[k] = F(ch, k, wh, wa, sp, lean=ln + 1, hy=hy, post=_legs_on_top(k))
    f.update({
        # 通常攻撃(5回目・ガトー「歩きで下から構えているのに急に上に構えるのはおかしい。力を溜めて下から突く」):
        #   歩きと同じ低い構えのまま、腰を深く落として槍を後ろへ引き、力を溜める → 踏み込んで下から突き上げる
        'tame':  F(ch, 'low', (-1, -11), -27, (8, -29), lean=-1, hy=1),
        'rise':  F(ch, 'lunge', (16, -20), -27, (8, -30), lean=5),
        'brace': F(ch, 'low', (4, -20), -27, (8, -29), lean=1),
        # 追撃:盾で押し込む → 槍を低く構え直す → 下から突き上げる
        'shove': F(ch, 'lunge', (3, -14), 0, (11, -30), lean=4),
        'lowr':  F(ch, 'low', (2, -11), -27, (8, -29), lean=1),
        'upth':  F(ch, 'lunge', (14, -19), -27, (7, -29), lean=4),
        # 必殺:片ひざをつき、盾を地面に打ち据える → 盾を構えて突進 → 渾身の突き
        'plant': F(ch, 'kneel2', (2, -17), -27, (8, -22), lean=1),   # 7回目:槍は歩きと同じ低い構えのまま
        'charge': F(ch, 'lunge', (4, -15), 0, (9, -30), lean=5),
        'drive': F(ch, 'lunge', (17, -19), 0, (5, -29), lean=6),
        # 外れたあと:盾を高く構え直す
        'guard': F(ch, 'low', (6, -15), -63, (8, -31)),
        # 受け止め(回避のかわり):腰を落とし、盾を相手へ突き出す
        'block': F(ch, 'low', (1, -13), -27, (10, -31), lean=1),
    })
    # 7回目(ガトー「必殺や手槍モーションも今のアーマーと違和感なく」):手槍などの投げ槍。左手の大盾は横に構えたまま
    #   tw_ready=腰を落とし、槍を肩の上で後ろへ引き絞る → tw_rel=踏み込んで投げる(右手は空) → tw_empty=手が空のまま構え直す
    import throw
    ce = dict(ch, weapon='empty')
    f['tw_ready'] = F(ch, 'low', (-5, -37), -8, (8, -29), lean=-2, hy=1, arm_behind=True)
    f['tw_rel'] = throw.anchor(ch, 'tw_rel', F(ce, 'lunge', (14, -26), 0, (8, -30), lean=4))
    f['tw_empty'] = F(ce, 'low', (7, -17), 0, (8, -29), lean=1)
    return f


# 8回目(ガトー「槍をもう少しアーマーが持つゴツい見た目に」):重い鉄の大槍。
#   柄は3ドットの太さで、ところどころ鉄の帯。穂先は長く幅広(最大で幅5)で、根元に金の大きな口金と左右の張り出し(かえし)。
#   石突きも鉄の太いとがり。長さは今と同じ(柄18・後ろ8)
def heavy_lance(cv, ch, sx, sy, hx, hy, ang, arm=True, **kw):
    from fighter import snap, Ray, _arm, _hand
    hx, hy = int(round(hx)), int(round(hy))
    d = snap(ang)
    r = Ray(hx, hy, d)
    ox, oy = r.shade()
    fwd, bwd = r.steps(ch['shaft']), r.steps(ch['butt'])
    for i in range(-bwd, fwd + 1):           # 太い柄(明るい線2本+影)。6ドットごとに鉄の帯
        x, y = r.at(i)
        band = i % 6 == 3 and -bwd + 2 < i < fwd - 2
        cv.put(x + ox, y + oy, 'k' if band else 'j')
        cv.put(x, y, 'e' if band else 'J')
        cv.put(x - ox, y - oy, 'I' if band else 'J')
    for k in (1, 2, 3):                      # 石突き:鉄のとがり
        x, y = r.at(-bwd - k)
        cv.put(x, y, 'm' if k < 3 else 'k')
        if k == 1:
            cv.put(x + ox, y + oy, 'k'); cv.put(x - ox, y - oy, 'm')
    p = Ray(0, 0, (-d[1], d[0]))
    # 穂先の根元:金の口金(2段)と左右へ張り出すかえし
    for k in (0, 1):
        x, y = r.at(fwd - k)
        for j in (-2, -1, 0, 1, 2):
            if abs(j) == 2 and k == 1:
                continue
            px, py = p.at(j)
            cv.put(x + px, y + py, 'G' if k == 0 and abs(j) < 2 else 'Y' if abs(j) < 2 else 'y')
    head = ch.get('head_len', 10)
    widths = [1, 2, 2, 2, 2, 2, 1, 1, 0, 0]
    import math
    L = math.hypot(*d)
    nx, ny = -d[1] / L, d[0] / L              # 穂先の幅の向き(斜めでもすき間ができないよう、半ドットずつ塗る)
    if ny > 0 or (ny == 0 and nx > 0):
        nx, ny = -nx, -ny                     # 上側(明るい面)を負の向きに
    for k in range(head):
        x, y = r.at(fwd + 1 + k)
        w = widths[k] if k < len(widths) else 0
        if not w:
            cv.put(x, y, 'e'); continue
        t = -w
        while t <= w + 1e-9:
            c = 'M' if t < -0.25 else ('e' if t <= 0.25 else 'm')
            cv.put(x + round(nx * t), y + round(ny * t), c)
            t += 0.5
    x, y = r.at(fwd + 1 + head)
    cv.put(x, y, 'm')
    if arm:
        _arm(cv, ch, sx, sy, hx, hy)
    _hand(cv, hx, hy)


fighter.WEAPONS['heavy_lance'] = heavy_lance


def _proj(ch):
    """投げ槍の絵(throw.proj_grid と同じ作り方で、大槍の形に)"""
    save = fighter._hand
    fighter._hand = lambda *a: None
    try:
        cv = fighter.Canvas()
        heavy_lance(cv, ch, 0, -20, 0, -20, 0, arm=False)
    finally:
        fighter._hand = save
    g = cv.g
    ys = [y for y, r in enumerate(g) if any(c != '.' for c in r)]
    xs = [x for r in g for x, c in enumerate(r) if c != '.']
    return [''.join(r[min(xs):max(xs) + 1]) for r in g[min(ys):max(ys) + 1]]


def add_all():
    ch = classes.ARMOR
    ch['pal'].setdefault('Z', '#eef4ff')     # 脚の鎧の光る線
    ch['pal'].setdefault('z', '#7a86a0')
    ch['leg_fn'] = heavy_leg
    ch['hip_fn'] = heavy_hip
    ch['weapon'] = 'heavy_lance'           # 8回目:重い鉄の大槍
    ch['head_len'] = 10
    ch['pal'].setdefault('M', '#f4f8ff')
    classes.FRAMES['armor'] = (ch, frames_armor_all(ch))
    ch['proj'] = _proj(ch)   # 今までのコマも鎧の脚・左手の大盾で描き直す


if __name__ == '__main__':
    import sys
    add_all()
    from fighter import preview
    preview([classes.FRAMES['armor']], sys.argv[1] if len(sys.argv) > 1 else 'preview.png')
