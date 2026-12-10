// Route guards keep private pages and account actions behind login.
exports.requireAuth = (req,res,next) => req.isAuthenticated() ? next() : res.redirect('/login');
exports.isAdminEmail=email=>String(process.env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).includes(String(email||'').toLowerCase());
exports.requireAdmin=(req,res,next)=>exports.isAdminEmail(req.user?.email)?next():res.status(404).render('errors/404',{title:'Page not found'});
exports.attachUser = (req,res,next) => { res.locals.currentUser = req.user || null;res.locals.isAdmin=exports.isAdminEmail(req.user?.email); res.locals.currentPath=req.path; res.locals.flash = req.session.flash || null; delete req.session.flash; next(); };
