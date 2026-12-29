export type Pick={hand:number,call:number}
export type Seats=[Pick,Pick]
export type Outcome=-1|0|1
export type Phase='closed'|'pick'|'pass'|'wait'|'countdown'|'throw'|'drink'|'result'
export const calls=['不出','单操','两响','三来','四红','五魁','六连','七侨','八仙','九怪','全来']
// Thumb, index, middle, ring, little. Four keeps the thumb and folds the index.
export const fingers=['00000','10000','11000','11100','10111','11111']
export const revealTime=.78,throwTime=2.18,drinkTime=3.72
export function legal({hand,call}:Pick){
 return Number.isInteger(hand)&&Number.isInteger(call)&&hand>=0&&hand<=5&&call>=hand&&call<=hand+5
}
export function winner([a,b]:Seats):Outcome{
 if(!legal(a)||!legal(b))throw Error('Invalid hand or call')
 const total=a.hand+b.hand,left=a.call===total,right=b.call===total
 return left===right?-1:left?0:1
}
export function opponent():Pick{
 const hand=Math.floor(Math.random()*6)
 return {hand,call:hand+Math.floor(Math.random()*6)}
}
