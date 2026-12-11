// The forward bridge is part of the same scene and crew session.
(function(){
  const top=-6120,back=-3900;
  face('city-floor',2340,back-top,0,0,(top+back)/2,0,90);
  for(const side of [-1,1]){
    if(side===1){
      for(const [lo,hi] of [[top,-5250],[-4830,back]])face('city-wall',hi-lo,480,1170,-240,(lo+hi)/2,-90);
      face('city-wall',420,160,1170,-400,-5040,-90);
    }else glazedWall(back-top,480,side*1170,(top+back)/2,-side*90,1330,305,-268);
    for(const z of [-4560,-5430])addSeat(side*718,z,side*.64,null,0,false,'charcoal');
    strip(7,back-top,side*500,(top+back)/2,'#d5ae70');
  }
  glazedAtrium(2340,back-top,(top+back)/2,480,545,3);
  glazedWall(2340,695,0,top,0,2040,420,-350);
  // One curved console sill carries the three instruments below the forward glazing.
  const helmCurve=x=>top+363+.00039*x*x;
  for(let j=0;j<24;j++){
    const a=-825+j*68.75,b=a+68.75,x=(a+b)/2,z=(helmCurve(a)+helmCurve(b))/2;
    const heading=-Math.atan2(helmCurve(b)-helmCurve(a),b-a)*180/Math.PI;
    const span=Math.hypot(b-a,helmCurve(b)-helmCurve(a))+1.3;
    face('helm-fascia',span,89,x,-45,z,heading);
    face('helm-cap',span,112,x,-90,z-53,heading,90);
    face('helm-line',span,3,x,-74,z+2,heading);
  }
  for(const [x,name,route,img] of [[-575,'Navigation','systems','wormhole'],[0,'Flight operations','ships','porpoise'],[575,'Fleet intelligence','dscan','fortizar']]){
    const station={name,route,image:img};
    const z=helmCurve(x),heading=-Math.atan(.00078*x)*180/Math.PI;
    exhibit(station,370,138,x,-155,z-28,heading);
    station.screen.geometry.rx=12*Math.PI/180;station.screen.style.transform+=' rotateX(12deg)';
    addSeat(x,z+305,heading*Math.PI/-180);

  }
  const cinemaDoor=makeDoor(1170,-5040,-90,'Screening theatre','#edc991');
  const centreZ=-5040,halfWidth=1050,screenX=4350;
  face('chamber-floor',3320,2100,2830,0,centreZ,0,90);
  face('theatre-roof',3320,2100,2830,-1050,centreZ,0,90);
  for(const side of [-1,1]){
    face('auditorium-wall',3320,1050,2830,-525,centreZ+side*halfWidth,side>0?180:0);
    face('auditorium-wall',840,1050,1170,-525,centreZ+side*630,90);
  }
  face('auditorium-wall',420,730,1170,-685,centreZ,90);
  face('auditorium-wall',2100,1050,4490,-525,centreZ,-90);
  const display=face('simulation theatre-screen',1810,760,screenX,-487,centreZ,-90);
  const film=document.createElement('video');film.loop=true;film.muted=true;film.playsInline=true;film.preload='metadata';
  const films=['stellar-survey-'+window.screeningQuality.height,'fortizar','transit','crystal','ore'];let movie=0,paused=false;film.src=window.screeningQuality.path(window.screeningQuality.height);display.append(film);
  // One footprint drives the tier meshes, fallback surfaces and visitor height.
  const platforms=[];
  function platform(x0,x1,halfWidth,height){
    platforms.push({x0,x1,halfWidth,height});
    const x=(x0+x1)/2, z=-5040;
    face('theatre-tread',x1-x0,2*halfWidth,x,-height,z,0,90);
    for(const side of [-1,1]){
      face('theatre-riser',x1-x0,height,x,-height/2,z+side*halfWidth,side>0?0:180);
      face('theatre-riser',2*halfWidth,height,side>0?x1:x0,-height/2,z,side*90);
    }
  }
  // Eighteen shallow steps climb from the bridge entrance to the rear cross aisle.
  for(let step=0;step<18;step++)platform(1220+step*34,1254+step*34,170,(step+1)*16);
  platform(1832,2070,1035,288);
  for(let row=0;row<9;row++){
    const rear=2070+row*192,height=(9-row)*32;
    platform(rear,rear+146,1035,height);
    platform(rear+146,rear+192,1035,height-16);
  }
  for(let i=0;i<4;i++)platform(3880+34*i,3914+34*i,230,(i+1)*16);
  platform(4016,4390,960,80);
  function floorHeight(x,z){
    if(x<1220||x>=4390||Math.abs(z-centreZ)>1035)return 0;
    return platforms.find(p=>x>=p.x0&&x<p.x1&&Math.abs(z-centreZ)<=p.halfWidth)?.height||0;
  }
  for(let row=0;row<9;row++)for(const side of [-1,1]){
    for(const offset of [57,171,285,520,634,748,862]){
      const z=centreZ+side*offset;
      const x=2127+row*192+42*(offset/862)**2;
      addSeat(x,z,Math.atan2(screenX-x,z-centreZ),null,floorHeight(x,z),true);
    }
  }
  const keypadZ=centreZ+249;
  for(const side of [-1,1]){
    const angle=side*90,x=1170+side*18;
    const keybody=face('theatre-keypad-body',47,72,x,-145,keypadZ,angle);
    interactive.set(keybody,{name:'Inspect theatre keypad',action:()=>window.stationDoor.inspect()});
    window.stationDoor.layout.forEach((key,i)=>{
      const u=(i%3-1)*11.8,y=-149+Math.floor(i/3)*9.7;
      const cap=textFace('console theatre-key',10.3,8.6,x+side*5,y,keypadZ-side*u,angle,key);
      interactive.set(cap,{name:'Press '+key,action:()=>window.stationDoor.press(key)});
    });
  }
  window.theatreScreen=display;window.theatreDoor=cinemaDoor;
  const toggle={name:'Play or pause screening',action:()=>{if(window.stationCinema){window.stationCinema.toggle();return}paused=!paused;if(paused)film.pause();else film.play().catch(()=>{})}};
  interactive.set(display,{name:'Screening theatre · Screen media',media:true,action:()=>window.stationMediaMenu?.(display,null)});
  const console=textFace('console',210,58,4060,-144,-4008,180,'Next screening');
  interactive.set(console,{name:'Next screening',action:()=>{if(window.stationCinema){window.stationCinema.next();return}movie=(movie+1)%films.length;film.src='assets/exhibits/'+films[movie]+'.mp4';paused=false;film.play().catch(()=>{})}});
  function inCinema(){return visitor.x>1170&&Math.abs(visitor.z-centreZ)<halfWidth}
  setInterval(()=>{if(!inCinema()||document.hidden)film.pause();else if(!paused&&film.paused)film.play().catch(()=>{})},600);
  const theatre=document.createElement('button');theatre.textContent='Screening theatre';byId('destinations').prepend(theatre);
  theatre.onclick=()=>{menu.close();rise();window.stationCity?.reset();Object.assign(visitor,{x:1930,z:-5810,yaw:Math.atan2(2420,-770),pitch:-.045});draw()};
  function go(){
    rise();window.stationCity?.reset();keys.clear();
    Object.assign(visitor,{x:0,z:-4390,yaw:0,pitch:.07});draw();
  }
  byId('main-bridge').onclick=go;
  const link=document.createElement('button');link.textContent='Flight bridge';link.onclick=()=>{menu.close();go()};byId('destinations').prepend(link);
  window.liveHelm={go,inCinema,floorHeight,platforms,clear:(x,z)=>{
    if(x>1120){
      if(Math.abs(z-centreZ)>halfWidth-28||x>screenX-20)return false;
      if(x<1210)return Math.abs(z+5040)<178&&passageOpen(cinemaDoor,x,z);
      if(Math.abs(floorHeight(x,z)-floorHeight(visitor.x,visitor.z))>20)return false;
      return true;
    }
    if(Math.abs(x)<845&&Math.abs(z-helmCurve(x)+48)<83)return false;
    return z>top+50&&x>-1120&&(z<-3945||Math.abs(x)<175&&passageOpen(gates[0].door,x,z));
  }};
  if(['#plaza-entry','#keypad-admitted'].includes(location.hash)){
    Object.assign(visitor,window.theatreInvite?{x:1394,z:keypadZ,yaw:-Math.PI/2,pitch:.02}:{x:1247,z:centreZ,yaw:Math.PI/2,pitch:.015});draw();
  }
  // A separately framed doorway leaves the main bridge-to-concourse aisle open.
  const portalX=870;
  for(const side of [-1,1])face('helm-fascia',28,278,portalX,-139,centreZ+side*139,90);
  textFace('portal-name',306,43,portalX,-290,centreZ,90,'Oasis dome');
  textFace('portal-name',395,42,1176,-282,centreZ,90,'Dome ahead · Concourse left');
  const bridgeX=-920,bridgeZ=-5030;
  for(const side of [-1,1])face('helm-fascia',28,278,bridgeX,-139,bridgeZ+side*139,90);
  textFace('portal-name',304,43,bridgeX,-290,bridgeZ,90,'Flight deck · Holodeck');
  if(location.hash==='#from-flight-deck'){Object.assign(visitor,{x:bridgeX+80,z:bridgeZ,yaw:Math.PI/2,pitch:0});draw()}
  let lastX=visitor.x;
  const returnTimer=setInterval(()=>{
    if(lastX>portalX&&visitor.x<=portalX&&Math.abs(visitor.z-centreZ)<124){
      clearInterval(returnTimer);location.assign('oasis-dome.html#from-theatre');
    }
    if(lastX>bridgeX&&visitor.x<=bridgeX&&Math.abs(visitor.z-bridgeZ)<124){
      clearInterval(returnTimer);location.assign('bridge.html#concourse-entry');
    }
    lastX=visitor.x;
  },60);
  if(location.hash==='#bridge')go();
  if(location.hash==='#screening-theatre')theatre.click();
})();

