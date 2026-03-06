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

// GET /api/diaries — 일기 목록 조회
router.get('/', (req, res) => {
  const db = getDatabase();
  const { search } = req.query;

  let sql = 'SELECT * FROM diaries';
  const params = [];

  if (search) {
    sql += ' WHERE title LIKE ? OR content LIKE ?';
    const keyword = `%${search}%`;
    params.push(keyword, keyword);
  }

  sql += ' ORDER BY date DESC';

  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params);
  }

  const diaries = [];
  while (stmt.step()) {
    diaries.push(stmt.getAsObject());
  }
  stmt.free();

  res.json({ diaries });
});

// POST /api/diaries — 일기 생성
router.post('/', upload.single('image'), (req, res) => {
  const { title, content, date } = req.body;

  // 유효성 검사
  if (!title || !title.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '제목은 필수 항목입니다.' });
  }
  if (!content || !content.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '내용은 필수 항목입니다.' });
  }
  if (!date) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '날짜는 필수 항목입니다.' });
  }

  const db = getDatabase();

  // 날짜 중복 체크
  const existing = db.exec('SELECT id FROM diaries WHERE date = ?', [date]);
  if (existing.length > 0 && existing[0].values.length > 0) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(409).json({
      error: '이 날짜에 이미 일기가 존재합니다.',
      existingId: existing[0].values[0][0]
    });
  }

  const imagePath = req.file ? req.file.filename : null;

  db.run(
    'INSERT INTO diaries (title, content, image_path, date) VALUES (?, ?, ?, ?)',
    [title.trim(), content.trim(), imagePath, date]
  );

  // saveDatabase() 전에 last_insert_rowid()를 호출해야 함 (export()가 상태를 리셋하므로)
  const insertedId = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
  saveDatabase();
  const result = db.exec('SELECT * FROM diaries WHERE id = ?', [insertedId]);
  const columns = result[0].columns;
  const values = result[0].values[0];
  const diary = {};
  columns.forEach((col, i) => { diary[col] = values[i]; });

  res.status(201).json({ diary });
});

// GET /api/diaries/:id — 일기 상세 조회
router.get('/:id', (req, res) => {
  const db = getDatabase();
  const result = db.exec('SELECT * FROM diaries WHERE id = ?', [req.params.id]);

  if (result.length === 0 || result[0].values.length === 0) {
    return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
  }

  const columns = result[0].columns;
  const values = result[0].values[0];
  const diary = {};
  columns.forEach((col, i) => { diary[col] = values[i]; });

  res.json({ diary });
});

// PUT /api/diaries/:id — 일기 수정
router.put('/:id', upload.single('image'), (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // 기존 레코드 확인
  const existing = db.exec('SELECT * FROM diaries WHERE id = ?', [id]);
  if (existing.length === 0 || existing[0].values.length === 0) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
  }

  const columns = existing[0].columns;
  const oldValues = existing[0].values[0];
  const oldDiary = {};
  columns.forEach((col, i) => { oldDiary[col] = oldValues[i]; });

  const { title, content, date } = req.body;

  // 유효성 검사
  if (!title || !title.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '제목은 필수 항목입니다.' });
  }
  if (!content || !content.trim()) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '내용은 필수 항목입니다.' });
  }
  if (!date) {
    if (req.file) removeImageFile(req.file.filename);
    return res.status(400).json({ error: '날짜는 필수 항목입니다.' });
  }

  // 날짜 변경 시 중복 체크 (자기 자신 제외)
  if (date !== oldDiary.date) {
    const dateCheck = db.exec(
      'SELECT id FROM diaries WHERE date = ? AND id != ?',
      [date, id]
    );
    if (dateCheck.length > 0 && dateCheck[0].values.length > 0) {
      if (req.file) removeImageFile(req.file.filename);
      return res.status(409).json({
        error: '이 날짜에 이미 일기가 존재합니다.',
        existingId: dateCheck[0].values[0][0]
      });
    }
  }

  // 이미지 처리
  let imagePath = oldDiary.image_path;
  if (req.file) {
    // 새 이미지 업로드 → 기존 이미지 삭제
    removeImageFile(oldDiary.image_path);
    imagePath = req.file.filename;
  } else if (req.body.removeImage === 'true') {
    // 이미지 제거 요청
    removeImageFile(oldDiary.image_path);
    imagePath = null;
  }

  db.run(
    `UPDATE diaries SET title = ?, content = ?, image_path = ?, date = ?,
     updated_at = datetime('now', 'localtime') WHERE id = ?`,
    [title.trim(), content.trim(), imagePath, date, id]
  );
  saveDatabase();

  // 수정된 일기 조회
  const result = db.exec('SELECT * FROM diaries WHERE id = ?', [id]);
  const updatedColumns = result[0].columns;
  const updatedValues = result[0].values[0];
  const diary = {};
  updatedColumns.forEach((col, i) => { diary[col] = updatedValues[i]; });

  res.json({ diary });
});

// DELETE /api/diaries/:id — 일기 삭제
router.delete('/:id', (req, res) => {
  const db = getDatabase();
  const { id } = req.params;

  // 기존 레코드 확인 (이미지 파일 삭제용)
  const existing = db.exec('SELECT image_path FROM diaries WHERE id = ?', [id]);
  if (existing.length === 0 || existing[0].values.length === 0) {
    return res.status(404).json({ error: '일기를 찾을 수 없습니다.' });
  }

  const imagePath = existing[0].values[0][0];
  removeImageFile(imagePath);

  db.run('DELETE FROM diaries WHERE id = ?', [id]);
  saveDatabase();

  res.json({ message: '삭제되었습니다.' });
});

module.exports = router;
