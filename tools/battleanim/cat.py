"""見本 v34:猫(化身)の新しい通常攻撃・追撃のコマ。猫の獣の姿(cat_b・cat_mb)だけに足す。
  leap = 低く跳ぶ(体を低く伸ばし、前足の爪を前へ)
  land = 相手の背後に着地して踏ん張る(しっぽを振り上げる)
  turn = 振り向き途中(伏せのコマを横に縮めた形)
"""
import laguz

NEW = {
    'leap': dict(ang=-1, dy=-5, legs=('leap', 'reach2', 'back', 'back2'), tail='back', nod=(1, 1), tilt=0, mouth=1, claw=True),
    'land': dict(ang=5, dy=2, legs=('crouch', 'crouch2', 'push', 'crouch2'), tail='lash', nod=(2, 2), tilt=5, mouth=0),
}


def squeeze(g, foot_x, f):
    """コマを foot_x を中心に横へ f 倍に縮める(振り向きの途中)"""
    w = len(g[0])
    out = []
    for r in g:
        row = ['.'] * w
        for x in range(w):
            sx = round(foot_x + (x - foot_x) / f)
            if 0 <= sx < w:
                row[x] = r[sx]
        out.append(''.join(row))
    return out


def add_all():
    for name in ('cat_b', 'cat_mb'):
        sp, fr = laguz.FRAMES[name]
        old = dict(laguz.BEAST)
        laguz.BEAST.update(NEW)
        try:
            for k in NEW:
                fr[k] = laguz.draw_beast(sp, k)
        finally:
            laguz.BEAST.clear(); laguz.BEAST.update(old)
        fx = sp['foot'][0]
        fr['turn'] = squeeze(fr['crouch'], fx - 6, 0.6)
