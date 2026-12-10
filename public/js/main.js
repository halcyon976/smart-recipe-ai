// Add the per-session anti-forgery token to every browser form and confirm deletes.
const csrfToken=document.querySelector('meta[name="csrf-token"]')?.content||'';
document.querySelectorAll('form[method="post" i]').forEach(form=>{if(!form.querySelector('input[name="_csrf"]')){const input=document.createElement('input');input.type='hidden';input.name='_csrf';input.value=csrfToken;form.append(input);}});
document.querySelectorAll('form[data-confirm]').forEach(form=>form.addEventListener('submit',event=>{if(!window.confirm(form.dataset.confirm))event.preventDefault();}));
function readableError(value,fallback){if(typeof value==='string'&&value.trim()&&value.trim()!=='[object Object]')return value;if(Array.isArray(value)){const parts=value.map(item=>readableError(item,'')).filter(Boolean);if(parts.length)return parts.join(' ');}if(value&&typeof value==='object'){for(const key of ['message','detail','error','msg'])if(typeof value[key]==='string'&&value[key].trim()&&value[key].trim()!=='[object Object]')return value[key];}return fallback;}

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

const loginForm=document.querySelector('form[action="/login"]');
if(loginForm){
  const submitButton=loginForm.querySelector('button:not([type]),button[type="submit"]');
  const loginMessage=document.createElement('div');loginMessage.className='alert alert-danger mt-3 d-none';loginMessage.setAttribute('role','alert');loginMessage.setAttribute('aria-live','assertive');
  loginForm.insertBefore(loginMessage,submitButton||null);
  loginForm.addEventListener('submit',async event=>{
    event.preventDefault();loginMessage.classList.add('d-none');
    const originalText=submitButton?.textContent;
    if(submitButton){submitButton.disabled=true;submitButton.textContent='Checking…';}
    try{
      const response=await fetch(loginForm.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(loginForm))});
      const body=await response.text();let result={};try{result=JSON.parse(body);}catch{}
      if(response.ok&&result.redirect){window.location.assign(result.redirect);return;}
      loginMessage.textContent=readableError(result.error,response.status===429?body||'Too many login attempts. Wait a little and try again.':response.status===403?'This form expired. Refresh the page and try again.':'Email or password is incorrect.');
      loginMessage.classList.remove('d-none');
    }catch{
      loginMessage.textContent='Could not reach the website. Check your connection and try again.';loginMessage.classList.remove('d-none');
    }finally{
      if(submitButton){submitButton.disabled=false;submitButton.textContent=originalText;}
    }
  });
}

const signupForm=document.querySelector('form[action="/signup"]');
if(signupForm){
  const submitButton=signupForm.querySelector('button:not([type]),button[type="submit"]');
  const signupMessage=document.createElement('div');signupMessage.className='alert alert-danger mt-3 d-none';signupMessage.setAttribute('role','alert');signupMessage.setAttribute('aria-live','assertive');
  signupForm.insertBefore(signupMessage,submitButton||null);
  signupForm.addEventListener('submit',async event=>{
    event.preventDefault();signupMessage.classList.add('d-none');
    const originalText=submitButton?.textContent;
    if(submitButton){submitButton.disabled=true;submitButton.textContent='Creating account…';}
    try{
      const response=await fetch(signupForm.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(signupForm))});
      const body=await response.text();let result={};try{result=JSON.parse(body);}catch{}
      if(response.ok&&result.redirect){window.location.assign(result.redirect);return;}
      signupMessage.textContent=readableError(result.error,response.status===429?body||'Too many signup attempts. Try again later.':response.status===403?'This form expired. Refresh the page and try again.':'Please check the details and try again.');
      signupMessage.classList.remove('d-none');
    }catch{
      signupMessage.textContent='Could not reach the website. Check your connection and try again.';signupMessage.classList.remove('d-none');
    }finally{
      if(submitButton){submitButton.disabled=false;submitButton.textContent=originalText;}
    }
  });
}

