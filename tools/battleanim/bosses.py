# v1.9.0:ロード(アイク)・ワルキューレ・漆黒の騎士・アシュナードの戦闘ドット(オリジナルの見た目)
#  - ロード(アイク):レンジャーの動きに、天空(剣を投げ上げる → 追って跳ぶ → つかんで真下へ突き下ろす)のコマを足す
#  - ワルキューレ:剣を持つ騎馬の戦乙女(羽根のかぶと・白と金の鎧・白い馬)。動きはソードナイトと同じ
#  - 漆黒の騎士:黒い全身鎧に両手の大剣。月光は大剣をゆっくり3回転させてから叩き下ろす(spin0〜7 のコマ)
#  - アシュナード:赤黒い鎧と金の冠のかぶと・深紅のマント・両手の大剣
from fighter import frame
import classes
import mounted

# ---------------- ロード(男・剣)アイク ----------------
LORD = dict(classes.RANGER, name='lord', blade=17,
    pal=dict(classes.RANGER['pal'], **{
        'K': '#141a36', 'H': '#2a3a78', 'h': '#4a64b0',                  # 紺の髪
        'N': '#e8e4d8', 'n': '#a8a090',                                  # 白いはちまき
        'B': '#2a4a8a', 'b': '#18284e', 'L': '#5a7ac0',                  # 青い上着
        'T': '#b8c0d0', 't': '#6a7288',                                  # 銀の肩当て・胸当て
        'C': '#e8e0c8', 'c': '#a89a78',                                  # 生成りのマント
        'Y': '#8a5a2a', 'y': '#5a3818',
    }),
    head=[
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
    ],
    torso=[
        "...bBBTTTTt.",
        "...bbTTTTTTt",
        "...bbBtTTTtB",
        "...bbBBttBBB",
        "...bbBBBBBBB",
        "...bBBBBBBBb",
        "...yYYYYYYYy",
        "...bbBBBBBbb",
        "...bbBBBBBb.",
        "...pbbBBbbb.",
        "...ppPPPPpp.",
    ])


def frames_lord(ch):
    f = classes.frames_hero(ch)
    f.update({
        # 天空1:下から斬り上げながら、剣を真上へ投げ上げる(手は空)
        'toss':  frame(ch, 'lunge', (6, -40), -90, lean=1, hy=-1, back=(-6, -17), hair='flow', bare=True),
        # 天空2:剣を追って跳ぶ(ひざを曲げ、手を上へ伸ばす)
        'jump':  frame(ch, 'run2', (4, -41), -90, lean=0, back=(-4, -30), hair='flow', bare=True),
        # 天空3:頂点で剣をつかむ(leap と同じ、剣を真上に)→ 4:剣先を真下にして落ちる → 5:突き立てて着地
        'plunge2': frame(ch, 'run2', (9, -22), 90, lean=2, back=(-3, -17), hair='flow'),
        'land':  frame(ch, 'crouch', (10, -23), 90, lean=3, back=(-3, -14), hair='flow'),
    })
    return f


# ---------------- 両手の大剣(漆黒の騎士・アシュナード) ----------------
SPIN = [(3, -31, a) for a in (0, -45, -90, -135, 180, 135, 90, 45)]


