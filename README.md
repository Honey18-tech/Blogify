# BlogApp

A full-stack server-side rendered blogging platform built with Node.js, Express, EJS, and MongoDB. Users can register, manage profiles, create, edit, and delete rich-text blog posts, comment on articles, and upload cover images and avatars stored in Cloudinary.

## 🛠️ Tech Stack

### Backend

- **Node.js** - JavaScript runtime
- **Express.js** (`^5.2.1`) - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** (`^9.0.1`) - MongoDB object modeling (ODM)
- **EJS** (`^3.1.10`) - Template engine for server-side rendering

### Frontend

- **EJS Templates** - Server-side rendered views and reusable partials
- **Bootstrap 5 & Bootstrap Icons** - Responsive layout and UI components
- **Quill** (`2.0.0`) - Rich text editor for creating and editing blog content
- **Custom CSS** - Application styling in `public/css/styles.css`

### Authentication & Security

- **JWT (JSON Web Tokens)** (`^9.0.3`) - Token-based authentication stored in cookies
- **Cookie Parser** (`^1.4.7`) - Parse HTTP request cookies
- **Crypto** - Built-in Node.js module for salted HMAC-SHA256 password hashing

### File & Image Management

- **Multer** (`^2.0.2`) - Multipart form-data middleware for file uploads
- **Multer Storage Cloudinary** (`^4.0.0`) - Direct streaming storage engine for Cloudinary
- **Cloudinary** (`^1.41.3`) - Cloud image storage and on-upload transformations

### Development

- **dotenv** (`^17.2.3`) - Environment variable management
- **Nodemon** (`^3.1.11`) - Auto-restart server during development

## 🏗️ System Architecture

BlogApp follows a **monolithic MVC-style Server-Side Rendered (SSR)** architecture powered by Express.js and EJS, backed by MongoDB for persistence and Cloudinary for media storage.

```mermaid
flowchart TB
  subgraph Client["Client Layer (Browser)"]
    UI["Browser UI\nBootstrap 5 + Quill v2 Rich Text Editor"]
  end

  subgraph App["Application Layer — app.js (Express 5)"]
    MW["Global Middleware Pipeline\njson / urlencoded / cookieParser\ncheckForAuthenticationCookie / static(public)"]
    HOME["Home Handler\nGET /"]
    USER_R["User Router (/user)\nsignup, signin, logout, profile"]
    BLOG_R["Blog Router (/blog)\nadd-new, CRUD, comments"]
    GUARD["Route Guards\nrequireAuth & createdBy ownership check"]
    ERR["Central Error Handler\n500 status / profile error render"]
  end

  subgraph Views["Presentation Layer (SSR)"]
    EJS["EJS Templates (views/*.ejs)\nhome, blog, addBlog, editBlog, profile, signin, signup"]
    PARTIALS["Partials (views/partials/*)\nhead, nav, footer, scripts"]
  end

  subgraph Media["Media Upload Layer (config/cloudinary.js)"]
    MULTER["Multer + CloudinaryStorage\nuploadAvatar / uploadBlogCover"]
  end

  subgraph Data["Data & External Services"]
    DB[("MongoDB via Mongoose\nUser | Blog | Comment")]
    CLD["Cloudinary\navatars/ (500x500 face fill)\nblog-covers/ (1200x630 limit)"]
  end

  UI <-->|"HTTP Requests / Cookies / HTML"| MW
  MW --> HOME
  MW --> USER_R
  MW --> BLOG_R

  HOME -->|"Blog.find().sort()"| DB
  USER_R --> GUARD
  BLOG_R --> GUARD

  USER_R -->|"Avatar upload"| MULTER
  BLOG_R -->|"Cover image upload"| MULTER
  MULTER <-->|"Stream image / return URL"| CLD

  USER_R <-->|"HMAC-SHA256 + JWT / Profile CRUD"| DB
  BLOG_R <-->|"Blog & Comment CRUD + populate()"| DB

  HOME --> EJS
  USER_R --> EJS
  BLOG_R --> EJS
  EJS --- PARTIALS
  EJS -.->|"Server-Rendered HTML"| UI

  USER_R -.->|"next(err)"| ERR
  BLOG_R -.->|"next(err)"| ERR
```

### Architectural Layers

