const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Cloudinary is optional: without credentials the app still runs, it just
// cannot store uploaded images. Keeping multer on memory storage means a
// missing-image-upload never turns into a 500 "something went wrong".
const hasCloudinaryConfig = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Storage for blog cover images
const blogStorage = hasCloudinaryConfig
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'blog-covers',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
        transformation: [{ width: 1200, height: 630, crop: 'limit' }],
      },
    })
  : multer.memoryStorage();

// Storage for user avatars
const avatarStorage = hasCloudinaryConfig
  ? new CloudinaryStorage({
      cloudinary: cloudinary,
      params: {
        folder: 'avatars',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
        // Use a face-aware square crop; 'face' gravity requires a crop mode like 'fill'
        transformation: [{ width: 500, height: 500, crop: 'fill', gravity: 'face' }],
      },
    })
  : multer.memoryStorage();

const uploadBlogCover = multer({ storage: blogStorage });
const uploadAvatar = multer({ storage: avatarStorage });

module.exports = {
  cloudinary,
  uploadBlogCover,
  uploadAvatar,
  hasCloudinaryConfig,
};
