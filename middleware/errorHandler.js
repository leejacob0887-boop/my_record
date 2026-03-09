const multer = require('multer');

/**
 * Express 글로벌 에러 핸들러 미들웨어
 * multer 에러와 일반 에러를 분기 처리한다.
 * @param {Error} err - 에러 객체
 * @param {object} req - Express 요청 객체
 * @param {object} res - Express 응답 객체
 * @param {Function} next - Express next 함수
 */
function errorHandler(err, req, res, next) {
  // multer 에러 처리 (파일 크기 초과 등)
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '파일 크기가 제한(10MB)을 초과했습니다.' });
    }
    return res.status(400).json({ error: `파일 업로드 오류: ${err.message}` });
  }

  // 커스텀 에러 (허용되지 않은 파일 형식 등)
  if (err.message && (
    err.message.includes('허용되지 않는 파일 확장자') ||
    err.message.includes('허용되지 않는 이미지 형식')
  )) {
    return res.status(400).json({ error: err.message });
  }

  // 일반 서버 에러
  return res.status(500).json({ error: '서버 내부 오류가 발생했습니다.' });
}

module.exports = errorHandler;
