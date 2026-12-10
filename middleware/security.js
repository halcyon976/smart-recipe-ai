// Security helpers for browser forms, API requests, and request throttling.
const crypto=require('crypto');
const {rateLimit,ipKeyGenerator}=require('express-rate-limit');

exports.addCsrfToken=(req,res,next)=>{
  if(!req.session.csrfToken)req.session.csrfToken=crypto.randomBytes(32).toString('hex');
  res.locals.csrfToken=req.session.csrfToken;
  next();
};

exports.csrfProtection=(req,res,next)=>{
  const submitted=Buffer.from(req.body?._csrf||req.get('x-csrf-token')||'');
  const expected=Buffer.from(req.session?.csrfToken||'');
  const matches=submitted.length===expected.length&&expected.length>0&&crypto.timingSafeEqual(submitted,expected);
  if(matches)return next();
  return res.status(403).render('errors/error',{title:'Please refresh the page',message:'This form expired or could not be verified. Go back, refresh, and try again.'});
};
exports.wantsJson=req=>(req.get('accept')||'').split(',').some(type=>type.split(';')[0].trim().toLowerCase()==='application/json');

exports.loginLimiter=rateLimit({windowMs:15*60*1000,limit:10,keyGenerator:req=>`${ipKeyGenerator(req.ip)}:${String(req.body?.email||'').trim().toLowerCase()||'no-email'}`,standardHeaders:true,legacyHeaders:false,message:'Too many login attempts for this email from this network. Wait 15 minutes and try again.'});
exports.signupLimiter=rateLimit({windowMs:60*60*1000,limit:10,standardHeaders:true,legacyHeaders:false,message:'Too many signup attempts. Try again later.'});
exports.passwordResetLimiter=rateLimit({windowMs:60*60*1000,limit:5,standardHeaders:true,legacyHeaders:false,message:'Too many reset requests. Try again later.'});
exports.verificationLimiter=rateLimit({windowMs:60*60*1000,limit:3,standardHeaders:true,legacyHeaders:false,message:'Too many verification email requests. Try again later.'});
exports.aiLimiter=rateLimit({windowMs:60*60*1000,limit:30,standardHeaders:true,legacyHeaders:false,message:'You have reached the hourly AI limit. Try again later.'});
exports.uploadLimiter=rateLimit({windowMs:60*60*1000,limit:20,standardHeaders:true,legacyHeaders:false,message:'You have reached the hourly recipe media upload limit. Try again later.'});
exports.reviewLimiter=rateLimit({windowMs:60*60*1000,limit:10,standardHeaders:true,legacyHeaders:false,message:'You have reached the hourly review limit. Try again later.'});
exports.commentFeedLimiter=rateLimit({windowMs:15*60*1000,limit:900,standardHeaders:true,legacyHeaders:false,message:'Comment updates are being requested too often. Wait a little and try again.'});
exports.reportLimiter=rateLimit({windowMs:60*60*1000,limit:5,standardHeaders:true,legacyHeaders:false,message:'You have reached the hourly report limit. Try again later.'});
const profanityWords=new Set(['ass','asses','asshole','assholes','bastard','bastards','bitch','bitches','bitching','bullshit','crap','damn','damned','dick','dicks','fucker','fuckers','fucking','fucked','fuck','motherfucker','piss','pissed','prick','pricks','shit','shits','shitty','shitting','slut','sluts','whore','whores',
  'chut','choot','chutiya','chutia','chootiya','chootia','chutiye','chutiyapa','chutiyapan','chod','chodu','chodna','chodam','bhenchod','behenchod','madarchod','gaand','gand','gandu','gaandu','bhosdi','bhosdike','bhosda','bhosadi','bhosadike','loda','lauda','lavda','lavde','lund','randi','harami',
  'चूत','चूतिया','चूतिये','चूतियापा','चूतियापन','चोद','चोडू','चोदना','बहनचोद','बहनचोदा','भोसड़ी','भोसड़ीके','भोसडी','भोसडीके','भोसड़ा','गांड','गाण्ड','गांडू','गांडु','लंड','लौड़ा','लौड़े','लवड़ा','रंडी','हरामी'].map(normalizeProfanityText));
