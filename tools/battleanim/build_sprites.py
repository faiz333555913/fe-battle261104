"""v1.8.0:戦闘アニメのドット絵(手描きのコマ)を js/battleanim_sprites.js に書き出す。

ドット絵の元は、このフォルダの *.py(戦闘アニメ サンプル4〜8 の tools をそのまま持ってきたもの)。
コマを直したら、プロジェクトのフォルダで次を実行する:
    python tools/battleanim/build_sprites.py

1文字=1ドットのコマを、同じ文字が4つ以上続くところだけ {文字 個数} に縮めて保存する(約7MB → 約1.2MB)。
js/battleanim.js が読み込むときに元に戻す。
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True

import chars, classes, fighter, mounted, flyer, laguz, birds, throw, bosses  # noqa: E402  (bosses が kuro.py を読む)

throw.add_all()
import mage  # noqa: E402  v2.0.1:魔道士(男女)の新しいモーションのコマ(見本v31)
mage.add_all()
import armor  # noqa: E402  v2.0.1:重歩兵の新しいモーションのコマ(見本v33)
armor.add_all()
import cat  # noqa: E402  v2.0.1:猫(化身)の新しい通常攻撃・追撃のコマ(見本v34)
cat.add_all()
import soldier_follow  # noqa: E402  見本v35:ソルジャー男の新しい追撃のコマ
soldier_follow.add_all()
import cav_new  # noqa: E402  見本v37:騎馬の追撃のコマ・ランスナイト/アクスナイトのかぶとを外して髪
cav_new.add_all()
import tiger_color  # noqa: E402  見本v38:虎(男)の化身を青灰色に
tiger_color.add_all()
import fly_new  # noqa: E402  見本v39:ドラゴンナイト(女)のかぶとを外して髪
fly_new.add_all()
# v2.0.3:かぶとを外して作り直した騎馬・竜(女)に、投げ武器(手槍・手斧)のコマを付け直す
#   (v37・v39 の作り直しでコマの辞書が新しくなり、tw_ready などが消えて、手槍・手斧で攻撃すると止まっていた)
for _k in ('lknight', 'lknight_f', 'aknight', 'aknight_f', 'dragon_f'):
    _F, _kind, _fn, _kw = throw.THROWERS[_k]
    _ch, _fr = _F[_k]
    if _fn is throw.ride_frames:
        with mounted.Mounted():
            _fr.update(_fn(_ch, _kind, **_kw))
    else:
        _fr.update(_fn(_ch, _kind, **_kw))
    _ch['throw'] = _kind
    _ch['proj'] = throw.proj_grid(_ch, _kind)


def rle(row):
    return re.sub(r'(.)\1{3,}', lambda m: '{%s%d}' % (m.group(1), len(m.group(0))), row)


def pack(ch, frames):
    pal = dict(ch['pal'])
    pal['o'] = '#16121e'
    return {
        'pal': pal, 'foot': list(ch.get('foot', fighter.FOOT)), 'cut': ch.get('cut', 0), 'cutx': ch.get('cutx', 0),
        'anch': ch.get('anchors', {}), 'throw': ch.get('throw'), 'proj': ch.get('proj'),
        'frames': {k: [rle(''.join(r)) for r in g] for k, g in frames.items()},
    }


def main():
    data = {'allen': pack(chars.MALE, chars.FRAMES_M), 'shizuka': pack(chars.FEMALE, chars.FRAMES_F),
            'allen_old': pack(chars.MALE_OLD, chars.FRAMES_M_OLD)}   # 旧剣士(男)
    for k, (ch, fr) in (list(classes.FRAMES.items()) + list(mounted.FRAMES.items()) + list(flyer.FRAMES.items())
                        + list(laguz.FRAMES.items()) + list(birds.FRAMES.items())
                        + list(bosses.FRAMES.items()) + list(bosses.MFRAMES.items())):  # v1.9.0
        data[k] = pack(ch, fr)
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    out = os.path.join(ROOT, 'js', 'battleanim_sprites.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// v1.8.0:戦闘アニメのドット絵(自動生成。直すときは tools/battleanim/*.py を直して build_sprites.py を実行)\n')
        f.write('window.BATTLE_ANIM_SPRITES = ' + body + ';\n')
    print('wrote', out, len(body), 'chars,', len(data), 'sprites')


if __name__ == '__main__':
    main()