const recipeForm=document.querySelector('form[enctype="multipart/form-data"]');
if(recipeForm){
  const submitButton=recipeForm.querySelector('button:not([type]),button[type="submit"]');
  const recipeMessage=document.createElement('div');recipeMessage.className='alert alert-danger mt-3 d-none';recipeMessage.setAttribute('role','alert');recipeMessage.setAttribute('aria-live','assertive');
  recipeForm.insertBefore(recipeMessage,submitButton||null);
  recipeForm.addEventListener('submit',async event=>{
    event.preventDefault();recipeMessage.classList.add('d-none');
    const originalText=submitButton?.textContent;
    if(submitButton){submitButton.disabled=true;submitButton.textContent='Saving recipe…';}
    try{
      const videoInput=recipeForm.querySelector('input[name="video"]');
      const selectedVideo=videoInput?.files?.[0];
      const videoStatus=recipeForm.querySelector('#video-upload-status');
      const removeVideo=recipeForm.querySelector('#remove-video');
      if(selectedVideo){
        if(selectedVideo.size>45*1024*1024)throw new Error('Video too large. Choose a video under 45 MB.');
        if(!['video/mp4','video/webm','video/quicktime'].includes(selectedVideo.type))throw new Error('Choose an MP4, WebM, or MOV video.');
        const config={url:recipeForm.dataset.storageUrl,key:recipeForm.dataset.storageKey};
        if(!config.url||!config.key)throw new Error('Video storage is not configured yet. Add the Supabase publishable key to the hosting settings.');
        if(submitButton)submitButton.textContent='Preparing video upload…';
        if(videoStatus)videoStatus.textContent='Preparing secure upload…';
        const ticketResponse=await fetch('/api/recipe-video-upload-url',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrfToken},body:JSON.stringify({mimeType:selectedVideo.type,size:selectedVideo.size})});
        const ticketBody=await ticketResponse.text();let ticket={};try{ticket=JSON.parse(ticketBody);}catch{}
        if(!ticketResponse.ok)throw new Error(readableError(ticket.error,'Could not prepare the video upload. Please try again.'));
        if(videoStatus)videoStatus.textContent='Uploading video to Supabase…';
        if(submitButton)submitButton.textContent='Uploading video…';
        const uploadResponse=await fetch(ticket.uploadUrl,{method:'PUT',headers:{'Content-Type':selectedVideo.type,'apikey':config.key,'Authorization':`Bearer ${config.key}`,'x-upsert':'false'},body:selectedVideo});
        if(!uploadResponse.ok)throw new Error('The video could not be uploaded. Check that the recipe_videos bucket allows this video type and files up to 45 MB.');
        recipeForm.querySelector('#video-path').value=ticket.path;
        if(removeVideo)removeVideo.checked=false;
        if(videoStatus)videoStatus.textContent='Video uploaded. Saving recipe…';
      }
      const formData=new FormData(recipeForm);
      formData.delete('video');
      const response=await fetch(recipeForm.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json'},body:formData});
      const body=await response.text();let result={};try{result=JSON.parse(body);}catch{}
      if(response.ok&&result.redirect){window.location.assign(result.redirect);return;}
      const tooLarge=response.status===413||/REQUEST_ENTITY_TOO_LARGE|FUNCTION_PAYLOAD_TOO_LARGE|Payload Too Large/i.test(body);
      recipeMessage.textContent=tooLarge?'Image too large. Choose an image under 5 MB.':readableError(result.error,response.status===403?'This form expired. Refresh the page and try again.':response.status===429?body||'Too many submissions. Please try again later.':'The recipe could not be saved. Check that the photo is a JPG, PNG, WebP, or GIF under 5 MB, then review the recipe details and try again.');
      recipeMessage.classList.remove('d-none');
    }catch(error){
      const videoStatus=recipeForm.querySelector('#video-upload-status');if(videoStatus)videoStatus.textContent='';
      recipeMessage.textContent=error.message||'Could not reach the website. Your recipe details are still here; please try again.';recipeMessage.classList.remove('d-none');
    }finally{
      if(submitButton){submitButton.disabled=false;submitButton.textContent=originalText;}
    }
  });
}