1. **Client Layer (`views/`, `public/`)**:
   - Server-rendered EJS templates (`home.ejs`, `blog.ejs`, `addBlog.ejs`, `editBlog.ejs`, `profile.ejs`, `signin.ejs`, `signup.ejs`) composed with shared partials (`head.ejs`, `nav.ejs`, `footer.ejs`, `scripts.ejs`).
   - Uses Bootstrap 5, Bootstrap Icons, custom styles (`public/css/styles.css`), and Quill v2 for rich-text blog authoring.

2. **Application & Routing Layer (`app.js`, `routes/`)**:
   - `app.js` initializes the MongoDB connection, configures EJS, registers body parsers, `cookie-parser`, static asset serving (`public/`), and runs `checkForAuthenticationCookie("token")` on every incoming request.
   - Routes are split by domain into `routes/user.js` (`/user`) and `routes/blog.js` (`/blog`), with `GET /` rendering the home feed sorted newest-first.
   - A centralized Express error handler (`app.js`) logs errors and renders user-friendly fallbacks (such as re-rendering `profile` on avatar/profile upload errors).

3. **Authentication & Authorization (`middlewares/authentication.js`, `models/user.js`)**:
   - **Registration & Hashing**: A Mongoose `pre("save")` hook on `User` generates a random 16-byte hex salt and hashes passwords using `crypto.createHmac("sha256", salt)`.
   - **Session Cookie**: `User.matchPasswordAndGenerateToken` verifies the password hash and signs a JWT containing `_id`, `email`, `fullName`, `profileImageURL`, `bio`, and `role`, stored in the `token` cookie.
   - **Request Verification & Guards**: `checkForAuthenticationCookie("token")` populates `req.user` when a valid token cookie is present. Protected routes apply `requireAuth` (redirecting unauthenticated users to `/user/signin`), and blog edit/delete handlers verify `String(blog.createdBy) === String(req.user._id)`.

4. **Media Upload Pipeline (`config/cloudinary.js`)**:
   - `multer` paired with `multer-storage-cloudinary` streams uploaded image files directly to Cloudinary without writing temporary files to disk:
     - `uploadBlogCover`: stores images in `blog-covers` (`jpg`, `jpeg`, `png`, `gif`, `webp`, capped at `1200x630` with `crop: "limit"`).
     - `uploadAvatar`: stores images in `avatars` (`500x500` with `crop: "fill"` and `gravity: "face"`).
   - Cloudinary returns the hosted image URL (`req.file.path`), which is saved on the `Blog` (`coverImageURL`) or `User` (`profileImageURL`) document in MongoDB.

5. **Data Layer (`models/`)**:
   - Mongoose schemas (`User`, `Blog`, `Comment`) model users, blog posts, and comments with `ObjectId` references (`Blog.createdBy -> user`, `Comment.blogId -> blog`, `Comment.createdBy -> user`).

## ✨ Features

### User Management

- **User Registration** - Sign up with full name, email, and password
- **User Authentication** - Login and logout with JWT cookies
- **User Profiles** - View profile details including bio and avatar
- **Profile Management** - Update bio and upload a custom profile picture
- **Role Support** - User schema supports `USER` (default) and `ADMIN` roles

### Blog Management

- **Create Blogs** - Authenticated users can create blog posts with a Quill rich-text editor
- **Edit Blogs** - Authors can edit their own blog posts and optionally replace the cover image
- **Delete Blogs** - Authors can delete their own blog posts (automatically cleaning up associated comments)
- **View Blogs** - Public blog feed on the homepage and individual blog pages with reading-time estimates and author info
- **Blog Cover Images** - Upload cover images stored on Cloudinary
- **Timestamped Posts** - Automatic `createdAt` and `updatedAt` timestamps

### Comments & Engagement

- **Add Comments** - Authenticated users can post comments on any blog
- **View Comments** - Displays comments with each commenter's name and avatar

### Image Management

- **Profile Pictures** - Upload and face-crop user avatars via Cloudinary (with `/default.jpg` fallback)
- **Blog Cover Images** - Upload and resize blog cover images via Cloudinary
- **Cloud Storage** - Uploaded images are hosted and served via Cloudinary

## 📁 Project Structure

