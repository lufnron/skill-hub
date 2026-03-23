
const express = require('express');
const multer = require('multer');
const {
  uploadSkill,
  getMySkills,
  updateSkill,
  deleteSkill,
  toggleStar,
  parseSkill
} = require('../controllers/upload');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// 配置 multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const tempPath = process.env.TEMP_PATH || 'D:/skillhub/temp';
    require('fs').mkdirSync(tempPath, { recursive: true });
    cb(null, tempPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = require('path').extname(file.originalname);
    cb(null, 'upload-' + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/zip' && !file.originalname.endsWith('.zip')) {
      return cb(new Error('只允许上传 .zip 压缩包'), false);
    }
    cb(null, true);
  }
});

router.use(authMiddleware);

router.get('/skills/check-name', require('../controllers/upload').checkNameExists);
router.post('/skills/parse', upload.single('file'), parseSkill);
router.post('/skills/upload', upload.single('file'), uploadSkill);
router.get('/my/skills', getMySkills);
router.put('/skills/:id', updateSkill);
router.delete('/skills/:id', deleteSkill);
router.post('/skills/:id/star', toggleStar);

module.exports = router;