document.querySelectorAll('form[action^="/recipes/"][action$="/favorite"]').forEach(form=>{
  const button=form.querySelector('button');if(!button)return;
  const status=document.createElement('span');status.className='small text-muted ms-2';status.setAttribute('role','status');form.after(status);
  form.addEventListener('submit',async event=>{
    event.preventDefault();button.disabled=true;status.textContent='';status.classList.remove('text-danger');
    try{
      const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form))});
      const body=await response.text();let result={};try{result=JSON.parse(body);}catch{}
      if(!response.ok||typeof result.favorited!=='boolean')throw new Error(readableError(result.error,response.status===429?body:'Could not update favorites. Please try again.'));
      button.classList.toggle('btn-primary',result.favorited);button.classList.toggle('btn-outline-primary',!result.favorited);button.textContent=result.favorited?'♥ Saved to favorites':'♡ Save to favorites';status.textContent=result.favorited?'Added to favorites.':'Removed from favorites.';
    }catch(error){status.textContent=error.message||'Could not update favorites. Please try again.';status.classList.add('text-danger');}
    finally{button.disabled=false;}
  });
});

const shareButton=document.querySelector('#share-recipe');if(shareButton)shareButton.addEventListener('click',async()=>{const url=window.location.href,title=shareButton.dataset.title||'Recipe',status=document.querySelector('#share-status');try{if(navigator.share){await navigator.share({title,text:'Try this recipe: '+title,url});status.textContent='';}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);status.textContent='Recipe link copied!';}else{window.prompt('Copy this recipe link:',url);}}catch(error){if(error.name!=='AbortError'){window.prompt('Copy this recipe link:',url);}}});

function makeCommentNode(comment,isReply=false){
  const comments=document.querySelector('#recipe-comments');
  const article=document.createElement('article');article.className=`comment-card border rounded p-3${isReply?' comment-reply':''}`;article.id=`comment-${comment.id}`;article.dataset.commentId=comment.id;article.dataset.createdAt=comment.created_at;
  const header=document.createElement('p');header.className='mb-1';
  const author=document.createElement('strong');author.textContent=comment.author_name;
  const date=document.createElement('span');date.className='small text-muted';const when=new Date(comment.created_at);date.textContent=Number.isNaN(when.getTime())?'':` ${when.toLocaleDateString()}`;header.append(author,date);
  if(!isReply&&comment.pinned_at){const badge=document.createElement('span');badge.className='badge text-bg-warning ms-1';badge.dataset.pinnedLabel='';badge.textContent='Pinned by recipe owner';header.append(badge);}
  const body=document.createElement('p');body.className='comment-body mb-2';body.textContent=comment.body;
  const actions=document.createElement('div');actions.className='d-flex flex-wrap align-items-center gap-2';
  if(comments?.dataset.canInteract==='true'){
    const like=document.createElement('button');like.className=comment.liked_by_me?'btn btn-sm btn-danger':'btn btn-sm btn-outline-danger';like.type='button';like.dataset.commentLike='';like.dataset.url=`${window.location.pathname}/comments/${comment.id}/like`;like.setAttribute('aria-pressed',String(Boolean(comment.liked_by_me)));like.setAttribute('aria-label',comment.liked_by_me?'Remove your heart':'Heart this comment');like.innerHTML=`<span aria-hidden="true">♥</span> <span data-like-count>${Number(comment.like_count)||0}</span>`;actions.append(like);
  }else{const hearts=document.createElement('span');hearts.className='small text-muted';hearts.dataset.liveHeartCount='';hearts.textContent=`♥ ${Number(comment.like_count)||0}`;actions.append(hearts);}
  if(!isReply&&comments?.dataset.canInteract==='true'){
    const details=document.createElement('details');details.className='comment-reply-control';
    const summary=document.createElement('summary');summary.className='btn btn-sm btn-outline-secondary';summary.textContent='Reply';details.append(summary);
    const form=document.createElement('form');form.className='mt-2';form.method='post';form.action=`${window.location.pathname}/comments`;form.dataset.replyForm='';
    const token=document.createElement('input');token.type='hidden';token.name='_csrf';token.value=csrfToken;
    const parent=document.createElement('input');parent.type='hidden';parent.name='parent_comment_id';parent.value=comment.id;
    const textarea=document.createElement('textarea');textarea.className='form-control mb-2';textarea.name='body';textarea.rows=2;textarea.maxLength=1000;textarea.required=true;textarea.placeholder='Write a reply';textarea.setAttribute('aria-label',`Reply to ${comment.author_name}`);
    const post=document.createElement('button');post.className='btn btn-primary btn-sm';post.type='submit';post.textContent='Post reply';
    const status=document.createElement('span');status.className='small text-muted ms-2';status.dataset.commentStatus='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    form.append(token,parent,textarea,post,status);details.append(form);actions.append(details);
  }
  if(!isReply&&comments?.dataset.canPin==='true'){
    const pin=document.createElement('button');pin.className='btn btn-sm btn-outline-secondary';pin.type='button';pin.dataset.commentPin='';pin.dataset.url=`${window.location.pathname}/comments/${comment.id}/pin`;pin.dataset.pinned='false';pin.setAttribute('aria-pressed','false');pin.textContent='Pin comment';actions.append(pin);
  }
  const status=document.createElement('span');status.className='small text-muted';status.dataset.commentActionStatus='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');actions.append(status);
  article.append(header,body,actions);
  if(!isReply&&comment.replies?.length){const replies=document.createElement('div');replies.className='comment-replies border-start ps-3 mt-3 ms-1 d-grid gap-2';for(const reply of comment.replies)replies.append(makeCommentNode(reply,true));article.append(replies);}
  return article;
}

