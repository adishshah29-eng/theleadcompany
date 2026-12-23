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

const selected=new Set();
const service=$('#service-select');
const tags=all('.tags button');
const groups=all('[data-group]');
for(const a of groups){
  service.add(new Option(a.dataset.group));
  a.onclick=()=>{
    if(!selected.size) {
      service.value=a.dataset.group;
      selected.add(a.dataset.group);
    }
    renderChoices();
  };
}
function removeChoice(label){
  selected.delete(label);
  const remaining=tags.filter(btn=>selected.has(btn.textContent));
  if(!remaining.some(btn=>btn.closest('.inside').querySelector('.add').dataset.group===service.value)
      && !selected.has(service.value)){
    const last=remaining.at(-1);
    service.value=last?last.closest('.inside').querySelector('.add').dataset.group:[...selected].at(-1) || service.options[0].value;
  }
  renderChoices();
}
function renderChoices(){
  tags.forEach(btn=>btn.setAttribute('aria-pressed',String(selected.has(btn.textContent))));
  $('#selected').replaceChildren();
  for(const choice of selected){
    const button=document.createElement('button');
    button.type='button';button.textContent=choice+' ×';button.setAttribute('aria-label','Remove '+choice);
    button.onclick=()=>removeChoice(choice);
    $('#selected').append(button);
  }
  groups.forEach(a=>{
    a.firstChild.nodeValue=selected.size?'Review enquiry ('+selected.size+') ':'Add to enquiry ';
    a.setAttribute('aria-label',selected.size?'Review enquiry ('+selected.size+')':'Add '+a.dataset.group+' to enquiry');
  });
}
renderChoices();
tags.forEach(btn=>btn.onclick=()=>{
  const label=btn.textContent;
  if(selected.has(label))return removeChoice(label);
  service.value=btn.closest('.inside').querySelector('.add').dataset.group;
  selected.delete(service.value);
  selected.add(label);
  renderChoices();
});
const form=$('#project-form'),statusText=$('#form-status');
function brief(){
  const data=new FormData(form);
  const goal=data.get('message').trim();
  form.elements.message.setCustomValidity(goal?'':'Please describe your project.');
  if(!form.reportValidity())return '';
  return ['THE LEAD COMPANY','Project enquiry','',data.get('name').trim(),data.get('email'),data.get('company').trim(),data.get('phone').trim(),'',
    'Engagement — '+data.get('engagement'),
    'Focus — '+data.get('service'),selected.size?'Services — '+[...selected].join(', '):'','','Project goals',goal].join('\n');
}
form.elements.message.oninput=()=>form.elements.message.setCustomValidity('');
form.onsubmit=e=>{
  e.preventDefault();
  const content=brief();if(!content)return;
  const a=document.createElement('a');a.href='https://wa.me/918828063384?text='+encodeURIComponent(content);
  a.target='_blank';a.rel='noopener';
  document.body.append(a);a.click();a.remove();
  statusText.textContent='WhatsApp is opening with your brief. Press send there to reach us. No WhatsApp? Email mewadagautam@gmail.com.';
};
$('#share').onclick=async()=>{
  const text=brief();if(!text)return;
  try{
    if(navigator.share){await navigator.share({title:'Project brief',text});return}
    await navigator.clipboard.writeText(text);
    statusText.textContent='Your brief has been copied. Paste it into your email or messaging app.';
  }catch(err){
    if(err.name==='AbortError')return;
    $('#read').innerHTML='<div><h3>Share your brief</h3><textarea aria-label="Project brief" readonly rows="9" style="color:inherit"></textarea></div>';
    $('#read textarea').value=text;$('#reader').showModal();$('#read textarea').select();
  }
};
$('#privacy').onclick=()=>{
  $('#read').innerHTML='<div><h3>Privacy</h3><p>Your project brief is assembled in your browser. Sending it opens WhatsApp with the text filled in, and we receive it only when you press send there. Sharing uses your device’s sharing options or clipboard. This site has no analytics cookies and does not submit the form to a server. The LeadOS demonstration uses illustrative data.</p></div>';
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
