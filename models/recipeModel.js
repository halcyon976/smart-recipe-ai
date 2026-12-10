// Plain SQL functions for reading and changing recipes.
const db = require('../db/pool');
exports.list = async (filters = {}) => {
  const values = []; const where = [];
  const add = (sql, value) => { values.push(value); where.push(sql.replace('?', `$${values.length}`)); };
  let rank = '0';
  if (filters.search) { const terms=[...new Set(String(filters.search).split(/[\n,]+/).map(x=>x.trim().toLowerCase()).filter(x=>x.length>1))].slice(0,20); values.push(terms); const n=values.length; where.push(`(r.title ILIKE '%' || array_to_string($${n}::text[], ' ') || '%' OR r.ingredients ILIKE '%' || array_to_string($${n}::text[], ' ') || '%' OR EXISTS (SELECT 1 FROM unnest($${n}::text[]) t WHERE r.title ILIKE '%'||t||'%' OR r.ingredients ILIKE '%'||t||'%' OR array_to_string(r.tags, ',') ILIKE '%'||t||'%'))`); rank=`(SELECT count(*) FROM unnest($${n}::text[]) term WHERE r.ingredients ILIKE '%'||term||'%')`; }
  if (filters.cuisine) add('r.cuisine = ?', filters.cuisine);
  let difficultyRank=null;
  if (['Easy','Medium','Hard'].includes(filters.difficulty)) { const levels=['Easy','Medium','Hard'],i=levels.indexOf(filters.difficulty),allowed=levels.filter((_,n)=>Math.abs(n-i)<=1);values.push(allowed);const n=values.length;where.push(`r.difficulty::text=ANY($${n}::text[])`);values.push(filters.difficulty);difficultyRank=`CASE WHEN r.difficulty::text=$${n+1}::text THEN 1 ELSE 0 END`; }
  let timeRank=null;
  const target=Number(filters.maxTime);
  if (Number.isFinite(target)&&target>0) { const tolerance=Math.max(5,Math.ceil(target*.2)); const n=values.length+1;values.push(Math.min(target,1440),tolerance);where.push(`r.cooking_time <= $${n}::integer + $${n+1}::integer`);timeRank=`ABS(r.cooking_time-$${n}::integer)`; }
  if (filters.allergyPatterns?.length) { values.push(filters.allergyPatterns);const n=values.length;where.push(`NOT EXISTS (SELECT 1 FROM unnest($${n}::text[]) allergy_pattern WHERE concat_ws(' ',r.title,r.ingredients) ~* allergy_pattern)`); }
  if (filters.authorId) { values.push(filters.authorId);where.push(`r.user_id=$${values.length}`); }
  values.push(filters.userId||null);const userParam=values.length;
  where.push(filters.publicOnly?`r.visibility='public'`:filters.userId?`(r.visibility='public' OR r.user_id=$${userParam})`:`r.visibility='public'`);
  const ordering=['ingredient_match_count DESC','average_rating DESC'];if(difficultyRank)ordering.push(`(${difficultyRank}) DESC`);if(timeRank)ordering.push(`(${timeRank}) ASC`);ordering.push('r.created_at DESC');
  const limitSql=Number.isInteger(filters.limit)&&filters.limit>0?(values.push(Math.min(filters.limit,100)),` LIMIT $${values.length}::integer`):'';
  const sql = `SELECT r.*, u.name AS author_name, ${rank} AS ingredient_match_count, (SELECT COALESCE(AVG(rr.rating),0) FROM recipe_ratings rr WHERE rr.recipe_id=r.id) AS average_rating, EXISTS (SELECT 1 FROM favorites f WHERE f.user_id=$${userParam} AND f.recipe_id=r.id) AS is_favorite FROM recipes r LEFT JOIN users u ON u.id=r.user_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY ${ordering.join(', ')}${limitSql}`;
  return (await db.query(sql, values)).rows;
};
exports.findById = async (id,allergyPatterns=[],userId=null) => {const values=[id];let filter=userId?(values.push(userId),` AND (r.visibility='public' OR r.user_id=$${values.length})`):` AND r.visibility='public'`;if(allergyPatterns.length){values.push(allergyPatterns);filter+=` AND NOT EXISTS (SELECT 1 FROM unnest($${values.length}::text[]) allergy_pattern WHERE concat_ws(' ',r.title,r.ingredients) ~* allergy_pattern)`;}return (await db.query(`SELECT r.*, u.name AS author_name FROM recipes r LEFT JOIN users u ON u.id=r.user_id WHERE r.id=$1${filter}`,values)).rows[0];};
exports.create = async (r) => (await db.query('INSERT INTO recipes(user_id,title,ingredients,steps,cooking_time,difficulty,cuisine,tags,image_path,image_source_url,image_credit,image_license,image_license_url,visibility,servings,calories_per_serving,video_path) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *', [r.user_id,r.title,r.ingredients,r.steps,r.cooking_time,r.difficulty,r.cuisine,r.tags,r.image_path,r.image_source_url||null,r.image_credit||null,r.image_license||null,r.image_license_url||null,r.visibility||'public',r.servings,r.calories_per_serving,r.video_path||null])).rows[0];
exports.update = async (id, userId, r) => (await db.query('UPDATE recipes SET title=$3, ingredients=$4, steps=$5, cooking_time=$6, difficulty=$7, cuisine=$8, tags=$9, image_path=COALESCE($10,image_path), image_source_url=CASE WHEN $10 IS NOT NULL THEN NULL ELSE image_source_url END, image_credit=CASE WHEN $10 IS NOT NULL THEN NULL ELSE image_credit END, image_license=CASE WHEN $10 IS NOT NULL THEN NULL ELSE image_license END, image_license_url=CASE WHEN $10 IS NOT NULL THEN NULL ELSE image_license_url END, visibility=$11, servings=$12, calories_per_serving=$13, video_path=CASE WHEN $15 THEN NULL ELSE COALESCE($14,video_path) END WHERE id=$1 AND user_id=$2 RETURNING *', [id,userId,r.title,r.ingredients,r.steps,r.cooking_time,r.difficulty,r.cuisine,r.tags,r.image_path || null,r.visibility||'public',r.servings,r.calories_per_serving,r.video_path||null,Boolean(r.remove_video)])).rows[0];
exports.remove = async (id, userId) => (await db.query('DELETE FROM recipes WHERE id=$1 AND user_id=$2 RETURNING id', [id,userId])).rowCount > 0;
exports.reviewSummary = async (recipeId,userId) => (await db.query('SELECT COALESCE(AVG(rating),0)::numeric(3,2) AS average_rating,COUNT(*)::int AS rating_count,MAX(rating) FILTER (WHERE user_id=$2) AS user_rating FROM recipe_ratings WHERE recipe_id=$1',[recipeId,userId||null])).rows[0];
exports.comments = async (recipeId,userId=null) => {
  const roots=(await db.query(`SELECT c.id,c.body,c.created_at,c.pinned_at,u.name AS author_name,
    COUNT(l.user_id)::int AS like_count,COALESCE(BOOL_OR(l.user_id=$2),FALSE) AS liked_by_me
    FROM recipe_comments c JOIN users u ON u.id=c.user_id
    LEFT JOIN recipe_comment_likes l ON l.comment_id=c.id
    WHERE c.recipe_id=$1 AND c.parent_comment_id IS NULL
    GROUP BY c.id,u.name
    ORDER BY (c.pinned_at IS NOT NULL) DESC,c.created_at DESC,c.id DESC LIMIT 50`,[recipeId,userId])).rows;
  if(!roots.length)return roots;
  const rootIds=roots.map(comment=>comment.id);
  const replies=(await db.query(`WITH ranked AS (
      SELECT c.id,c.parent_comment_id,ROW_NUMBER() OVER(PARTITION BY c.parent_comment_id ORDER BY c.created_at,c.id) AS position
      FROM recipe_comments c WHERE c.parent_comment_id=ANY($1::bigint[])
    )
    SELECT c.id,c.parent_comment_id,c.body,c.created_at,c.pinned_at,u.name AS author_name,
      COUNT(l.user_id)::int AS like_count,COALESCE(BOOL_OR(l.user_id=$2),FALSE) AS liked_by_me
    FROM ranked x JOIN recipe_comments c ON c.id=x.id JOIN users u ON u.id=c.user_id
    LEFT JOIN recipe_comment_likes l ON l.comment_id=c.id
    WHERE x.position<=50
    GROUP BY c.id,u.name
    ORDER BY c.parent_comment_id,c.created_at,c.id`,[rootIds,userId])).rows;
  const byId=new Map(roots.map(comment=>[String(comment.id),{...comment,replies:[]}]));
  for(const reply of replies)byId.get(String(reply.parent_comment_id))?.replies.push(reply);
  return roots.map(comment=>byId.get(String(comment.id)));
};
exports.rate = async (recipeId,userId,rating) => db.query('INSERT INTO recipe_ratings(recipe_id,user_id,rating) VALUES($1,$2,$3) ON CONFLICT (user_id,recipe_id) DO UPDATE SET rating=EXCLUDED.rating,updated_at=NOW()',[recipeId,userId,rating]);
exports.comment = async (recipeId,userId,body,parentCommentId=null) => (await db.query('WITH created AS (INSERT INTO recipe_comments(recipe_id,user_id,body,parent_comment_id) VALUES($1,$2,$3,$4) RETURNING id,user_id,body,parent_comment_id,pinned_at,created_at) SELECT c.id,c.body,c.parent_comment_id,c.pinned_at,c.created_at,u.name AS author_name,0::int AS like_count,FALSE AS liked_by_me FROM created c JOIN users u ON u.id=c.user_id',[recipeId,userId,body,parentCommentId])).rows[0];
exports.toggleCommentLike = async (commentId,userId) => {
  const removed=await db.query('DELETE FROM recipe_comment_likes WHERE comment_id=$1 AND user_id=$2 RETURNING comment_id',[commentId,userId]);
  const liked=removed.rowCount===0;
  if(liked)await db.query('INSERT INTO recipe_comment_likes(comment_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[commentId,userId]);
  const likeCount=(await db.query('SELECT COUNT(*)::int AS count FROM recipe_comment_likes WHERE comment_id=$1',[commentId])).rows[0].count;
  return {liked,likeCount};
};
