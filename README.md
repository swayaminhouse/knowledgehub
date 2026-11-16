# KnowledgeHub — Centralized Knowledge Management System

KnowledgeHub is a modern, responsive, full-stack Knowledge Management System designed to upload, store, organize, search, preview, and manage educational and professional learning materials in a single centralized digital library.

---

## 🌟 Key Features

* **Centralized Learning Library**: Store PDF documents, Word (DOC/DOCX), Excel (XLS/XLSX/CSV), PowerPoint (PPT/PPTX), images (JPG/PNG/WEBP), Markdown, text files, YouTube video lectures, and online courses.
* **Smart In-Browser Previews**:
  * Embedded YouTube player (video and playlist support)
  * In-browser PDF document viewer with paging and zoom
  * Image viewer with high-resolution scaling
  * Markdown and formatted plain text reading views
  * Audio and video HTML5 playback
  * Safe direct download for Microsoft Office files (.docx, .xlsx, .pptx)
* **Personal Study Notes**: Attach persistent study notes, equations, summaries, and reflections directly to any learning resource.
* **Multi-Facet Search & Filtering**: Real-time search across titles, descriptions, plain-text subjects/topics, and personal note contents. Filter by resource type and sort by newest, oldest, or title.
* **Dynamic Analytics Dashboard**: Live metrics for total uploaded documents, external learning links, total library materials, personal notes, recently added resources, and jump-back-in access history.
* **Modular Storage Abstraction**: Decoupled local filesystem storage engine ready for instant transition to AWS S3, Cloudflare R2, or MinIO.
* **Neon PostgreSQL Integration**: Fully normalized relational schema with UUID primary keys, foreign key constraints with `ON DELETE CASCADE`, indexed query execution, and automated SQL migrations.

---

## 🛠️ Technology Stack

### Frontend
* **React 19 & Vite**: Ultra-fast component rendering and HMR.
* **React Router v7**: Declarative client-side routing with protected route guards.
* **Axios**: HTTP client with automatic JWT token injection and 401 session expiration interceptors.
* **Lucide React**: Clean, consistent icon set.
* **Design System**: Tailored modern CSS design system with deep blue (`#1e3a8a`), subtle teal accents (`#0d9488`), soft borders, and the Inter typography family.

### Backend
* **Node.js & Express.js**: RESTful API service with modular controller-service-repository architecture.
* **PostgreSQL (`pg` client)**: Native connection pooling with SSL auto-negotiation for Neon cloud databases.
* **Multer**: Streaming multipart file upload handling with strict MIME and extension validation.
* **Zod**: Type-safe request payload schema validation.
* **bcryptjs**: Cryptographic password hashing (salt rounds: 10).
* **JSON Web Tokens (JWT)**: Secure stateless authentication tokens.

---

## 📂 Project Structure

```text
KnowledgeHub/
├── client/                     # Frontend React + Vite application
│   ├── public/
│   │   └── logo.svg            # KnowledgeHub branding
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # ProtectedRoute, Modal, FileIcon, Badges
│   │   │   ├── layout/         # AppLayout, Sidebar, Header
│   │   │   ├── notes/          # NoteCard, NoteModal
│   │   │   └── resources/      # ResourceCard, ResourceListItem, ResourcePreview
│   │   ├── context/            # AuthContext (login, register, session)
│   │   ├── pages/              # 10 Application pages:
│   │   │                       # Login, Register, Dashboard, Library, AddResource,
│   │   │                       # ResourceDetails, EditResource, MyNotes, RecentlyAccessed, Settings
│   │   ├── services/           # api.js, authService, resourceService, noteService, dashboardService, searchService
│   │   ├── App.jsx             # Route definitions
│   │   ├── index.css           # Modern design system & utilities
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js          # API proxy to backend
├── server/                     # Backend Express.js API
│   ├── src/
│   │   ├── config/             # db.js (PostgreSQL pool & resilient fallback)
│   │   ├── controllers/        # auth, resource, note, dashboard, search controllers
│   │   ├── middleware/         # authMiddleware, uploadMiddleware, errorHandler, rateLimiter
│   │   ├── migrations/         # 001_initial_schema.sql, migrate.js
│   │   ├── routes/             # authRoutes, resourceRoutes, noteRoutes, dashboardRoutes, searchRoutes
│   │   ├── services/           # storageService (Local & S3 provider interface)
│   │   ├── validators/         # Zod schemas for auth, resources, notes
│   │   ├── app.js              # Express app setup and middleware pipeline
│   │   └── server.js           # Server entry point
│   ├── test/                   # API test suite (node --test)
│   ├── uploads/                # Local storage directory for uploaded files
│   ├── .env.example            # Environment variables template
│   └── package.json
├── package.json                # Root package for unified scripts
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
* **Node.js**: v18.0.0 or higher
* **npm**: v9.0.0 or higher
* **Neon PostgreSQL Database** (or local PostgreSQL instance)

### 1. Installation
Clone or navigate to the project directory and install dependencies for both client and server:

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

Or from the root directory:
```bash
npm run install:all
```

---

### 2. Environment Configuration

Copy the sample environment file in `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development

