
import json
p='data/2026-11-29.json'
d=json.load(open(p))
v=d['videos'][0]
old='评论区原话本次未取到，国内评论共鸣未核实。'
assert old in v['detail']
v['detail']=v['detail'].replace(old,'本周新视频里 @强哥本人号「AI完全淘汰的第一个职业诞出现了」3.9 万赞（2 天前）；「AI失业」搜索里点赞最高的仍是 1 月的老视频「马斯克最新预言：AI大失业时代…」（18.9 万赞、2.8 万评论），高赞评论「AI不能坐牢，所有需要担责的工作都不会消失」，另一条 13.1 万赞视频下高赞评论「有种不祥的预感，可能八零后还完贷款，卷完孩子，交完社保后，钱已经不需要赚了」（1432 赞）；小红书「AI失业」搜索里「华尔街日报爆料达里奥新言论」3715 赞、635 评论，评论区在骂「标准反派发言。而且越来越像反乌托邦电影」。')
for u in ['https://www.douyin.com/video/7593673189792714019','https://www.douyin.com/video/7712338269979072433','https://www.xiaohongshu.com/explore/6b0390180000000009023f86']:
  if u not in d['sources']: d['sources'].append(u)
json.dump(d,open(p,'w'),ensure_ascii=False,indent=2)
print('ok')
