// All application routes, grouped by feature.
const express = require('express');
const passport = require('passport');
const router = express.Router();
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const security = require('../middleware/security');
const a = require('../controllers/authController');
const r = require('../controllers/recipeController');
const p = require('../controllers/pageController');
const l = require('../controllers/recipeListController');
const moderation = require('../controllers/moderationController');

router.get('/', p.home);
router.get('/signup', a.signup);
router.post('/signup', security.signupLimiter, security.csrfProtection, a.register);
router.get('/login', a.login);
router.post('/login', security.csrfProtection, security.loginLimiter, (req, res, next) =>
  passport.authenticate('local', (error, user, info) => {
    if (error) return next(error);
    if (!user) {
      const message = info?.message || 'Email or password is incorrect.';
      if (security.wantsJson(req)) return res.status(401).json({ error: message });
      req.session.flash = { type: 'danger', message };
      return res.redirect('/login');
    }
    req.logIn(user, error => {
      if (error) return next(error);
      if (security.wantsJson(req)) return res.json({ redirect: '/dashboard' });
      return res.redirect('/dashboard');
    });
  })(req, res, next)
);
router.get('/verify-email/:token', a.verifyEmail);
router.get('/forgot-password', a.forgotPasswordForm);
router.post('/forgot-password', security.passwordResetLimiter, security.csrfProtection, a.requestPasswordReset);
router.get('/reset-password/:token', a.resetPasswordForm);
router.post('/reset-password/:token', security.passwordResetLimiter, security.csrfProtection, a.resetPassword);
router.post('/logout', auth.requireAuth, security.csrfProtection, a.logout);

router.get('/dashboard', auth.requireAuth, p.dashboard);
router.get('/recipes', r.list);
router.get('/recipes/new', auth.requireAuth, r.newForm);
router.post('/api/recipe-video-upload-url', auth.requireAuth, security.uploadLimiter, security.csrfProtection, r.createVideoUploadUrl);
router.post('/recipes', auth.requireAuth, security.uploadLimiter, upload.single, security.csrfProtection, security.validateRecipe, upload.persistValidatedImage, r.create);
router.get('/recipes/:id/edit', auth.requireAuth, r.editForm);
router.post('/recipes/:id/edit', auth.requireAuth, security.uploadLimiter, upload.single, security.csrfProtection, security.validateRecipe, upload.persistValidatedImage, r.update);
router.post('/recipes/:id/delete', auth.requireAuth, security.csrfProtection, r.remove);
router.get('/recipes/:id', r.detail);

router.get('/my-recipes', auth.requireAuth, r.mine);
router.post('/recipes/:id/favorite', auth.requireAuth, security.csrfProtection, r.toggleFavorite);
router.get('/favorites', auth.requireAuth, r.favorites);
router.get('/profile', auth.requireAuth, p.profile);
router.post('/profile', auth.requireAuth, security.csrfProtection, p.updateProfile);
router.post('/profile/password', auth.requireAuth, security.csrfProtection, a.changePassword);
router.get('/ai/generator', auth.requireAuth, p.generator);
router.get('/ai/assistant', auth.requireAuth, p.assistant);
router.post('/ai/save-recipe', auth.requireAuth, security.csrfProtection, security.validateRecipe, r.create);
router.post('/api/ai/generate-recipe', auth.requireAuth, security.aiLimiter, security.csrfProtection, p.generate);
router.post('/api/ai/cooking-assistant', auth.requireAuth, security.aiLimiter, security.csrfProtection, p.chat);

router.get('/privacy', p.privacy);
router.get('/terms', p.terms);
router.get('/contact', p.contact);
router.get('/resend-verification', a.resendVerificationForm);
router.post('/resend-verification', security.verificationLimiter, security.csrfProtection, a.resendVerification);
router.get('/profile/delete-confirmation', auth.requireAuth, a.deleteAccountForm);
router.post('/profile/delete', auth.requireAuth, security.csrfProtection, a.deleteAccount);

router.post('/recipes/:id/rating', auth.requireAuth, security.reviewLimiter, security.csrfProtection, r.rate);
router.post('/recipes/:id/comments', auth.requireAuth, security.reviewLimiter, security.csrfProtection, security.validateComment, r.comment);
router.get('/recipes/:id/comments', security.commentFeedLimiter, r.commentsFeed);
router.post('/recipes/:recipeId/comments/:commentId/like', auth.requireAuth, security.csrfProtection, r.toggleCommentLike);
router.post('/recipes/:recipeId/comments/:commentId/pin', auth.requireAuth, security.csrfProtection, r.toggleCommentPin);
router.get('/cooks/:id/followers', p.followers);
router.get('/cooks/:id/following', p.following);
router.get('/cooks/:id', p.cookProfile);
router.post('/cooks/:id/follow', auth.requireAuth, security.csrfProtection, p.toggleFollow);

router.get('/my-lists', auth.requireAuth, l.mine);
router.post('/my-lists', auth.requireAuth, security.csrfProtection, l.create);
router.get('/lists/:id', l.show);
router.post('/lists/:id', auth.requireAuth, security.csrfProtection, l.update);
router.post('/lists/:id/delete', auth.requireAuth, security.csrfProtection, l.remove);
router.post('/lists/:id/recipes/:recipeId/remove', auth.requireAuth, security.csrfProtection, l.removeRecipe);
router.post('/recipes/:id/add-to-list', auth.requireAuth, security.csrfProtection, l.addRecipe);

router.post('/recipes/:id/report', auth.requireAuth, security.reportLimiter, security.csrfProtection, security.validateReport, moderation.report);
router.get('/admin/reports', auth.requireAuth, auth.requireAdmin, moderation.queue);
router.post('/admin/reports/:id/dismiss', auth.requireAuth, auth.requireAdmin, security.csrfProtection, moderation.dismiss);
router.post('/admin/reports/:id/remove', auth.requireAuth, auth.requireAdmin, security.csrfProtection, moderation.removeRecipe);

router.use(p.notFound);
module.exports = router;