```text
BlogApp/
├── app.js                          # Main Express application entry point & middleware setup
├── package.json                    # Project dependencies and scripts
├── package-lock.json               # Locked dependency versions
├── .env                            # Environment variables (not in repo)
├── .gitignore                      # Git ignore rules
│
├── config/
│   └── cloudinary.js               # Cloudinary configuration and Multer storage handlers
│
├── models/
│   ├── user.js                     # User schema, password hashing, and token generation
│   ├── blog.js                     # Blog post schema
│   └── comment.js                  # Comment schema
│
├── middlewares/
│   └── authentication.js           # Cookie-based JWT verification middleware
│
├── routes/
│   ├── user.js                     # User authentication and profile routes (/user)
│   └── blog.js                     # Blog CRUD and comment routes (/blog)
│
├── services/
│   └── authentication.js           # Standalone JWT token helper utilities
│
├── views/                          # EJS template files
│   ├── home.ejs                    # Homepage - list all blogs
│   ├── blog.ejs                    # Individual blog view with comments
│   ├── addBlog.ejs                 # Create new blog form (Quill editor)
│   ├── editBlog.ejs                # Edit blog form (owner only)
│   ├── profile.ejs                 # User profile page
│   ├── signin.ejs                  # Login page
│   ├── signup.ejs                  # Registration page
│   └── partials/
│       ├── head.ejs                # HTML head, Bootstrap CSS, and styles
│       ├── nav.ejs                 # Navigation bar component
│       ├── footer.ejs              # Footer component
│       └── scripts.ejs             # Bootstrap JS bundle
│
├── public/                         # Static files served at root /
│   ├── default.jpg                 # Default user avatar image
│   ├── css/
│   │   └── styles.css              # Application styles
│   └── uploads/                    # Legacy local uploads directory
│
└── node_modules/                   # Project dependencies (not in repo)
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- MongoDB (local instance or MongoDB Atlas)
- Cloudinary account for image storage

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd BlogApp
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Create a `.env` file** in the root directory with the following variables:

   ```env
   PORT=8000
   MONGO_URL=mongodb://localhost:27017/blogapp
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   ```

4. **Start the server**
   ```bash
   npm start
   ```
   The application will run on `http://localhost:8000`

### Development Mode

For development with auto-restart:

```bash
npm run dev
```

## 📖 Usage

### User Registration & Authentication

1. Navigate to `/user/signup`
2. Enter your full name, email, and password to create an account
3. Log in with your credentials at `/user/signin`

### Creating a Blog

1. Click **Add Blog** (requires authentication)
2. Enter a blog title and rich-text content
3. Upload a cover image (optional)
4. Submit to publish and view the post

### Managing Your Blog

- **Edit**: Click **Edit** on your own blog post to update title, content, or cover image
- **Delete**: Click **Delete** on your own blog post to remove the post and its comments
- **Comment**: Signed-in users can add comments on any blog post
- **Profile**: Visit `/user/profile` to update your bio and upload a profile picture

## 🔐 Environment Configuration

### Environment Variables

| Variable                | Required | Description                  | Example                                               |
| ----------------------- | -------- | ---------------------------- | ----------------------------------------------------- |
| `PORT`                  | No       | Server port (defaults to `8000`) | `8000`                                            |
| `MONGO_URL`             | Yes      | MongoDB connection string    | `mongodb+srv://user:pass@cluster.mongodb.net/blogapp` |
| `CLOUDINARY_CLOUD_NAME` | Yes      | Your Cloudinary cloud name   | `your_cloud_name`                                     |
| `CLOUDINARY_API_KEY`    | Yes      | Cloudinary API key           | `123456789`                                           |
| `CLOUDINARY_API_SECRET` | Yes      | Cloudinary API secret        | `your_secret_key`                                     |

## 📊 Database Schema

### User Model (`models/user.js`)

```javascript
{
  fullName: String (required),
  email: String (unique, required),
  salt: String,
  password: String (hashed with HMAC-SHA256, required),
  profileImageURL: String (default: "/default.jpg"),
  bio: String (default: "", trimmed),
  role: String (enum: ["USER", "ADMIN"], default: "USER"),
  timestamps: true
}
```

### Blog Model (`models/blog.js`)

```javascript
{
  title: String (required),
  body: String (required),
  coverImageURL: String (optional),
  createdBy: ObjectId (ref: "user"),
  timestamps: true
}
```

### Comment Model (`models/comment.js`)

```javascript
{
  content: String (required),
  blogId: ObjectId (ref: "blog"),
  createdBy: ObjectId (ref: "user"),
  timestamps: true
}
```

## 🔑 Key Features Details

### Authentication Flow

1. User registers via `POST /user/signup`; `User` pre-save hook salts and hashes the password with HMAC-SHA256
2. On `POST /user/signin`, credentials are verified and a JWT token is signed and set in the `token` cookie
3. `checkForAuthenticationCookie("token")` verifies the cookie on each request and sets `req.user`
4. Protected routes enforce `requireAuth` and redirect unauthenticated requests to `/user/signin`

