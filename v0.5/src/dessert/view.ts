import {bases,heat,ice,ingredients,sizes,snacks,spices} from './game'
const art={
 snack:'M2 10h20l-4 10H6L2 10ZM5 10c0-3 2-5 5-4 1-4 6-4 7 0 2 0 3 2 3 4M8 14l1 2m4-2v2m4-2-1 2',
 undo:'M4 4v6h6M4 10C12-1 23 7 19 16c-2 5-9 6-13 2',
 bin:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 coins:'M2 12a6 3 0 1 0 12 0 6 3 0 1 0-12 0Zm0 0v5a6 3 0 0 0 12 0v-5M9 9V6a6 3 0 1 1 12 0v9q0 3-7 3M9 6a6 3 0 1 0 12 0M14 13q7 0 7-3',
 help:'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 2.8c-.8.3-1 1-1 2M12 17v.1',
 speaker:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 check:'M4 12l5 5L21 5'
}
export const icon=(id:keyof typeof art|string)=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+
 (id in art?'<path d="'+art[id as keyof typeof art]+'"/>':'<use href="#i-'+id+'"/>')+'</svg>'
export function snackIcon(){
 return '<canvas class="food-cutout" aria-hidden="true"></canvas>'
}
const options=(act:string,values:string[])=>values.map((v,i)=>
 '<button data-do="'+act+'" data-val="'+i+'" aria-pressed="false">'+v+'</button>').join('')
