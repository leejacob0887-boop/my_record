const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

/** 허용된 파일 확장자 목록 */
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

/** 허용된 MIME 타입 목록 */
const ALLOWED_MIMETYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

/** uploads 디렉토리 절대 경로 */
const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

// multer 설정: 안전한 파일명 생성 및 확장자 검증
const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  /**
   * 안전한 파일명을 생성한다.
   * 원본 파일명을 사용하지 않고 UUID 기반 파일명을 생성하여 경로 탈출을 방지한다.
   * @param {object} req - Express 요청 객체
   * @param {object} file - multer 파일 객체
   * @param {Function} cb - 콜백 함수
   */
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error('허용되지 않는 파일 확장자입니다.'));
    }
    const safeName = `${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  }
});

/**
 * MIME 타입 화이트리스트 기반 파일 필터
 * SVG 등 위험한 이미지 형식을 차단한다.
 * @param {object} req - Express 요청 객체
 * @param {object} file - multer 파일 객체
 * @param {Function} cb - 콜백 함수
 */
const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIMETYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('허용되지 않는 이미지 형식입니다. (jpg, png, gif, webp만 가능)'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

/**
 * 업로드된 이미지 파일을 안전하게 삭제한다.
 * 경로 탈출(Path Traversal)을 방지하기 위해 최종 경로가 uploads 디렉토리 내부인지 검증한다.
 * @param {string} imagePath - 파일명 (uploads/ 내 상대 경로)
 */
function removeImageFile(imagePath) {
  if (!imagePath) return;
  const fullPath = path.resolve(UPLOADS_DIR, imagePath);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) return;
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

module.exports = { upload, removeImageFile };