### Image Upload Process

1. Image file is submitted via `multipart/form-data`
2. Multer intercepts the file and streams it via `multer-storage-cloudinary` to Cloudinary (`avatars` or `blog-covers`)
3. Cloudinary applies configured transformations and returns the secure URL in `req.file.path`
4. The URL is saved to MongoDB on the corresponding `User` or `Blog` document

### Authorization

- **Owner-only actions**: Only the blog author (`blog.createdBy === req.user._id`) can edit or delete their blog posts
- **Authentication-required**: Creating blogs, posting comments, and managing a profile require login
- **Public access**: Anyone can browse the homepage and read published blog posts and comments

## 📝 Application Routes

### Home Route (`/`)

- `GET /` - Render homepage with all blogs sorted by newest first

### User Routes (`/user`)

- `GET /user/signin` - Show login form
- `POST /user/signin` - Authenticate user and set `token` cookie
- `GET /user/signup` - Show registration form
- `POST /user/signup` - Create new user account
- `GET /user/logout` - Clear `token` cookie and redirect to `/`
- `GET /user/profile` - View authenticated user's profile
- `POST /user/profile` - Update bio and/or avatar (refreshing `token` cookie)

### Blog Routes (`/blog`)

- `GET /blog/add-new` - Show create blog form
- `POST /blog/` - Create new blog post (authenticated)
- `GET /blog/:id` - View individual blog post and comments
- `GET /blog/:id/edit` - Show edit blog form (owner only)
- `POST /blog/:id/edit` - Update blog post and optional cover image (owner only)
- `POST /blog/:id/delete` - Delete blog post and its comments (owner only)
- `POST /blog/comment/:blogId` - Add comment to a blog post (authenticated)

## 🎨 Frontend

The frontend is rendered server-side using EJS templates (`views/`) with:

- Responsive Bootstrap 5 layout and Bootstrap Icons
- Quill v2 rich-text editor for blog authoring
- Reading-time calculation and breadcrumb navigation on blog pages
- Interactive comment section
- Profile customization with avatar upload and bio editing

## 🛡️ Security Features

- **Password Hashing**: Salted HMAC-SHA256 hashing via Node.js `crypto`
- **JWT Authentication**: Token-based sessions stored in the `token` cookie
- **Authorization Checks**: `requireAuth` guards and owner verification for blog edits/deletes
- **Environment Variables**: Database and Cloudinary credentials managed via `.env`

## 📦 Dependencies Summary

| Package                   | Version  | Purpose                           |
| ------------------------- | -------- | --------------------------------- |
| express                   | ^5.2.1   | Web framework                     |
| mongoose                  | ^9.0.1   | MongoDB ODM                       |
| ejs                       | ^3.1.10  | Server-side template engine       |
| jsonwebtoken              | ^9.0.3   | JWT signing and verification      |
| multer                    | ^2.0.2   | Multipart file upload middleware  |
| multer-storage-cloudinary | ^4.0.0   | Multer storage engine for Cloudinary |
| cloudinary                | ^1.41.3  | Cloud image storage & transforms  |
| cookie-parser             | ^1.4.7   | Cookie parsing middleware         |
| dotenv                    | ^17.2.3  | Environment variable loading      |

## 🚀 Deployment

### Prerequisites for Deployment

- Node.js hosting (Railway, Render, Heroku, etc.)
- MongoDB Atlas (cloud MongoDB)
- Cloudinary account (free tier available)

### Deployment Steps

1. Ensure all required environment variables (`MONGO_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and optionally `PORT`) are configured on your hosting platform
2. Push code to your repository
3. Connect the repository to your hosting platform
4. Deploy and monitor application logs

## 🐛 Troubleshooting

### MongoDB Connection Issues

- Verify `MONGO_URL` is set correctly in `.env`
- Check that the MongoDB server is running (for local setups)
- Ensure your IP allowlist is configured (for MongoDB Atlas)

### Cloudinary Upload Errors

- Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set correctly
- Check that uploaded files use supported formats (`jpg`, `jpeg`, `png`, `gif`, `webp`)

### JWT Authentication Issues

- Clear browser cookies (`token`) and sign in again
- Ensure cookies are enabled in your browser

## 📄 License

ISC

## 👤 Author

Honey Tiwari

## 🤝 Contributing

Contributions are welcome! Please feel free to submit pull requests.

## 📞 Support

For issues and questions, please open an issue on the repository.

---

**Last Updated**: November 28, 2026
