const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtRegex = /^(jpeg|jpg|png|webp|gif|svg|mp3|wav|ogg|m4a|mp4|webm|mov|pdf|doc|docx|txt)$/;
  const allowedMimeRegex = /^(image\/(jpeg|jpg|png|webp|gif|svg\+xml)|audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|m4a|webm)|video\/(mp4|webm|quicktime)|application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|text\/plain)$/;

  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const mime = (file.mimetype || '').toLowerCase();

  if (allowedExtRegex.test(ext) && (allowedMimeRegex.test(mime) || mime === 'application/octet-stream')) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file format (${ext || mime}). Please upload images, audio, video, or documents.`));
  }
};

const maxMb = parseInt(process.env.MAX_UPLOAD_SIZE_MB || '25', 10);

const upload = multer({
  storage,
  limits: { fileSize: maxMb * 1024 * 1024 },
  fileFilter
});

module.exports = upload;
