import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

const uploadDir = process.env.UPLOAD_DIR || 'uploads';
fs.mkdirSync(uploadDir, { recursive: true });

// MIME-тип і розширення мають збігатися
const allowedTypes = new Map([
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/png', ['.png']],
  ['image/gif', ['.gif']],
  ['application/pdf', ['.pdf']],
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.get(file.mimetype)?.includes(ext)) return cb(null, true);
  const error = new Error('Непідтримуваний тип файлу');
  error.status = 400;
  cb(error);
};

const fileSize = Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;

export const upload = multer({ storage, fileFilter, limits: { fileSize, files: 1 } });
export const uploadMany = multer({ storage, fileFilter, limits: { fileSize, files: 5 } });