const commentsContainer=document.querySelector('#recipe-comments');
const knownCommentIds=new Set(commentsContainer?[...commentsContainer.querySelectorAll('[data-comment-id]')].map(node=>String(node.dataset.commentId)):[]);

function syncCommentNode(comment,isReply=false){
  const existing=document.getElementById(`comment-${comment.id}`);
  const card=existing||makeCommentNode(comment,isReply);
  card.dataset.createdAt=comment.created_at;
  const body=card.querySelector(':scope > .comment-body');if(body&&body.textContent!==comment.body)body.textContent=comment.body;
  const header=card.querySelector(':scope > p');
  let pinBadge=card.querySelector('[data-pinned-label]');
  if(!isReply&&comment.pinned_at){card.classList.add('comment-pinned');if(!pinBadge){pinBadge=document.createElement('span');pinBadge.className='badge text-bg-warning ms-1';pinBadge.dataset.pinnedLabel='';pinBadge.textContent='Pinned by recipe owner';(header||card.querySelector('p'))?.append(pinBadge);}}
  else if(!isReply){card.classList.remove('comment-pinned');pinBadge?.remove();}
  const like=card.querySelector('[data-comment-like]');
  if(like){like.setAttribute('aria-pressed',String(Boolean(comment.liked_by_me)));like.setAttribute('aria-label',comment.liked_by_me?'Remove your heart':'Heart this comment');like.classList.toggle('btn-danger',Boolean(comment.liked_by_me));like.classList.toggle('btn-outline-danger',!comment.liked_by_me);const count=like.querySelector('[data-like-count]');if(count&&count.textContent!==String(Number(comment.like_count)||0))count.textContent=Number(comment.like_count)||0;}
  else{const count=card.querySelector(':scope > div [data-live-heart-count]');const value=`♥ ${Number(comment.like_count)||0}`;if(count&&count.textContent!==value)count.textContent=value;}
  const pin=card.querySelector('[data-comment-pin]');if(pin){const label=comment.pinned_at?'Unpin':'Pin comment';pin.dataset.pinned=String(Boolean(comment.pinned_at));pin.setAttribute('aria-pressed',String(Boolean(comment.pinned_at)));if(pin.textContent!==label)pin.textContent=label;}
  if(!isReply&&Array.isArray(comment.replies)&&comment.replies.length){let replies=card.querySelector(':scope > .comment-replies');if(!replies){replies=document.createElement('div');replies.className='comment-replies border-start ps-3 mt-3 ms-1 d-grid gap-2';card.append(replies);}for(const reply of comment.replies){const isNew=!document.getElementById(`comment-${reply.id}`);const replyCard=syncCommentNode(reply,true);if(isNew){replies.append(replyCard);knownCommentIds.add(String(reply.id));}}}
  return card;
}

