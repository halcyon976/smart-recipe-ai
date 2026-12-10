const db = require('../db/pool');
const recipes = require('../models/recipeModel');
const upload = require('../middleware/upload');

const REPORT_STATUSES = ['pending', 'dismissed', 'removed'];
const PAGE_SIZE = 50;

exports.report = async (req, res, next) => {
  try {
    const recipe = await recipes.findById(req.params.id, [], req.user.id);
    if (!recipe) return res.status(404).render('errors/404', { title: 'Recipe not found' });
    if (Number(recipe.user_id) === Number(req.user.id)) {
      req.session.flash = { type: 'danger', message: 'You cannot report your own recipe.' };
      return res.redirect(`/recipes/${recipe.id}`);
    }

    await db.query(
      'INSERT INTO recipe_reports(recipe_id,recipe_title,reporter_id,reason,details) VALUES($1,$2,$3,$4,$5)',
      [recipe.id, recipe.title, req.user.id, req.body.reason, req.body.details]
    );
    req.session.flash = { type: 'success', message: 'Thanks. Your report was sent to the moderators.' };
    res.redirect(`/recipes/${recipe.id}`);
  } catch (error) {
    next(error);
  }
};

exports.queue = async (req, res, next) => {
  try {
    const status = REPORT_STATUSES.includes(req.query.status) ? req.query.status : 'pending';
    const requestedPage = Number.parseInt(req.query.page, 10);
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const counts = { pending: 0, dismissed: 0, removed: 0 };
    const countRows = (await db.query(
      'SELECT status, COUNT(*)::int AS count FROM recipe_reports GROUP BY status'
    )).rows;
    for (const row of countRows) counts[row.status] = row.count;

    const total = counts[status];
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const offset = (currentPage - 1) * PAGE_SIZE;
    const reports = (await db.query(
      `SELECT rr.*, reporter.name AS reporter_name, reviewer.name AS reviewer_name
       FROM recipe_reports rr
       LEFT JOIN users reporter ON reporter.id = rr.reporter_id
       LEFT JOIN users reviewer ON reviewer.id = rr.reviewed_by
       WHERE rr.status = $1
       ORDER BY rr.created_at DESC, rr.id DESC
       LIMIT $2 OFFSET $3`,
      [status, PAGE_SIZE, offset]
    )).rows;

    res.render('admin/reports', {
      title: 'Recipe reports', reports, status, counts, currentPage, pageCount, total, pageSize: PAGE_SIZE
    });
  } catch (error) {
    next(error);
  }
};

exports.dismiss = async (req, res, next) => {
  try {
    const result = await db.query(
      "UPDATE recipe_reports SET status='dismissed', reviewed_at=NOW(), reviewed_by=$2 WHERE id=$1 AND status='pending'",
      [req.params.id, req.user.id]
    );
    req.session.flash = result.rowCount
      ? { type: 'success', message: 'Report dismissed.' }
      : { type: 'info', message: 'That report was already reviewed or could not be found.' };
    res.redirect(result.rowCount ? '/admin/reports?status=dismissed' : '/admin/reports');
  } catch (error) {
    next(error);
  }
};

exports.removeRecipe = async (req, res, next) => {
  let client;
  let released = false;
  let assets = {};
  try {
    client = await db.connect();
    await client.query('BEGIN');
    const report = (await client.query(
      "SELECT rr.id, rr.recipe_id, r.image_path, r.video_path FROM recipe_reports rr LEFT JOIN recipes r ON r.id=rr.recipe_id WHERE rr.id=$1 AND rr.status='pending' FOR UPDATE OF rr",
      [req.params.id]
    )).rows[0];

    if (!report) {
      await client.query('ROLLBACK');
      client.release();
      released = true;
      req.session.flash = { type: 'info', message: 'That report was already reviewed.' };
      return res.redirect('/admin/reports');
    }

    assets = { image: report.image_path, video: report.video_path };
    if (report.recipe_id) await client.query('DELETE FROM recipes WHERE id=$1', [report.recipe_id]);
    await client.query(
      "UPDATE recipe_reports SET status='removed', reviewed_at=NOW(), reviewed_by=$2 WHERE id=$1",
      [report.id, req.user.id]
    );
    await client.query('COMMIT');
    client.release();
    released = true;

    await Promise.all([
      upload.removeImage(assets.image),
      upload.removeVideo(assets.video)
    ].map(remove => remove.catch(error => console.error('Moderation media cleanup failed:', error.message))));

    req.session.flash = { type: 'success', message: 'The recipe was removed and the report was marked reviewed.' };
    res.redirect('/admin/reports?status=removed');
  } catch (error) {
    if (client && !released) {
      await client.query('ROLLBACK').catch(() => {});
      client.release();
    }
    next(error);
  }
};
