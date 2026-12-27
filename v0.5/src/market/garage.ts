// Distances are metres from the car origin. The wheelbase and track determine
// steering, road probes, the contact shadow and where the tyres meet the road.
export const cars=[
 {id:'citong',name:'刺桐 S',price:4800,tag:'运动两厢',tier:'入门',color:0xd42631,
  halfLength:2.03,halfWidth:.95,track:.790,front:1.24,rear:-1.24,radius:.318,acceleration:1.04,lock:41,
  copy:'红车身、黑车顶，短尾翼下藏着两对灯带。车身短，低速转弯更灵活。'},
 {id:'s1',name:'清源 S1',price:9600,tag:'三厢家轿',tier:'日常',color:0x86a9b7,
  halfLength:2.37,halfWidth:.965,track:.775,front:1.34,rear:-1.34,radius:.318,acceleration:1,lock:38,
  copy:'浅蓝车漆配细长日行灯，起步和转向都很平稳。适合从东街出发，沿古城一路向北。'},
 {id:'taohai',name:'讨海 4×4',price:12000,tag:'小型越野',tier:'户外',color:0xedaf39,
  halfLength:2.02,halfWidth:.94,track:.79,front:1.19,rear:-1.19,radius:.365,acceleration:.88,lock:36,
  copy:'沙滩黄方车身，车顶行李架和外挂备胎。起步从容，短轴距方便掉头，限机动车道行驶。'},
 {id:'jinshui',name:'晋水 E',price:14400,tag:'纯电轿跑',tier:'进阶',color:0x937cc8,
  halfLength:2.385,halfWidth:.96,track:.792,front:1.43,rear:-1.43,radius:.318,acceleration:1.16,lock:36,
  copy:'珍珠紫溜背，水波尾灯。电驱起步轻快，长轴距适合沿着宽路平顺巡游。'},
 {id:'nanfeng',name:'南风 Roadster',price:19200,tag:'双座敞篷',tier:'收藏',color:0x148db8,
  halfLength:2.03,halfWidth:.91,track:.75,front:1.18,rear:-1.18,radius:.318,acceleration:1.08,lock:39,
  copy:'海水蓝车身配棕色双座，车尾亮起一对光环。停稳后按 B 开合软顶，敞篷看晚霞。'}
] as const
export type CarSpec=typeof cars[number]
export const carSpec=(id:string)=>cars.find(c=>c.id===id)
export const savingMinutes=(coins:number)=>Math.ceil(Math.max(0,coins)/160)