async function refreshRecipeComments(){
  const list=document.querySelector('#recipe-comments');if(!list||document.hidden)return;
  try{
    const response=await fetch(`${window.location.pathname}/comments`,{credentials:'same-origin',headers:{'Accept':'application/json'}});
    if(!response.ok)return;
    const result=await response.json();if(!Array.isArray(result.comments))return;
    list.querySelector('[data-no-comments]')?.remove();
    const newPeople=[];
    const orderedCards=[];
    for(const comment of result.comments){
      if(!knownCommentIds.has(String(comment.id))){knownCommentIds.add(String(comment.id));newPeople.push(comment.author_name);}
      for(const reply of comment.replies||[]){if(!knownCommentIds.has(String(reply.id))){knownCommentIds.add(String(reply.id));newPeople.push(reply.author_name);}}
      const isNew=!document.getElementById(`comment-${comment.id}`);const card=syncCommentNode(comment,false);orderedCards.push(card);if(isNew)list.append(card);
    }
    orderedCards.forEach((card,index)=>{const current=list.querySelectorAll(':scope > .comment-card')[index];if(current!==card)list.insertBefore(card,current||null);});
    const liveStatus=document.querySelector('#comment-live-status');
    if(newPeople.length&&liveStatus){const names=[...new Set(newPeople)];liveStatus.textContent=names.length===1?`${names[0]} added a comment or reply.`:'New comments or replies have arrived.';}
  }catch{
    // A temporary network failure should not interrupt reading or writing comments.
  }
}

if(commentsContainer){
  let pollRunning=false;
  window.setInterval(async()=>{if(pollRunning||document.hidden)return;pollRunning=true;try{await refreshRecipeComments();}finally{pollRunning=false;}},1000);
}

document.addEventListener('submit',async event=>{
  const form=event.target;
  if(!(form instanceof HTMLFormElement)||(!form.matches('[data-comment-form]')&&!form.matches('[data-reply-form]')))return;
  const input=form.querySelector('textarea[name="body"]'),button=form.querySelector('button[type="submit"],button:not([type])'),status=form.querySelector('[data-comment-status]'),comments=document.querySelector('#recipe-comments');
  if(!input||!button||!comments)return;
  event.preventDefault();
  if(!input.value.trim()){input.focus();return;}
  const previousText=button.textContent;button.disabled=true;button.textContent='Posting…';if(status){status.textContent='';status.classList.remove('text-danger');}
  try{
    const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form))});
    const responseText=await response.text();let result={};try{result=JSON.parse(responseText);}catch{}
    if(!response.ok||!result.comment)throw new Error(readableError(result.error,response.status===429?responseText:'The comment could not be posted. Please try again.'));
    const parentId=form.querySelector('[name="parent_comment_id"]')?.value;
    knownCommentIds.add(String(result.comment.id));
    if(parentId){
      const parent=comments.querySelector(`[data-comment-id="${CSS.escape(parentId)}"]`);if(!parent)throw new Error('Reply posted, but the comment list could not update. Refresh to see it.');
      let replies=parent.querySelector(':scope > .comment-replies');if(!replies){replies=document.createElement('div');replies.className='comment-replies border-start ps-3 mt-3 ms-1 d-grid gap-2';parent.append(replies);}replies.append(makeCommentNode(result.comment,true));
    }else{comments.querySelector('[data-no-comments]')?.remove();comments.prepend(makeCommentNode(result.comment));}
    input.value='';if(status)status.textContent=parentId?'Reply posted.':'Comment posted.';
  }catch(error){if(status){status.textContent=error.message||'The comment could not be posted. Please try again.';status.classList.add('text-danger');}}
  finally{button.disabled=false;button.textContent=previousText;}
});

