// Stable photo slots shared by the landing page, builds and local previews.
// Project keys are independent of both slot numbers and private guest works.
export const gallery = [
  ['delphinium', 1, '飞燕草与奶油玫瑰', '手捧花', 22, '#a29e95'],
  ['iris', 2, '鸢尾与蓝紫绣球', '花篮', 25, '#878787'],
  ['bluestar', 3, '蓝星花与白郁金香', '手捧花', 10, '#393534'],
  ['hydrangea', 4, '绣球与铁线莲', '手捧花', 7, '#a5a2a9'],
  ['ranunculus', 5, '洋牡丹与雪柳', '手捧花', 15, '#90968c'],
  ['clematis', 6, '紫铃与蕾丝花', '手捧花', 25, '#a8a197'],
  ['gerbera', 7, '霞粉非洲菊与白剑兰', '手捧花', 17, '#c5c2bb'],
  ['ivy-basket', 'ivy-basket', '常春藤与奶油黄玫瑰', '花篮', 13, '#9ca59a'],
  [
    'star-bouquet',
    'star-bouquet',
    '满天星与奶油黄玫瑰',
    '手捧花',
    13,
    '#a39b93',
  ],
  ['lance-blue', 'lance-blue', '尖叶尤加利与蓝星花', '手捧花', 11, '#383534'],
  ['anthurium-leaf', 'anthurium-leaf', '白花烛与龟背芋', '瓶插', 4, '#b4ad9b'],
  ['sun-trio', 'sun-trio', '向日葵与满天星', '瓶插', 3, '#92a69a'],
  ['bell-trio', 'bell-trio', '风铃草与奶油黄玫瑰', '瓶插', 3, '#bcb3b6'],
  [
    'carnation-trio',
    'carnation-trio',
    '康乃馨与奶杏多头小玫瑰',
    '瓶插',
    3,
    '#8c9f96',
  ],
  [
    'lisianthus-trio',
    'lisianthus-trio',
    '洋桔梗与浅紫铁线莲',
    '瓶插',
    3,
    '#939199',
  ],
  ['calla-vase', 'calla-vase', '白色海芋与龟背芋', '瓶插', 4, '#829695'],
  ['bird-vase', 'bird-vase', '天堂鸟与白花烛', '瓶插', 4, '#c4b6a6'],
  ['cotton-vase', 'cotton-vase', '棉花与银柳', '瓶插', 5, '#a89c8e'],
  ['winter-vase', 'winter-vase', '冬青果与雪松', '瓶插', 6, '#89968d'],
  ['lotus', 'lotus', '荷风 · 一花一叶一蓬', '瓶插', 3, '#6f8080'],
].map(([photo, key, title, kind, stems, tone], i) => ({
  slot: i + 1,
  photo,
  key,
  title,
  kind,
  stems,
  tone,
}))

export const featuredSlots = [
  5, 1, 4, 2, 7, 3, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
]
export const shelfSlots = [
  18, 19, 20, 16, 17, 14, 15, 12, 13, 10, 11, 8, 9, 1, 4, 7, 2, 3, 6, 5,
]