def frames_great(ch, flow=False):
    import math
    wh, wa = (8, -16), -45
    # v1.9.10:flow=True(漆黒の騎士)は動くコマでマントとマフラーが後ろへなびく。アシュナードは今のまま
    fl = {'hair': 'flow'} if flow else {}
    f = {
        # 待機:腰を落とし、大剣を体の前で斜め上に構える(両手持ち)
        'idle':  frame(ch, 'low', (8, -17), -63, hy=0),
        # 重いので走らずに歩く
        'run1':  frame(ch, 'run1', wh, wa, lean=1, **fl),
        'run2':  frame(ch, 'stand', wh, wa, lean=1, hy=1, **fl),
        'run3':  frame(ch, 'run3', wh, wa, lean=1, **fl),
        'run4':  frame(ch, 'stand', wh, wa, lean=1, hy=1, **fl),
        # 頭の上へ大きく振りかぶる → 体重をのせて叩き下ろす
        'raise': frame(ch, 'stand', (-1, -37), -117, lean=-2),
        'swing': frame(ch, 'lunge', (13, -18), 27, lean=4, **fl),
        'follow': frame(ch, 'lunge', (12, -21), 45, lean=4, **fl),
        'hurt':  frame(ch, 'back', (6, -15), -27, lean=-3, **fl),
        'dodge': frame(ch, 'back', (4, -17), -63, lean=-4, **fl),
        'crouch': frame(ch, 'crouch', (9, -15), -27, lean=2),
        # 追撃:下段から斬り上げる
        'low':   frame(ch, 'crouch', (10, -14), 27, lean=3, **fl),
        'upcut': frame(ch, 'lunge', (10, -31), -63, lean=2, hy=-1, **fl),
        # 必殺:跳び上がって頭上に → 落ちながら叩き下ろす
        'leap':  frame(ch, 'run2', (0, -38), -90, lean=0, **fl),
        'dive':  frame(ch, 'lunge', (12, -24), 45, lean=4, **fl),
    }
    # 月光(漆黒の騎士):大剣を体の前で、ゆっくり縦に回す 8 コマ(45度ずつ)
    for i, (cx, cy, a) in enumerate(SPIN):
        r = math.radians(a)
        f['spin%d' % i] = frame(ch, 'stand', (round(cx + 6 * math.cos(r)), round(cy + 6 * math.sin(r))), a, lean=0)
    return f


# v1.9.9までの漆黒の騎士(丸い黒鎧・黒紫のマント)。アシュナードはこれをもとにしているので残す
KURO_V19 = {
    'name': 'kuro', 'weapon': 'sword', 'blade': 20, 'thin': False, 'two_hand': 3, 'arm': ('I', 'i'),
    'pal': {
        'I': '#3c3c50', 'i': '#1c1c28', 'e': '#7a7a9a', 'U': '#34344a', 'u': '#18181f', 'v': '#6a6a8a', 'k': '#08080c',
        'R': '#ff3030',
        'S': '#3c3c50', 's': '#1c1c28', 'E': '#ff3030',
        'P': '#30303f', 'p': '#1a1a24', 'Q': '#101016',
        'W': '#2a2a38', 'w': '#14141c', 'V': '#0c0c10',
        'Y': '#8a7a9a', 'y': '#4a4060',
        'C': '#3a2050', 'c': '#1e1030',
        'M': '#e8ecff', 'm': '#8088aa', 'G': '#c8b060', 'g': '#6a5a28',
    },
    'head': [
        "......uU.....",
        ".....uUU.....",
        "...uuUUUuu...",
        "..uUUvUUUUu..",
        ".uUvUUUUUUUu.",
        ".uUUUUUUUUUUu",
        ".uUUUUUkkkkkk",
        ".uUUUUUkRRRk.",
        ".uUUUUUUkkkkk",
        ".uuUUUUUUUUu.",
        "..uuUUUUUuu..",
        "...uuuuuuu...",
    ],
    'torso': [
        ".iiIIIIIIIi..",
        "iIIeIIIIIIIi.",
        "iIeIIIIIIIIIi",
        "iIIIIIIIIIIIi",
        ".iIIIIIIIIIi.",
        ".iIIIIIIIIIi.",
        ".yYYYYYYYYYy.",
        ".iIIIIIIIIIi.",
        ".iIIiIIIiIIi.",
        ".iiIIiiiIIii.",
        "..iiIIIIIii..",
    ],
    'cape': classes.RANGER['cape'],
}

from kuro import KURO, frames_kuro  # noqa: E402  v1.9.10:新しい漆黒の騎士(kuro.py)