# Neon PostgreSQL Connection String
# Example: postgresql://username:password@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require
DATABASE_URL=postgresql://username:password@ep-xyz.neon.tech/neondb?sslmode=require

# JWT Secret Key
JWT_SECRET=your_super_secret_jwt_key_here

# File Upload Settings
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=50

# Client Application URL
CLIENT_URL=http://localhost:5173
```

> **Note**: If `DATABASE_URL` is not yet configured with your Neon credentials, KnowledgeHub automatically operates in a resilient development fallback mode so that you can explore and test all pages immediately!

---

### 3. Database Migration

Run the initial schema migration to create tables and indexes:

```bash
cd server
npm run migrate
```

---

### 4. Running the Application

You can run the backend and frontend simultaneously:

**Start the Express Backend**:
```bash
cd server
npm run dev
# Server starts on http://localhost:5000
```

**Start the React Client**:
```bash
cd client
npm run dev
# Client starts on http://localhost:5173
```

---

## 📡 API Reference (`/api/v1`)

### Authentication
* `POST /api/v1/auth/register` — Create a new user account.
* `POST /api/v1/auth/login` — Sign in and receive a JWT token.
* `POST /api/v1/auth/logout` — Terminate session.
* `GET /api/v1/auth/me` — Retrieve verified profile data.
* `PATCH /api/v1/auth/change-password` — Change account password.

### Resources
* `GET /api/v1/resources` — List user resources with pagination, search, sorting, and type filtering.
* `POST /api/v1/resources/upload` — Upload document/file with multipart form data.
* `POST /api/v1/resources/link` — Save external URL (YouTube, documentation, courses).
* `GET /api/v1/resources/:id` — Retrieve full resource metadata and attached notes.
* `PATCH /api/v1/resources/:id` — Update title, description, subject/topic, or replace file/URL.
* `DELETE /api/v1/resources/:id` — Delete resource and its stored files.
* `GET /api/v1/resources/:id/file` — Stream or download stored file binary.
* `PATCH /api/v1/resources/:id/accessed` — Update last accessed timestamp.

### Personal Notes
* `GET /api/v1/notes` — List personal notes (optional `resource_id` filter).
* `POST /api/v1/notes` — Create note associated with a resource.
* `GET /api/v1/notes/:id` — Retrieve individual note.
* `PATCH /api/v1/notes/:id` — Update note title or content.
* `DELETE /api/v1/notes/:id` — Remove note.

### Dashboard & Search
* `GET /api/v1/dashboard/summary` — Overview counts of documents, links, and notes.
* `GET /api/v1/dashboard/recent` — Recently added and recently accessed items.
* `GET /api/v1/search?q=...` — Unified search across titles, descriptions, subjects, and notes.
* `GET /api/v1/health` — System and database connection status check.

---

## 🧪 Testing

To run the automated test suite:

```bash
cd server
npm test
```

---

## 🛡️ Architecture & Security Highlights

* **User Ownership Isolation**: Every resource and personal note query strictly validates `user_id` derived directly from the verified cryptographic JWT header, never trusting frontend inputs.
* **SQL Injection Prevention**: 100% of database operations use parameterized `$1, $2` SQL queries.
* **Path Traversal Protection**: Filesystem keys are sanitized using `path.basename` and cryptographic hashes to prevent unauthorized filesystem access.
* **Rate Limiting**: Brute-force protection on authentication endpoints.
* **No Database Bloat**: Binary documents are stored on the dedicated storage volume; only structured metadata and cryptographic storage keys reside in PostgreSQL.

---

## 🔮 Future AI Capabilities Roadmap

The modular architecture of KnowledgeHub is pre-structured for upcoming AI expansion without altering core data schemas:
1. **Document Text Extraction Pipeline**: Background workers parsing text from PDFs, Word documents, Excel sheets, and PowerPoint decks.
2. **AI Summarization & Key Takeaways**: Generating automatic executive summaries upon upload.
3. **Semantic Vector Search**: pgvector or external vector store embeddings for natural language concept matching.
4. **Interactive Ask-My-Library**: Conversational Q&A grounded in uploaded course materials and documents.
