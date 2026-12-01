// Add the per-session anti-forgery token to every browser form and confirm deletes.
const csrfToken=document.querySelector('meta[name="csrf-token"]')?.content||'';
document.querySelectorAll('form[method="post" i]').forEach(form=>{if(!form.querySelector('input[name="_csrf"]')){const input=document.createElement('input');input.type='hidden';input.name='_csrf';input.value=csrfToken;form.append(input);}});
document.querySelectorAll('form[data-confirm]').forEach(form=>form.addEventListener('submit',event=>{if(!window.confirm(form.dataset.confirm))event.preventDefault();}));

document.querySelectorAll('input[type="password"]').forEach((input,index)=>{
  const wrapper=document.createElement('div');wrapper.className='password-toggle-wrap';
  input.parentNode.insertBefore(wrapper,input);wrapper.append(input);
  input.classList.add('password-toggle-input');
  if(!input.id)input.id=`password-field-${index+1}`;
  const button=document.createElement('button');button.type='button';button.className='password-toggle';button.setAttribute('aria-label','Show password');button.setAttribute('aria-controls',input.id);button.setAttribute('aria-pressed','false');button.title='Show password';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
  const eye=document.createElementNS('http://www.w3.org/2000/svg','path');eye.setAttribute('d','M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z');
  const pupil=document.createElementNS('http://www.w3.org/2000/svg','circle');pupil.setAttribute('cx','12');pupil.setAttribute('cy','12');pupil.setAttribute('r','3');
  const slash=document.createElementNS('http://www.w3.org/2000/svg','path');slash.setAttribute('class','password-eye-slash');slash.setAttribute('d','M3 3l18 18');
  svg.append(eye,pupil,slash);button.append(svg);wrapper.append(button);
  button.addEventListener('click',()=>{const visible=input.type==='password';input.type=visible?'text':'password';button.setAttribute('aria-label',visible?'Hide password':'Show password');button.setAttribute('aria-pressed',String(visible));button.title=visible?'Hide password':'Show password';});
});

const shareButton=document.querySelector('#share-recipe');if(shareButton)shareButton.addEventListener('click',async()=>{const url=window.location.href,title=shareButton.dataset.title||'Recipe',status=document.querySelector('#share-status');try{if(navigator.share){await navigator.share({title,text:'Try this recipe: '+title,url});status.textContent='';}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);status.textContent='Recipe link copied!';}else{window.prompt('Copy this recipe link:',url);}}catch(error){if(error.name!=='AbortError'){window.prompt('Copy this recipe link:',url);}}});
