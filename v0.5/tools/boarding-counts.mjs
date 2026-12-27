// The station index must be shared by both networks. Missing nodes in the
// earlier snapshot remain unreachable (-1). Each route costs one boarding,
// including one-way loops where a rider may pass the starting stop.
export function boardingCounts(services,at){
 const routes=services.map(l=>l.stops.map(n=>at.get(n)))
 const stops=Array.from({length:at.size},()=>[])
 routes.forEach((route,k)=>route.forEach(i=>stops[i].push(k)))
 return start=>{
  const cost=new Int16Array(at.size).fill(-1),seen=new Set()
  const queue=[start]
  cost[start]=0
  for(const i of queue)for(const k of stops[i]){
   if(seen.has(k))continue
   seen.add(k)
   for(const j of routes[k])if(cost[j]===-1){
    cost[j]=cost[i]+1
    queue.push(j)
   }
  }
  return cost
 }
}
