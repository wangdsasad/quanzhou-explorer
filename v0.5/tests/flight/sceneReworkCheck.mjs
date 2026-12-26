// Operates on the production camera rig, uploaded deck meshes and the actual
// map API inside the full browser check. No coordinate teleport is a walk test.
export async function checkRework(page){
  return page.evaluate(()=>{
    const q=quanzhou,m=quanzhouMap,{scene,T}=flightCheck
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
    const deckRoot=scene.getObjectByName('分层步道与过水设施')
    const measure=(parent,x,z,h)=>{
      ray.ray.origin.set(x,h+.035,z)
      return ray.intersectObject(parent,true).some(hit=>Math.abs(hit.point.y-h)<.001)
    }
    const passages=q.layers.map(({id,deck,heights,kind,width,start,end})=>{
      const model=deckRoot.children.find(o=>o.userData.layerId===id&&o.userData.start===start&&o.userData.end===end)
      const map=q.getSceneRoads(id).some(r=>r.kind===kind&&r.width===width&&r.points.length===deck.length&&
        r.points.every(([x,z],i)=>x===deck[i][0]&&z===deck[i][1]&&r.heights[i]===heights[i]))
      let samples=0,miss=0
      for(let i=1;i<deck.length;i++){
        const [x,z]=deck[i-1],[u,v]=deck[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.2))
        for(let j=0;j<n;j++){
          const t=(j+.5)/n
          if(!model||!measure(model,x+(u-x)*t,z+(v-z)*t,heights[i-1]*(1-t)+heights[i]*t))miss++
          samples++
        }
      }
      return {id,kind,start,end,map,miss,samples,ok:map&&miss===0}
    })
    const boatRoot=scene.getObjectByName('游戏渡运'),dockRoot=scene.getObjectByName('游戏渡运 · 码头')
    const ferries=q.ferryRoutes.map(({id,water,main,island,streetIds})=>{
      const boats=boatRoot.children.filter(c=>c.userData.ferryId===id&&c.visible)
      const docks=dockRoot.children.filter(c=>c.userData.ferryId===id)
      const visible=[main,island].every(([x,z],i)=>{
        const [u,v]=water[i?water.length-1:0]
        return boats.some(o=>o.position.x===u&&o.position.z===v&&measure(o,u,v,.62))&&
          docks.some(o=>o.position.x===x&&o.position.z===z&&measure(o,x+(u-x)*.1,z+(v-z)*.1,.06+.056*Math.hypot(u-x,v-z)/(Math.hypot(u-x,v-z)-2.74)))
      })
      return {id,streetIds,docks:docks.length,boats:boats.length,ok:visible&&docks.length===2&&boats.length===2}
    })
    const doors=['base-lot:1542','base-lot:1543'].map(id=>{
      const link=q.getBuildingLink(id),model=scene.getObjectByName('游戏推估门面 · '+id)
      const matches=!!model&&!!link&&JSON.stringify(m.building(id).link.path)===JSON.stringify(link.path)
      if(!matches)return {id,ok:false}
      const [x,z]=link.path[0],u=model.position.x-x,v=model.position.z-z
      ray.set(new T.Vector3(x,1.2,z),new T.Vector3(u,0,v).normalize())
      const face=ray.intersectObject(model,true)[0]?.distance
      const walk=q.inspectPath(link.path,.05).ok&&q.inspectPath(link.path.slice().reverse(),.05).ok
      return {id,face,walk,ok:walk&&face>1&&face<1.2}
    })
    return {passages,ferries,doors,ok:passages.length>0&&ferries.length===2&&[...passages,...ferries,...doors].every(x=>x.ok)}
  })
}

// The dock card sets up the visual inspection only. The land routes from
// the clock tower are assessed separately by the navigation checks.
export async function observeSailing(page,dir){
  const shots=[]
  for(const id of ['shijing','nanpu']){
    await page.keyboard.press('m')
    await page.locator('#explorer[open]').waitFor()
    if(!await page.evaluate(id=>quanzhouMap.focus('dock:'+id+':0'),id))throw Error('Dock card '+id)
    await page.locator('#explorer [data-action="walk"]').click()
    await page.locator('#ferryBoard').waitFor()
    await page.screenshot({path:dir+id+'-berth.jpg',quality:87})
    await page.keyboard.press('b')
    await page.waitForFunction(()=>quanzhou.ferry?.phase==='sailing')
    for(let i=0;i<3;i++)await page.keyboard.press('Space')
    await page.waitForFunction(()=>quanzhou.ferry?.progress>.18)
    const visible=await page.evaluate(async id=>{
      const {scene,T,cam}=flightCheck
      const root=scene.getObjectByName('游戏渡运')
      const samples=[]
      for(let j=0;j<8;j++){
        await new Promise(requestAnimationFrame)
        const trip=quanzhou.ferry
        const boat=root.children.find(c=>c.userData.ferryId===id&&c.visible)
        const p=new T.Vector3(trip.x,trip.height,trip.z).project(cam)
        const atSea=quanzhou.floorAt(trip.x,trip.z)===null
        samples.push({phase:trip.phase,progress:trip.progress,x:trip.x,z:trip.z,
          onScreen:Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,atSea,
          centre:boat&&Math.hypot(boat.position.x-trip.x,boat.position.z-trip.z),
          wake:!!boat?.getObjectByName('渡船尾流')?.visible})
      }
      return samples
    },id)
    await page.screenshot({path:dir+id+'-sailing.jpg',quality:87})
    await page.waitForFunction(()=>quanzhou.ferry?.phase==='arrived',null,{timeout:65000})
    await page.keyboard.press('b')
    await page.waitForFunction(()=>!quanzhou.ferry)
    const arrived=await page.evaluate(id=>{
      const {x,z}=quanzhou.state,[u,v]=quanzhou.ferryRoutes.find(r=>r.id===id).island
      return Math.hypot(x-u,z-v)<.01&&quanzhou.probeSurface(x,z).walkable
    },id)
    shots.push({id,visible,arrived,ok:arrived&&visible.at(-1).progress>visible[0].progress&&
      visible.every(s=>s.onScreen&&s.atSea&&s.centre<.001&&s.wake)})
  }
  return shots
}
