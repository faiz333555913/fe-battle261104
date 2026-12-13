"""見本v35:ソルジャー男の新しい追撃のコマ(ガトー「手を上に上げて横に回転して振り下ろす」)
  whirl  : 槍を持った手を頭の上へ上げたコマ(槍は描かない。JS で横回転して見えるように縮めて描く)
  whirl2 : 同じで、回転中に脚を踏みかえたコマ
  hoist  : 振り下ろす前、槍を頭上で後ろへ大きく振りかぶる
"""
import classes
from fighter import frame


def add_all():
    ch, fr = classes.FRAMES['soldier']
    fr['whirl'] = frame(ch, 'stand', (2, -38), 0, lean=0, arm_behind=True, bare=True)
    fr['whirl2'] = frame(ch, 'back', (2, -38), 0, lean=-1, arm_behind=True, bare=True)
    fr['hoist'] = frame(ch, 'stand', (1, -37), -117, lean=-2, arm_behind=True)
