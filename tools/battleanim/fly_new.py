"""見本v39:ドラゴンナイト(女)ベルナのかぶとを外し、紫の髪を新しく描く(ガトー指示 2026-12-12)
  頭: 前髪のある紫の髪、後ろで高く結んだポニーテール(赤いリボン)。鎧・服・飛竜はそのまま。
"""
import flyer

HEAD_DRF = [
    "....KKKKKK...",
    "..KKHHhHHhK..",
    ".KHHhHHHHHhK.",
    ".KHHHHHHHHhhK",
    ".KHHHHHHHHHhK",
    ".KHHHHSHHHSSK",
    ".KHHHSSSSSKS.",
    ".KHHHSSSSSES.",
    "..KHHSSSSSES.",
    "..KHHsSSSSSS.",
    "...KHssSSRs..",
    "....K..sss...",
]
PONY = {
    'hang': ([
        "....RRK",
        "...KHHK",
        "..KHHhK",
        "..KHHh.",
        ".KHHH..",
        ".KHHh..",
        "KHHH...",
        "KHHh...",
        ".KK....",
    ], -9, -34),
    'flow': ([
        "..........RRK",
        "......KKKHHHK",
        "...KKHHHHHHh.",
        ".KKHHHHhhHh..",
        "KHHHHKK......",
        ".KK..........",
    ], -16, -34),
}


def add_all():
    ch = flyer.DRAGON_KNIGHT_F
    ch['head'] = HEAD_DRF
    ch['tail'] = PONY
    flyer.FRAMES['dragon_f'] = (ch, flyer.frames_dragon(ch))