document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-comment-like],[data-comment-pin]');if(!button)return;
  const isLike=button.hasAttribute('data-comment-like'),status=button.closest('[data-comment-id]')?.querySelector('[data-comment-action-status]');
  button.disabled=true;if(status){status.textContent='';status.classList.remove('text-danger');}
  try{
    const response=await fetch(button.dataset.url,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','X-CSRF-Token':csrfToken}});
    const body=await response.text();let result={};try{result=JSON.parse(body);}catch{}
    if(!response.ok)throw new Error(readableError(result.error,'Could not update this comment. Please try again.'));
    if(isLike){button.setAttribute('aria-pressed',String(result.liked));button.setAttribute('aria-label',result.liked?'Remove your heart':'Heart this comment');button.classList.toggle('btn-danger',result.liked);button.classList.toggle('btn-outline-danger',!result.liked);button.querySelector('[data-like-count]').textContent=result.likeCount;}
    else{
      button.dataset.pinned=String(result.pinned);button.setAttribute('aria-pressed',String(result.pinned));button.textContent=result.pinned?'Unpin':'Pin comment';
      document.querySelectorAll('[data-comment-pin]').forEach(other=>{if(other!==button){other.dataset.pinned='false';other.setAttribute('aria-pressed','false');other.textContent='Pin comment';const otherCard=other.closest('[data-comment-id]');otherCard?.classList.remove('comment-pinned');otherCard?.querySelector('[data-pinned-label]')?.remove();}});
      const card=button.closest('[data-comment-id]'),header=card?.querySelector('p');card?.classList.toggle('comment-pinned',result.pinned);let badge=header?.querySelector('[data-pinned-label]');if(result.pinned&&!badge){badge=document.createElement('span');badge.className='badge text-bg-warning ms-1';badge.dataset.pinnedLabel='';badge.textContent='Pinned by recipe owner';header?.append(badge);}else if(!result.pinned)badge?.remove();
      const rootList=document.querySelector('#recipe-comments');if(result.pinned&&card)rootList?.prepend(card);else if(rootList){[...rootList.querySelectorAll(':scope > .comment-card')].sort((a,b)=>new Date(b.dataset.createdAt)-new Date(a.dataset.createdAt)).forEach(item=>rootList.append(item));}
    }
    if(status)status.textContent=isLike?(result.liked?'Heart added.':'Heart removed.'):(result.pinned?'Comment pinned.':'Comment unpinned.');
  }catch(error){if(status){status.textContent=error.message||'Could not update this comment. Please try again.';status.classList.add('text-danger');}}
  finally{button.disabled=false;}
});

document.querySelectorAll('[data-share-list]').forEach(button=>button.addEventListener('click',async()=>{const url=button.dataset.url,title=button.dataset.title||'Recipe list',status=button.parentElement.querySelector('[data-list-share-status]');try{if(navigator.share){await navigator.share({title,text:'Check out this recipe list: '+title,url});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);if(status)status.textContent='List link copied!';}else{window.prompt('Copy this recipe list link:',url);}}catch(error){if(error.name!=='AbortError')window.prompt('Copy this recipe list link:',url);}}));

document.querySelectorAll('[data-add-to-list-form]').forEach(form=>{
  const button=form.querySelector('button');
  const select=form.querySelector('select[name="list_id"]');
  const status=form.querySelector('[data-list-add-status]');
  if(!button||!select||!status)return;
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!select.value){select.focus();return;}
    const listName=select.selectedOptions[0]?.textContent?.trim()||'your list';
    const originalText=button.textContent;
    button.disabled=true;button.textContent='Adding…';status.textContent='';status.classList.remove('text-danger');
    try{
      const response=await fetch(form.action,{method:'POST',credentials:'same-origin',headers:{'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form))});
      const responseText=await response.text();let result={};try{result=JSON.parse(responseText);}catch{}
      if(!response.ok||typeof result.added!=='boolean')throw new Error(readableError(result.error,response.status===429?responseText:'Could not add this recipe to the list. Please try again.'));
      status.textContent=result.added?`Added to “${listName}”.`:`Already in “${listName}”.`;
      if(result.added)select.value='';
    }catch(error){status.textContent=error.message||'Could not add this recipe to the list. Please try again.';status.classList.add('text-danger');}
    finally{button.disabled=false;button.textContent=originalText;}
  });
});
