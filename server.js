const express = require('express');
const path = require('path');
const fs = require('fs');
const { initDatabase } = require('./db/database');

const app = express();
const PORT = 3000;

// uploads 디렉토리 자동 생성
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// 미들웨어 설정
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

// DB 초기화 후 서버 시작
initDatabase().then(() => {
  // 라우터 연결
  const diaryRouter = require('./routes/diary');
  const momentRouter = require('./routes/moment');
  const ideaRouter = require('./routes/idea');

  app.use('/api/diaries', diaryRouter);
  app.use('/api/moments', momentRouter);
  app.use('/api/ideas', ideaRouter);

  // 서버 시작
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`My Record 서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
  });
});
