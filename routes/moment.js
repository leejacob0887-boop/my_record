const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getDatabase, saveDatabase } = require('../db/database');

const router = express.Router();

// multer 설정: 파일 저장 위치 및 파일명
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

/**
 * 이미지 파일만 허용하는 필터
 */
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('이미지 파일만 업로드 가능합니다.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

/**
 * 업로드된 이미지 파일을 삭제한다.
 * @param {string} imagePath - 파일명 (uploads/ 내 상대 경로)
 */
function removeImageFile(imagePath) {
  if (!imagePath) return;
  const fullPath = path.join(__dirname, '..', 'uploads', imagePath);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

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

// GET /api/moments — 순간 기록 목록 조회
router.get('/', (req, res) => {
  const db = getDatabase();
  const { search } = req.query;

  let sql = 'SELECT * FROM moments';
  const params = [];

  if (search) {
    sql += ' WHERE content LIKE ?';
    const keyword = `%${search}%`;
    params.push(keyword);
  }

  sql += ' ORDER BY created_at DESC';

  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params);
  }

  const moments = [];
  while (stmt.step()) {
    moments.push(stmt.getAsObject());
  }
  stmt.free();

  res.json({ moments });
});

// POST /api/moments — 순간 기록 생성
router.post('/', upload.single('image'), (req, res) => {
  const { content } = req.body;

  if (!content || !content.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '내용은 필수 항목입니다.' });
  }

  const db = getDatabase();
  const imagePath = req.file ? req.file.filename : null;

  db.run(
    'INSERT INTO moments (content, image_path) VALUES (?, ?)',
    [content.trim(), imagePath]
  );

  // saveDatabase() 전에 last_insert_rowid()를 호출해야 함 (export()가 상태를 리셋하므로)
  const insertedId = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  saveDatabase();
  const result = db.exec('SELECT * FROM moments WHERE id = ?', [insertedId]);
  const moment = rowToObject(result[0]);

  res.status(201).json({ moment });
});

// GET /api/moments/:id — 순간 기록 상세 조회
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const result = db.exec('SELECT * FROM moments WHERE id = ?', [req.params.id]);

  if (result.length === 0 || result[0].values.length === 0) {
    return res.status(404).json({ error: '순간 기록을 찾을 수 없습니다.' });
  }

  const moment = rowToObject(result[0]);
  res.json({ moment });
});

// PUT /api/moments/:id — 순간 기록 수정
router.put('/:id', upload.single('image'), (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // 기존 레코드 확인
  const existing = db.exec('SELECT * FROM moments WHERE id = ?', [id]);
  if (existing.length === 0 || existing[0].values.length === 0) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(404).json({ error: '순간 기록을 찾을 수 없습니다.' });
  }

  const oldMoment = rowToObject(existing[0]);
  const { content } = req.body;

  if (!content || !content.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '내용은 필수 항목입니다.' });
  }

  // 이미지 처리: 새 이미지가 있으면 교체, 제거 요청 시 삭제, 없으면 기존 유지
  let imagePath = oldMoment.image_path;
  if (req.file) {
    removeImageFile(oldMoment.image_path);
    imagePath = req.file.filename;
  } else if (req.body.removeImage === 'true') {
    removeImageFile(oldMoment.image_path);
    imagePath = null;
  }

  db.run(
    `UPDATE moments SET content = ?, image_path = ?,
     updated_at = datetime('now', 'localtime') WHERE id = ?`,
    [content.trim(), imagePath, id]
  );
  saveDatabase();

  const result = db.exec('SELECT * FROM moments WHERE id = ?', [id]);
  const moment = rowToObject(result[0]);

  res.json({ moment });
});

// DELETE /api/moments/:id — 순간 기록 삭제
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  const existing = db.exec('SELECT image_path FROM moments WHERE id = ?', [id]);
  if (existing.length === 0 || existing[0].values.length === 0) {
    return res.status(404).json({ error: '순간 기록을 찾을 수 없습니다.' });
  }

  const imagePath = existing[0].values[0][0];
  removeImageFile(imagePath);

  db.run('DELETE FROM moments WHERE id = ?', [id]);
  saveDatabase();

  res.json({ message: '삭제되었습니다.' });
});

module.exports = router;