# v1.9.9までのアシュナード(地上・両手の大剣):金の冠のかぶと・赤い髪とひげ・赤黒の鎧・深紅のマント
#   v1.9.10 で黒い竜に乗る絵(ashnard.py)に変えた。頭と胴はそちらでも使う
ASHNARD_V19 = dict(KURO_V19, name='ashnard', blade=22,
    pal=dict(KURO_V19['pal'], **{
        'I': '#6a1a22', 'i': '#34080e', 'e': '#b04a4a',
        'K': '#3a0a0a', 'H': '#9a2a1a', 'h': '#d0502a',
        'S': '#e0a888', 's': '#a86a50', 'E': '#ffd040',
        'P': '#3a2a30', 'p': '#22161c', 'Q': '#140c10',
        'W': '#3a2418', 'w': '#20140c', 'V': '#140a06',
        'Y': '#e0b040', 'y': '#8a6a20', 'G': '#f0c850', 'g': '#9a7020',
        'C': '#9a1420', 'c': '#5a0a12',
        'M': '#fff0e8', 'm': '#c07a70',
    }),
    head=[
        "..G...G...G..",
        "..GG.GGG.GG..",
        "..GYGYYYGYG..",
        ".KHHHHHHHHhK.",
        "KHHHHHHHHHHK.",
        "KHHHHSSHHSSK.",
        ".KHHSSSSSES..",
        ".KHHSSSSSES..",
        "..KHsSSSSSSS.",
        "..KHHssSSSs..",
        "...KHHsHHH...",
        "....KHHHH....",
    ],
    torso=[
        ".iiIIIGIIIi..",
        "iIIeIIGIIIIi.",
        "iIeIIIGIIIIIi",
        "iIIIIGGGIIIIi",
        ".iIIIIGIIIIi.",
        ".iIIIIIIIIIi.",
        ".yYYYYYYYYYy.",
        ".iIIIIIIIIIi.",
        ".iIIiIIIiIIi.",
        ".iiIIiiiIIii.",
        "..iiIIIIIii..",
    ])

# ---------------- ワルキューレ(女・剣・騎馬)----------------
# 羽根のかぶと・長い金髪・白と金の鎧・白い馬に青い馬着
VALKYRIE = dict(mounted.SWORD_KNIGHT_F, name='valkyrie',
    pal=dict(mounted.SWORD_KNIGHT_F['pal'], **dict(mounted.HORSE_GREY, **{'7': '#3a6ab0'}), **{
        'K': '#7a5418', 'H': '#e8c860', 'h': '#fff2a8', 'r': '#3a6ab0',
        'B': '#e8ecf8', 'b': '#8a94b8', 'L': '#ffffff',
        'I': '#e8c860', 'i': '#9a7a28', 'e': '#fff6c8',
        'Z': '#ffffff', 'z': '#a8b4d0',
        'P': '#6a7090', 'p': '#40465e', 'Q': '#262a3a',
        'Y': '#3a6ab0', 'y': '#1e3a70',
    }),
    head=[
        "Zz.....iii...",
        ".ZZz.iiIIIi..",
        "..ZZiIIeIIIi.",
        "...ZiIIIIIIIi",
        "..iiiiiiiiiii",
        "..KHHHSHHHSS.",
        "..KHHSSSSSKS.",
        "..KHHSSSSSES.",
        "..KHHSSSSSES.",
        "..KHHsSSSSSS.",
        "...KHssSSRs..",
        "....K..sss...",
    ])

from ike import IKE, IKE_SWORD, frames_ike  # noqa: E402  v1.9.10:アイク(ロード)を専用の絵に(旧は LORD / frames_lord で残す)
FRAMES = {
    'lord': (IKE, frames_ike(IKE)),
    'lord_sword': (IKE_SWORD, frames_ike(IKE_SWORD)),   # ラグネル以外の剣(v2.0.1:ラグネルと同じ動き)
    'kuro': (KURO, frames_kuro(KURO)),
}
from ashnard import ASHNARD, frames_ashnard  # noqa: E402  v1.9.10:黒い竜に乗るアシュナード
MFRAMES = {
    'ashnard': (ASHNARD, frames_ashnard(ASHNARD)),
    'valkyrie': (VALKYRIE, mounted.frames_sknight(VALKYRIE)),
}

if __name__ == '__main__':
    import sys
    from fighter import preview
    preview(list(FRAMES.values()), sys.argv[1] if len(sys.argv) > 1 else 'bosses.png', scale=4)
