// Signup, login, and logout handlers.
const bcrypt = require('bcryptjs'); const users = require('../models/userModel'); const crypto=require('crypto'); const db=require('../db/pool'); const nodemailer=require('nodemailer'); const security=require('../middleware/security');
exports.signup = (req,res) => res.render('auth/signup',{title:'Create account'});
exports.register = async (req,res,next) => {
  const wantsJson=security.wantsJson(req);
  try {
    const name=req.body.name?.trim(),email=req.body.email?.trim().toLowerCase(),password=req.body.password||'';
    if(!name||name.length>100||!email||!/^\S+@\S+\.\S+$/.test(email)||password.length<8||password.length>128){
      const message='Enter your name, a valid email, and a password with 8–128 characters.';
      if(wantsJson)return res.status(400).json({error:message});
      req.session.flash={type:'danger',message};return res.redirect('/signup');
    }
    const user=await users.create(name,email,await bcrypt.hash(password,12));
    const token=crypto.randomBytes(32).toString('hex'),hash=crypto.createHash('sha256').update(token).digest('hex');
    await db.query('INSERT INTO email_verification_tokens(user_id,token_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL \'24 hours\')',[user.id,hash]);
    const mail=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT)||587,secure:process.env.SMTP_SECURE==='true',auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined});
    const base=(process.env.APP_BASE_URL||'http://localhost:3000').replace(/\/$/,'');
    await mail.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to:email,subject:'Verify your Smart Recipe AI account',text:`Confirm your email address within 24 hours: ${base}/verify-email/${token}`});
    req.session.flash={type:'info',message:'Check your email for a verification link before logging in.'};
    if(wantsJson)return res.json({redirect:'/login'});
    res.redirect('/login');
  } catch(e) {
    if(e.code==='23505'){
      const message='An account with that email already exists.';
      if(wantsJson)return res.status(409).json({error:message});
      req.session.flash={type:'danger',message};return res.redirect('/signup');
    }
    console.error('Signup verification email error:',e.message);
    const message='We could not send the verification email. Please check the email service settings or try again later.';
    if(wantsJson)return res.status(503).json({error:message});
    req.session.flash={type:'danger',message};res.redirect('/signup');
  }
};
exports.login = (req,res) => res.render('auth/login',{title:'Log in'});
exports.verifyEmail=async(req,res)=>{try{const hash=crypto.createHash('sha256').update(String(req.params.token)).digest('hex');const row=(await db.query('DELETE FROM email_verification_tokens WHERE token_hash=$1 AND expires_at>NOW() RETURNING user_id',[hash])).rows[0];if(!row){req.session.flash={type:'danger',message:'That verification link is invalid or expired. Please sign up again or contact support.'};return res.redirect('/signup');}await db.query('UPDATE users SET email_verified=TRUE WHERE id=$1',[row.user_id]);req.session.flash={type:'success',message:'Email verified! You can now log in.'};res.redirect('/login');}catch(e){console.error(e.message);res.redirect('/signup');}};
exports.logout = (req,res,next) => req.logout(err=>{ if(err)return next(err); req.session.destroy(()=>res.redirect('/')); });
exports.forgotPasswordForm=(req,res)=>res.render('auth/forgot-password',{title:'Forgot password'});
exports.requestPasswordReset=async(req,res)=>{try{const email=String(req.body.email||'').trim().toLowerCase();const user=(await db.query('SELECT id,email FROM users WHERE email=$1',[email])).rows[0];if(user){const token=crypto.randomBytes(32).toString('hex'),tokenHash=crypto.createHash('sha256').update(token).digest('hex');await db.query('DELETE FROM password_reset_tokens WHERE user_id=$1',[user.id]);await db.query("INSERT INTO password_reset_tokens(user_id,token_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL '30 minutes')",[user.id,tokenHash]);const mail=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT)||587,secure:process.env.SMTP_SECURE==='true',auth:process.env.SMTP_USER?{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD}:undefined});const url=(process.env.APP_BASE_URL||'http://localhost:3000').replace(/\/$/,'');await mail.sendMail({from:process.env.SMTP_FROM||process.env.SMTP_USER,to:user.email,subject:'Reset your Smart Recipe AI password',text:`Reset your password within 30 minutes: ${url}/reset-password/${token}`});}req.session.flash={type:'info',message:'If an account uses that email, we’ll send a reset link shortly.'};res.redirect('/login');}catch(e){console.error('Password reset mail error:',e.message);req.session.flash={type:'danger',message:'Password reset email is unavailable. Please try again later.'};res.redirect('/forgot-password');}};
exports.resetPasswordForm=async(req,res)=>{const hash=crypto.createHash('sha256').update(String(req.params.token)).digest('hex');const found=(await db.query('SELECT 1 FROM password_reset_tokens WHERE token_hash=$1 AND expires_at>NOW()',[hash])).rowCount;if(!found)return res.status(400).render('errors/error',{title:'Reset link expired',message:'Request a new reset link.'});res.render('auth/reset-password',{title:'Choose a new password',token:req.params.token});};
exports.resetPassword=async(req,res,next)=>{try{const password=String(req.body.password||''),confirm=String(req.body.confirm_password||''),token=String(req.params.token),tokenHash=crypto.createHash('sha256').update(token).digest('hex');if(password.length<8||password.length>128||password!==confirm){req.session.flash={type:'danger',message:'Passwords must match and be 8–128 characters.'};return res.redirect(`/reset-password/${encodeURIComponent(token)}`);}const result=await db.query('DELETE FROM password_reset_tokens WHERE token_hash=$1 AND expires_at>NOW() RETURNING user_id',[tokenHash]);if(!result.rowCount)return res.status(400).render('errors/error',{title:'Reset link expired',message:'Request a new reset link.'});await db.query('UPDATE users SET password_hash=$2 WHERE id=$1',[result.rows[0].user_id,await bcrypt.hash(password,12)]);await db.query('DELETE FROM password_reset_tokens WHERE user_id=$1',[result.rows[0].user_id]);req.session.flash={type:'success',message:'Password reset. You can now log in.'};res.redirect('/login');}catch(e){next(e);}};
exports.changePassword=async(req,res,next)=>{try{const current=String(req.body.current_password||''),password=String(req.body.new_password||''),confirm=String(req.body.confirm_password||'');if(password.length<8||password.length>128||password!==confirm){req.session.flash={type:'danger',message:'New passwords must match and be 8–128 characters.'};return res.redirect('/profile');}const passwordHash=await users.findPasswordHashById(req.user.id);if(!passwordHash||!await bcrypt.compare(current,passwordHash)){req.session.flash={type:'danger',message:'Current password is incorrect.'};return res.redirect('/profile');}await require('../db/pool').query('UPDATE users SET password_hash=$2 WHERE id=$1',[req.user.id,await bcrypt.hash(password,12)]);req.session.flash={type:'success',message:'Password changed successfully.'};res.redirect('/profile');}catch(e){next(e);}};

