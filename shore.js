// Isolated playable fable. The URL contains choices only. No game storage.
import {mount} from './shore-art.js';
const $ = selector => document.querySelector(selector);
const dialog = $('dialog');
let scene, state;
const facts = 'In the year 148 world, Eshimi is a Gripper maker in Zelverholm. Grippers have grasping hands, tools and language. This shore, the apprentice and the tide are imagined.';
const stages = ['Low tide','Rising tide','Last light','Next morning'];
function play(path) {
  const net = path[0] === 'b', taught = path[1] === 'b', seeded = path[2] === 'b';
  const haul = net ? 5 : 3, apprentice = net ? 4 : 2;
  const log = [];
  let food = 0;
  if(path.length) {
    food = net ? 0 : 3;
    log.push(net ? 'Eshimi wove a reed sieve. It catches five clams per turn instead of three.' : 'Eshimi dug out three clams by hand.');
  }
  if(path.length>1) {
    food += taught ? 1 : haul;
    log.push(taught ? 'Eshimi showed a neighbour how to '+(net?'sift the sand':'dig by hand')+'. One clam went into the pot. The neighbour can now bring in '+apprentice+' per turn.' : 'Eshimi gathered '+haul+' more. No one else learned the technique.');
  }
  if(path.length>2) {
    food += (seeded ? 0 : haul) + (taught ? apprentice : 0);
    log.push((seeded ? 'Eshimi planted a new clam bed.' : 'Eshimi brought in '+haul+'.')+(taught?' The neighbour added '+apprentice+'.':''));
    log.push(food>=6 ? 'All three tables received a pair of clams.' : 'The kitchens were short by '+(6-food)+'.');
  }
  return {path,net,taught,seeded,food,haul,apprentice,log,tomorrow:(seeded?3:0)+(taught?apprentice:0)};
}
function show() {
  const raw=location.hash.slice(1);
  const s=state=play(/^[ab]{0,3}$/.test(raw)?raw:'');
  const {path,net,taught,food,haul,apprentice,log,tomorrow}=s, i=path.length;
  const steps=[
    ['Before the tide','Three tables need two clams each by dark. Eshimi has three turns. Dig now, or weave a sieve that gathers five at a time?','Dig by hand  +3','Weave a sieve'],
    [net?'The sieve holds':'Three in the pot','Teach a neighbour? You’ll dig one clam now. They’ll add '+apprentice+' at dusk and every morning after.','Gather  +'+haul,'Teach  +1'],
    [taught?'Two pairs of hands':'One last turn',(taught?'Your neighbour will bring '+apprentice+' more. ':'')+'Planting a bed yields three each morning, starting tomorrow. Can you spare the last turn?','Gather  +'+haul,'Plant a clam bed'],
    [food>=6?(tomorrow?'A shore that gives':'Supper for all'):'One table goes short',
      (food>=6?'All three tables ate. '+(food>6?(food-6)+' left over. ':''):'The village needed '+(6-food)+' more. ')+(tomorrow?'The village now gathers '+tomorrow+' each morning without Eshimi.':'Tomorrow’s catch still depends on Eshimi.'),'See why','Try another tide']
  ];
  const [title,desc,a,b]=steps[i];
  $('#time').textContent=stages[i];
  $('#stats').textContent=food+' / 6 clams';
  $('h1').textContent=title;
  $('#story').textContent=desc;
  $('#actions').replaceChildren(...[a,b].map((label,n)=>{
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{
      if(i===3&&!n) return journal();
      if($('#look').textContent==='See village')$('#look').click();
      history.pushState(null,'',location.pathname+location.search+(i===3?'':'#'+path+'ab'[n]));
      show();
      $('#actions button').focus({preventScroll:true});
    };
    return button;
  }));
  scene?.update(s);
}
function ask(){
  const {taught,net,food,path,apprentice,seeded}=state;
  const answers=[
    ['How many more do we need?',food>=6?'We have enough for all three tables.':(6-food)+' more clams. We have '+food+' of the six we need.'],
    ['What can you make?',net?'I wove a sieve. I can gather five clams at a time.':path.length?'I chose to dig by hand. I can gather three clams at a time.':'I can weave a sieve from the reeds. It will take my whole first turn.'],
    ['Who else knows how?',(taught?'My neighbour learned from me and can bring in '+apprentice+' at a time.':'I haven’t taught my neighbour yet.')+(seeded?' Our new bed also supplies three each morning.':'')]
  ];
  dialog.querySelector('h2').textContent='Ask Eshimi';
  $('#entries').replaceChildren(...answers.map(([q,a])=>{
    const p=document.createElement('p'),button=document.createElement('button');
    button.textContent=q;button.onclick=()=>{p.textContent=a};
    p.append(button);return p;
  }));
  dialog.showModal();
}
$('#ask').onclick=ask;
function journal(){
  dialog.querySelector('h2').textContent='Before the tide';
  const {log,taught,apprentice,seeded,path}=state;
  $('#entries').replaceChildren(...[...log,
    'Who can gather without Eshimi? '+(taught?'One neighbour learned the technique and gathers '+apprentice+' at a time.':'No apprentice yet.')+(seeded?' The new bed supplies another three.':''),
    facts,path.length?'Bookmark this address to return to this tide. Your world saves stay separate.':'Each choice updates this page’s address.'].map(t=>{
      const p=document.createElement('p');p.textContent=t;return p;
    }));
  dialog.showModal();
}
$('#book').onclick=journal;
$('#look').onclick=()=>{$('#look').textContent=scene.zoom()?'See village':'Look closer'};
window.addEventListener('popstate',show);
show();
try {scene=await mount($('canvas'));scene.update(state)}
catch(e){console.error(e);$('#fail').hidden=false;$('#look').hidden=true}