exports.validateRecipe=(req,res,next)=>{
  const title=String(req.body.title||'').trim();const ingredients=String(req.body.ingredients||'').trim();const steps=String(req.body.steps||'').trim();const cookingTime=Number(req.body.cooking_time);const difficulty=String(req.body.difficulty||'Easy');const cuisine=String(req.body.cuisine||'Other').trim();const servingsRaw=String(req.body.servings??'').trim();const caloriesRaw=String(req.body.calories_per_serving??'').trim();const servings=servingsRaw?Number(servingsRaw):null;const calories=caloriesRaw?Number(caloriesRaw):null;
  if(!title||title.length>180||!ingredients||ingredients.length>8000||!steps||steps.length>12000||!Number.isInteger(cookingTime)||cookingTime<1||cookingTime>1440||!['Easy','Medium','Hard'].includes(difficulty)||!cuisine||cuisine.length>80)return recipeValidationError(req,res,'Check the recipe details','Add a title, ingredients, and steps; use a cooking time from 1 to 1440 minutes, and keep each field within its limit.');
  if((servings!==null&&(!Number.isInteger(servings)||servings<1||servings>100))||(calories!==null&&(!Number.isInteger(calories)||calories<0||calories>5000)))return recipeValidationError(req,res,'Check servings and calories','Servings must be 1–100 and calories per serving must be 0–5000. Leave either field blank if unknown.');
  if(containsProfanity([title,ingredients,steps,cuisine,req.body.tags]))return recipeValidationError(req,res,'Please keep recipes respectful','Remove profanity from the recipe title, ingredients, instructions, cuisine, or tags before sharing.');
  const ingredientLines=ingredients.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
  if(!looksLikeText(title,1,1,3)||ingredientLines.length<2||!looksLikeText(ingredients,3,2,8)||!looksLikeText(steps,6,4,18))return recipeValidationError(req,res,'Please add a real recipe','Use a readable recipe title, at least two ingredient entries, and clear cooking instructions. Repeated or random text cannot be shared.');
  req.body={...req.body,title,ingredients,steps,cooking_time:cookingTime,difficulty,cuisine,servings,calories_per_serving:calories,tags:String(req.body.tags||'').split(',').map(tag=>tag.trim().slice(0,30)).filter(Boolean).slice(0,12)};next();
};
function recipeValidationError(req,res,title,message){if(exports.wantsJson(req))return res.status(400).json({error:message});return res.status(400).render('errors/error',{title,message});}
function looksLikeText(value,minWords,minUnique,minLetters){const words=(String(value).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]);const letters=(String(value).match(/\p{L}/gu)||[]);if(words.length<minWords||new Set(words).size<minUnique||letters.length<minLetters||/(.)\1{4,}/iu.test(value))return false;const latin=String(value).match(/[a-z]/gi)||[];if(latin.length>=8){const vowels=String(value).match(/[aeiou]/gi)||[];if(vowels.length/latin.length<.18)return false;}return true;}
function normalizeProfanityText(value){return String(value).normalize('NFC').toLowerCase();}
function containsProfanity(values){const words=values.filter(value=>value!==undefined&&value!==null).flatMap(value=>normalizeProfanityText(value).match(/[\p{L}\p{M}\p{N}]+/gu)||[]);return words.some(word=>{const normalized=normalizeProfanityText(word);if(profanityWords.has(normalized))return true;if(!/[a-z]/i.test(normalized))return false;const disguised=normalized.replace(/[013457@$!]/g,char=>({'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i'}[char]));return profanityWords.has(disguised);});}
exports.validateComment=(req,res,next)=>{const body=String(req.body.body||'').trim();if(!body||body.length>1000){const message='Write a comment between 1 and 1,000 characters.';if(exports.wantsJson(req))return res.status(400).json({error:message});return res.status(400).render('errors/error',{title:'Check your comment',message});}if(containsProfanity([body])){const message='Please remove profanity before posting your comment.';if(exports.wantsJson(req))return res.status(400).json({error:message});return res.status(400).render('errors/error',{title:'Keep comments respectful',message});}req.body.body=body;next();};
exports.validateReport=(req,res,next)=>{const reason=String(req.body.reason||''),details=String(req.body.details||'').trim();if(!['spam','abuse','unsafe','copyright','other'].includes(reason)||details.length>500)return res.status(400).render('errors/error',{title:'Check your report',message:'Choose a report reason and keep optional details under 500 characters.'});req.body.reason=reason;req.body.details=details;next();};
