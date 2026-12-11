# 魔道士(男女)の新しいモーション用のコマ(見本 v31)
#  - 今までのコマ(idle・run・cast・raise・hurt・dodge・crouch)は変えずに、新しいコマを足すだけ
#  - リーネ(女): 凛として静か。すっと進み本を開く→ページがめくれる→空いた手で指さして放つ。追撃はすっと下がって両手で押し出す
#    (2回目・ガトー「もう少しシリアスに」: はねる・くるっと回る・本を放り投げる・じたばた・本を抱く をやめた)
#  - ユーリ(男): 静かで不気味。歩かない。本を手から離して胸の前に浮かべ(本は JS で描く)、手をかざして放つ。目が光る
import fighter
from fighter import frame, LEGS, BOOK_CLOSED
import classes

# 足をそろえて立つ(男の浮かぶ・必殺)
LEGS.setdefault('close', (((1, -6), (2, 0)), ((-2, -6), (-2, 0)), 0))


def _book_behind(x, y):
    """閉じた本を体の後ろ(奥の手)に。胴より先に描くので、体からはみ出たところだけ見える"""
    def fn(cv, hair, lean, hy2):
        cv.stamp(BOOK_CLOSED, x + lean, y + hy2)
    return fn


def _page(hx, hy, k):
    """開いた本のページが1枚めくれて立ち上がる(k=1:右へ倒れかけ、2:まっすぐ立つ)"""
    def fn(cv, lean, hy2):
        X, Y = hx + lean, hy + hy2
        pts = [(0, -6), (0, -7), (1, -7), (1, -8)] if k == 1 else [(-1, -6), (-1, -7), (-1, -8), (0, -8)]
        for dx, dy in pts:
            cv.put(X + dx, Y + dy, 'F')
        cv.put(X + (1 if k == 1 else 0), Y - 6, 'f')
    return fn


def _finger(hx, hy, dx, dy):
    """指先(のばした人さし指)を2ドット"""
    def fn(cv, lean, hy2):
        for i in (2, 3):
            cv.put(hx + lean + dx * i, hy + hy2 + dy * i, 'S')
    return fn


def _with(ch, **kw):
    c = dict(ch)
    c.update(kw)
    return c


def frames_line(ch):
    """リーネ(女)"""
    bb = _with(ch, back_fn=_book_behind(-10, -18))
    oh = (8, -20)
    return {
        'm_open':  frame(ch, 'stand', oh, 1, lean=0, back=(5, -19)),
        'm_flip1': frame(ch, 'stand', oh, 1, lean=0, back=(5, -19), post=_page(oh[0], oh[1], 1)),
        'm_flip2': frame(ch, 'stand', oh, 1, lean=0, back=(5, -19), post=_page(oh[0], oh[1], 2)),
        'm_point': frame(bb, 'lunge', (14, -25), 0, lean=2, bare=True, post=_finger(14, -25, 1, 0)),
        'm_pointup': frame(bb, 'back', (12, -32), 0, lean=0, bare=True, post=_finger(12, -32, 1, -1)),
        'm_push':  frame(ch, 'lunge', (13, -22), 1, lean=3, back=(11, -21)),
        # 3回目:360度ターンの途中(背中を見せる)。本を体に引き寄せ、ローブのすそが広がる
        'm_turn':  frame(ch, 'back', (4, -20), 1, lean=-1, back=(-5, -18)),
        'm_release': frame(ch, 'stand', (11, -26), 0, lean=0, bare=True, back=(5, -19)),
        'm_spread': frame(ch, 'back', (13, -31), 0, lean=-1, bare=True, back=(-10, -31)),
        'm_catch': frame(ch, 'stand', (6, -35), 1, lean=0, back=(-6, -27)),
        'm_close': frame(ch, 'stand', (6, -18), -1, lean=-1),
    }


def _glare(g):
    return [['e' if c == 'E' else c for c in r] for r in g]


def frames_yuri(ch):
    """ユーリ(男)。本は手から離れて浮く(JS で描く)ので、手だけのコマが多い"""
    fr = {
        'm_offer': frame(ch, 'stand', (11, -21), -1, lean=0),
        'm_hover': frame(ch, 'close', (8, -19), 0, lean=0, bare=True, back=(-4, -15)),
        'm_reach': frame(ch, 'close', (14, -24), 0, lean=1, bare=True, back=(-4, -15), post=_finger(14, -24, 1, 0)),
        'm_reachup': frame(ch, 'close', (12, -31), 0, lean=0, bare=True, back=(-4, -15), post=_finger(12, -31, 1, -1)),
        'm_snap':  frame(ch, 'close', (8, -31), 0, lean=-1, bare=True, back=(-4, -15), post=_finger(8, -31, 0, -1)),
        'm_levit': frame(ch, 'close', (11, -12), 0, lean=0, bare=True, back=(-9, -12)),
    }
    for k in ('m_hover', 'm_reach', 'm_reachup', 'm_snap', 'm_levit'):  # 目が光る版
        fr[k + '_g'] = _glare(fr[k])
    return fr


def add_all():
    classes.MAGE_M['pal'].setdefault('e', '#ffd040')     # フードの奥で光る目
    classes.FRAMES['mage'][1].update(frames_line(classes.MAGE))
    classes.FRAMES['mage_m'][1].update(frames_yuri(classes.MAGE_M))


if __name__ == '__main__':
    import sys
    add_all()
    from fighter import preview
    preview([classes.FRAMES['mage'], classes.FRAMES['mage_m']], sys.argv[1] if len(sys.argv) > 1 else 'preview.png')
