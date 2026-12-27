/* Independent browser prototype. No Tizen calls, discovery or installation code. */
window.Home = window.Home || {};
Home.config = {
 version: '0.4.26', schema: 2, storageKey: 'custom-home.browser.v2',
 apps: [
  {id:'netflix',label:'Netflix',kind:'app',brand:'netflix',collection:'north'},
  {id:'tet',label:'Tet+',kind:'app',brand:'tet'},
  {id:'hbo',label:'HBO Max',kind:'app',brand:'hbo'},
  {id:'youtube',label:'YouTube',kind:'app',brand:'youtube',collection:'earth'},
  {id:'disney',label:'Disney+',kind:'app',brand:'disney',collection:'cosmos'},
  {id:'prime',label:'Prime Video',kind:'app',brand:'prime',collection:'ocean'},
  {id:'apple',label:'Apple TV',kind:'app',brand:'apple',collection:'north'},
  {id:'spotify',label:'Spotify',kind:'app',brand:'spotify',collection:'earth'},
  {id:'plex',label:'Plex',kind:'app',brand:'plex',collection:'ocean'},
  {id:'go3',label:'Go3',kind:'app',brand:'go3',collection:'north'},
  {id:'internet',label:'Home Cinema',kind:'app',brand:'internet',collection:'cosmos'},
  {id:'ps5',label:'PlayStation 5 Pro',kind:'hdmi',port:1,brand:'ps5',collection:'ps5'},
  {id:'pc',label:'PC',kind:'hdmi',port:2,brand:'pc',collection:'pc'}
 ],
 seedOrder:['netflix','go3','tet','youtube','spotify','pc','hbo','disney','prime','apple','plex','internet'],
 defaults:{dockMembers:[],mode:'hybrid',windowDays:30,frequencyWeight:0.6,halfLife:7,pins:[],hidden:[],manual:[],hdmi:'always',brightness:50,accent:'white',font:'sans',iconSize:100,highlight:'outline',animation:140,debounce:500,crossfade:650,rotation:10,slideshow:true,clockVisible:true,clockSize:78,weatherMode:'sample',weatherRefresh:30,forecast:true,lastTile:'netflix',artworkEnabled:true,alwaysLabels:false},
 art:{
  ps5:[{file:'ps5-pulse.svg',title:'Play has no limits.',description:'Your next adventure starts here. Switch to PlayStation 5 Pro on HDMI 1.',tag:'PLAYSTATION 5 PRO / HDMI 1'},{file:'ps5-orbit.svg',title:'Beyond the familiar.',description:'New worlds. Bigger possibilities. Your console, ready when you are.',tag:'PLAYSTATION 5 PRO / HDMI 1'},{file:'ps5-horizon.svg',title:'One more adventure.',description:'Settle in, pick up the controller and make the next moment yours.',tag:'PLAYSTATION 5 PRO / HDMI 1'}],
  north:[{file:'alpine.jpg',title:'The quiet north',description:'Far from the familiar. A journey through still waters, distant peaks and the places in between.',tag:'LANDSCAPES / VOL. 01'}, {file:'summit.jpg',title:'Where the world falls silent',description:'Above the clouds, a different perspective. Follow the light to the edge of the mountains.',tag:'LANDSCAPES / VOL. 02'}],
  earth:[{file:'forest.jpg',title:'Outside the ordinary',description:'Take the slower path. Discover the beauty hidden beneath the canopy and beyond the everyday.',tag:'NATURE / VOL. 01'}, {file:'ocean.jpg',title:'A little further',description:'Open water, endless possibilities. A visual escape to the places worth slowing down for.',tag:'NATURE / VOL. 02'}],
  cosmos:[{file:'space.jpg',title:'Beyond the horizon',description:'A world without borders. A new perspective on the planet we call home.',tag:'COSMOS / VOL. 01'}, {file:'night.jpg',title:'After the last light',description:'When the day slips away, a universe of possibility comes into view.',tag:'COSMOS / VOL. 02'}],
  ocean:[{file:'ocean.jpg',title:'Into the blue',description:'Let the world drift away. A collection of quiet moments from the open ocean.',tag:'OCEAN / VOL. 01'}, {file:'alpine.jpg',title:'Still waters',description:'A moment between the mountains. Find something extraordinary in the everyday.',tag:'OCEAN / VOL. 02'}],
  pc:[{file:'night.jpg',title:'Your space. Your possibilities.',description:'PC · HDMI 2. Pick up where you left off, with your own desktop on the big screen.',tag:'PERSONAL INPUT / HDMI 2'}, {file:'space.jpg',title:'A bigger perspective',description:'Your PC, your world. Continue on your connected HDMI 2 input.',tag:'PERSONAL INPUT / HDMI 2'}]
 }
};