function pans(){
 return ingredients.map((name,i)=>`<button class="food-pan" data-do="item" data-val="${i}" aria-pressed="false"><canvas aria-hidden="true"></canvas><b>${name}</b></button>`).join('')
}
const product=(act:string,i:number,name:string)=>'<button data-do="'+act+'" data-val="'+i+'"><canvas aria-hidden="true"></canvas><span>'+name+'</span></button>'
function cookPlace(){
 return `<div id="qz-frybar" lang="zh-CN" aria-label="天后路四果汤的炸物调饮台">
  <div class="qs-stall">
    <div class="qs-head">
      <button class="qs-brand" data-do="prep" aria-label="返回选料台（1）"><span class="qs-seal">泉</span><span><small>← 选料台</small><strong>炸物调饮台</strong></span></button>
      <div class="qs-order">
        <div class="qs-diner"><span id="qs-no">01 号</span><strong id="qs-name">阿晴</strong></div>
        <div class="qs-soup">
          <div><svg viewBox="0 0 28 24"><path d="M2 9h24c-1 8-6 11-12 11S4 17 2 9Zm9 13h6M5 8a4 4 0 0 1 7-3 4 4 0 0 1 7 3m0 1 5-7"/></svg><strong id="qs-request">小碗 · 奶茶 · 少冰</strong></div>
          <span id="qs-items"></span>
        </div>
        <div class="qs-fried"><strong id="qs-side">醋肉 1 份</strong><span id="qs-flavor">微辣</span></div>
      </div>
      <div class="qs-cash"><span class="qs-coin">泉</span><div><small>金币</small><strong id="qs-wallet">0</strong></div><button id="qs-pause" data-do="menu" aria-label="暂停或收摊" title="暂停或收摊 (Esc)"><svg viewBox="0 0 24 24"><path d="M9 7v10m6-10v10" stroke-width="3"/></svg></button></div>
    </div>
    <div class="qs-work">
      <section class="qs-hot" aria-label="闽南小吃和炸锅">
        <div class="qs-rack" aria-label="选择下锅的炸物">
          ${snacks.map((name,i)=>product('snack',i,name)).join('')}
        </div>
        <div class="qs-stove">
          <button id="qs-wok" data-do="shake" aria-label="轻晃炸篮"><canvas id="qs-oil"></canvas><span class="qs-heatlights"><i></i><i></i><i></i></span></button>
          <div class="qs-spices" aria-label="炸物调味">
            ${spices.map((name,i)=>product('spice',i,name)).join('')}
          </div>
        </div>
        <div class="qs-firepanel">
          <div class="qs-heatline">
            <div class="qs-templabel"><svg viewBox="0 0 24 26"><path fill="currentColor" d="M13 0C15 8 5 8 8 15 5 14 5 11 4 10-3 21 7 26 12 26s14-5 9-16c-1 3-2 4-3 4C20 7 16 4 13 0Z"/><path fill="#fff0b0" d="M13 13c1 3-5 5-5 9a4 4 0 0 0 8 0c0-4-3-5-3-9Z"/></svg><span id="qs-percent">0%</span></div>
            <div class="qs-progress" role="progressbar" aria-label="油炸进度，60% 至 90% 为金黄区" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <div class="qs-track"><i></i></div><b></b><span class="qs-sixty">60%</span><span class="qs-ninety">90%</span>
            </div>
            <span id="qs-heatstate" aria-live="polite">待下锅</span>
          </div>
          <div class="qs-heatbuttons">${options('heat',heat)}<button id="qs-lift" data-do="take">起锅</button></div>
        </div>
      </section>
      <section class="qs-cold" aria-label="透明饮料桶、蜂蜜水和冰槽">
        <div class="qs-taps">
          <div class="qs-dispensers">
            ${bases.slice(1).map((name,i)=>product('urn',i+1,name)).join('')}
          </div>
          <div class="qs-grate"></div>
          <button id="qs-bowl" data-do="bowl" class="qs-movable" aria-label="四果汤，拖动或点一下装盘"><canvas></canvas></button>
          <div class="qs-drinkline"><span id="qs-drinkinfo" aria-live="polite">选择汤底</span><button id="qs-remix" data-do="resetDrink"><svg viewBox="0 0 22 22"><path d="M3 10a8 8 0 1 1 1.9 6M2 4l1 6 6-1"/></svg>重调</button></div>
        </div>
        <div class="qs-icebar">
          <div class="qs-water">
            <button id="qs-honey" data-do="honey" aria-label="按压蜂蜜泵"><canvas></canvas><span>蜂蜜</span></button>
            <button id="qs-water" data-do="water" aria-label="加水调成蜂蜜水"><canvas></canvas><span>补水</span></button>
            <span id="qs-pumphint">1 少糖 · 2 半糖 · 3 全糖</span>
          </div>
          <button id="qs-icebin" data-do="scoop" aria-label="舀一勺冰"><canvas></canvas></button>
          <div class="qs-icekeys" aria-label="冰量">${options('ice',ice)}</div>
        </div>
      </section>
    </div>
    <div class="qs-front">
      <div class="qs-drain">
        <button class="qs-movable" id="qs-boat" data-do="boat" aria-label="炸物，拖动或点一下装盘"><canvas></canvas></button>
        <span id="qs-draintext">沥油区</span>
      </div>
      <div class="qs-tray" aria-label="木餐盘，拖到盘内任意位置自动摆好">
        <button data-slot="0" aria-label="餐盘里的炸物，点一下取回">
          <span class="qs-target"><svg viewBox="0 0 60 38"><path d="M4 14l7 18h38l7-18M4 14h52M8 14c1-7 6-10 12-6 5-9 14-6 16-2 6-3 13 0 15 8M18 19l2 8m10-8v8m12-8-2 8"/></svg>炸物</span>
          <canvas hidden></canvas>
        </button>
        <button data-slot="1" aria-label="餐盘里的四果汤，点一下取回">
          <span class="qs-target"><svg viewBox="0 0 60 38"><path d="M5 13h50c-2 14-11 19-25 19S7 27 5 13Zm18 22h14M11 13c0-5 5-9 10-6 4-7 13-6 16 1 4-2 8 0 9 5m-5 0 9-11"/></svg>四果汤</span>
          <canvas hidden></canvas>
        </button>
      </div>
      <div class="qs-serve">
        <div id="qs-tip" aria-live="polite"><svg viewBox="0 0 28 28"><path d="M11 15V5a2 2 0 0 1 4 0v8-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v4c0 6-3 8-8 8-4 0-6-2-8-5l-3-4c-2-3 1-5 3-3l4 4M7 8a6 6 0 0 1 12-3"/></svg><span>拖到餐盘</span></div>
        <button id="qs-serve" data-do="serve" aria-disabled="true"><strong>出餐</strong><span id="qs-price" title="满分可得金币">140</span></button>
      </div>
    </div>
    <canvas id="qs-fx" aria-hidden="true"></canvas>
  </div>
</div>`
}
export function layout(){
 return `<div class="soup-world" tabindex="-1">
  <div class="shop-back"></div><div class="wood-post"></div>
  <canvas id="guestPortrait" aria-hidden="true"></canvas>
  <div id="response" class="activity-glass" hidden></div>
  <div class="glass-guard"></div><div class="metal-table"></div>
  <div class="activity-place activity-glass">
    <span class="seal">泉</span><small>鲤城</small><i></i>天后路四果汤<span id="streetTime"></span>
  </div>
  <div class="activity-stats activity-glass">
   <span>营业额 <strong id="dailySales">0</strong></span><span>金币 <strong id="cashValue">0</strong></span>
  </div>
  <div class="activity-stations activity-glass">
   <button data-do="prep"><kbd>1</kbd>选料台</button><button data-do="cook"><kbd>2</kbd>炸物调饮台</button>
  </div>
  <div class="activity-menu activity-glass">
   <button data-do="how" aria-label="玩法说明" title="玩法说明">${icon('help')}</button>
   <button data-do="sound" id="shopSound" title="音效开关 (K)" aria-label="音效开关"></button>
  </div>
  <div id="orderSlip" class="activity-glass">
   <div class="ticket-top"><small>当前订单</small><strong id="ticketGuest"></strong></div>
   <div class="ticket-detail">${icon('soup')}<div><b id="ticketDrink"></b><span id="ticketIce"></span><div id="ticketItems"></div></div></div>
   <div class="ticket-fry">${icon('snack')}<span id="ticketSide"></span></div>
  </div>
  <div class="prep-place">
   <div class="soup-pans">${pans()}</div>
   <div class="wood portion"><div class="activity-glass sizes">${options('size',sizes)}</div><b id="portionCount"></b></div>
  </div>
  ${cookPlace()}
  <div class="result-place">
   <div class="wood serving-tray"><div id="servedFood">${snackIcon()}</div></div>
   <div class="activity-paper" id="bill"></div>
  </div>
  <div id="soupBowl" role="img" aria-label="四果汤"><canvas></canvas></div>
  <div class="activity-toolbar">
   <div class="activity-glass"><button data-do="back" id="goBack"></button></div>
   <div class="activity-glass" id="editTools"><button data-do="undo">${icon('undo')}撤销</button><button data-do="clear">${icon('bin')}清空</button></div>
   <div class="activity-glass" id="paid">${icon('check')}已收款</div>
   <button class="activity-primary" id="confirmOrder" data-do="primary"></button>
  </div>
  <div id="shopToast" class="activity-glass" role="status" hidden></div>
  <canvas id="kitchenFX" aria-hidden="true"></canvas>
  <div id="coinLayer" aria-hidden="true"></div>
 </div>
 <div id="activityOverlay" hidden><div id="shopSheet" class="activity-paper" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"></div></div>`
}
