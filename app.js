const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const menu = $('#menu');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close menu':'Open menu');
  $('#nav').classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target)) toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('#nav').classList.contains('open')){toggleMenu(false);menu.focus()}});
const phases=[
 ['Meta Ads · Lead form','New enquiry received','A prospect responds to a campaign and chooses to receive updates through WhatsApp.'],
 ['Lead review · Sales team','Requirements understood','The team reviews the enquiry and records the prospect’s requirements.'],
 ['WhatsApp · Follow-up','Relevant details shared','With the prospect’s consent, the team shares useful information and offers a time to speak.'],
 ['Next step · Appointment','Conversation booked','The prospect chooses a suitable time and the team records the appointment against the enquiry.']
];
let phase=0;
function setPhase(n){
  phase=n;
  const sample=$('#sample');
  [...sample.children].forEach((el,i)=>el.textContent=phases[n][i]);
  all('[data-phase]').forEach((btn,i)=>{
    btn.classList.toggle('done',i<=phase);
    if(i===phase)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
  });
  $('#advance').firstChild.nodeValue=['Run sample ','Follow up ','Book call ','Replay sample '][n];
  if(!root.classList.contains('quiet')) sample.animate([{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
}
setPhase(0);
$('#advance').onclick=()=>setPhase((phase+1)%4);
all('[data-phase]').forEach(btn=>btn.onclick=()=>setPhase(Number(btn.dataset.phase)));

$('#privacy').onclick=()=>{
  $('#read').innerHTML='<div><h3>Privacy</h3><p>This site has no forms and no analytics cookies. The WhatsApp buttons open WhatsApp with a short message filled in, and we receive it only when you press send there. The LeadOS demonstration uses illustrative data.</p></div>';
  $('#reader').showModal();
};
all('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{
    const r=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
  });
});
$('#year').textContent=new Date().getFullYear();
