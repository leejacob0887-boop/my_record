const express = require('express');
const { getDatabase, saveDatabase } = require('../db/database');
const { upload, removeImageFile } = require('../middleware/upload');

const router = express.Router();

/**
 * sql.js 결과를 객체로 변환한다.
 * @param {object} result - db.exec 결과의 첫 번째 요소
 * @returns {object} 컬럼:값 매핑 객체
 */
function rowToObject(result) {
  const { columns, values } = result;
  const obj = {};
  columns.forEach((col, i) => { obj[col] = values[0][i]; });
  return obj;
}

// GET /api/ideas — 아이디어 목록 조회
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase();
    const { search } = req.query;

    let sql = 'SELECT * FROM ideas';
    const params = [];

    if (search) {
      sql += ' WHERE title LIKE ? OR content LIKE ?';
      const keyword = `%${search}%`;
      params.push(keyword, keyword);
    }

    sql += ' ORDER BY created_at DESC';

    const stmt = db.prepare(sql);
    if (params.length > 0) {
      stmt.bind(params);
    }

    const ideas = [];
    while (stmt.step()) {
      ideas.push(stmt.getAsObject());
    }
    stmt.free();

    res.json({ ideas });
  } catch (err) {
    next(err);
  }
});

// POST /api/ideas — 아이디어 생성
router.post('/', upload.single('image'), (req, res, next) => {
  try {
    const { title, content } = req.body;

    if (!title || !title.trim()) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({ error: '제목은 필수 항목입니다.' });
    }
    if (!content || !content.trim()) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({ error: '내용은 필수 항목입니다.' });
    }

    const db = getDatabase();
    const imagePath = req.file ? req.file.filename : null;

    db.run(
      'INSERT INTO ideas (title, content, image_path) VALUES (?, ?, ?)',
      [title.trim(), content.trim(), imagePath]
    );

    // saveDatabase() 전에 last_insert_rowid()를 호출해야 함 (export()가 상태를 리셋하므로)
    const insertedId = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    saveDatabase();
    const result = db.exec('SELECT * FROM ideas WHERE id = ?', [insertedId]);
    const idea = rowToObject(result[0]);

    res.status(201).json({ idea });
  } catch (err) {
    next(err);
  }
});

// GET /api/ideas/:id — 아이디어 상세 조회
router.get('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const result = db.exec('SELECT * FROM ideas WHERE id = ?', [req.params.id]);

    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: '아이디어를 찾을 수 없습니다.' });
    }

    const idea = rowToObject(result[0]);
    res.json({ idea });
  } catch (err) {
    next(err);
  }
});

// PUT /api/ideas/:id — 아이디어 수정
router.put('/:id', upload.single('image'), (req, res, next) => {
  try {
    const db = getDatabase();
    const { id } = req.params;

    const existing = db.exec('SELECT * FROM ideas WHERE id = ?', [id]);
    if (existing.length === 0 || existing[0].values.length === 0) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(404).json({ error: '아이디어를 찾을 수 없습니다.' });
    }

    const oldIdea = rowToObject(existing[0]);
    const { title, content } = req.body;

    if (!title || !title.trim()) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({ error: '제목은 필수 항목입니다.' });
    }
    if (!content || !content.trim()) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(400).json({ error: '내용은 필수 항목입니다.' });
    }

    // 이미지 처리
    let imagePath = oldIdea.image_path;
    if (req.file) {
      removeImageFile(oldIdea.image_path);
      imagePath = req.file.filename;
    } else if (req.body.removeImage === 'true') {
      removeImageFile(oldIdea.image_path);
      imagePath = null;
    }

    db.run(
      `UPDATE ideas SET title = ?, content = ?, image_path = ?,
       updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [title.trim(), content.trim(), imagePath, id]
    );
    saveDatabase();

    const result = db.exec('SELECT * FROM ideas WHERE id = ?', [id]);
    const idea = rowToObject(result[0]);

    res.json({ idea });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/ideas/:id — 아이디어 삭제
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDatabase();
    const { id } = req.params;

    const existing = db.exec('SELECT image_path FROM ideas WHERE id = ?', [id]);
    if (existing.length === 0 || existing[0].values.length === 0) {
      return res.status(404).json({ error: '아이디어를 찾을 수 없습니다.' });
    }

    const imagePath = existing[0].values[0][0];
    removeImageFile(imagePath);

    db.run('DELETE FROM ideas WHERE id = ?', [id]);
    saveDatabase();

    res.json({ message: '삭제되었습니다.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
