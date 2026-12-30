<div align="center">

# BUGATTI CMS

A full-stack automotive showcase with a custom content management system, role-based authentication, database-driven media delivery and an interactive admin dashboard.

[![Live Website](https://img.shields.io/badge/Live_Website-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://bugatti-phi.vercel.app)
[![Explore CMS](https://img.shields.io/badge/Explore_CMS-2563EB?style=for-the-badge&logo=react&logoColor=white)](https://bugatti-phi.vercel.app/login)
[![CI](https://github.com/AdityaSingh-18/bugatti-cms/actions/workflows/ci.yml/badge.svg)](https://github.com/AdityaSingh-18/bugatti-cms/actions/workflows/ci.yml)

<br />

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?style=flat-square&logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

---

## Overview

Bugatti CMS is a full-stack web application inspired by the visual identity and digital experience of Bugatti.

The project combines a responsive automotive website with a custom-built content management system that allows administrators to manage homepage content, car collections, promotional banners, brand stories, animated quotes and social media posts.

Content and media are stored in PostgreSQL and delivered through a dedicated Fastify REST API. Administrators can update the website through the CMS without modifying source code or redeploying the application.

The project also includes role-based access control, session management, media optimization, automated testing and continuous integration.

## Live Demo

| Application | Link |
|---|---|
| Public Website | [Visit Website](https://bugatti-phi.vercel.app) |
| Admin Dashboard | [Explore CMS](https://bugatti-phi.vercel.app/login) |

### Explore the Admin Panel

The CMS includes a dedicated read-only demo account for visitors.

1. Open the [login page](https://bugatti-phi.vercel.app/login).
2. Click **Use demo credentials**.
3. Click **Sign in**.
4. Explore the dashboard and content management features.

Demo users can explore the CMS, inspect content and interact with previews. Content modifications and account management operations are restricted at both the frontend and backend levels.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Content Management](#content-management)
- [Authentication and Authorization](#authentication-and-authorization)
- [Media Management](#media-management)
- [Database Design](#database-design)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API Overview](#api-overview)
- [Testing](#testing)
- [Continuous Integration](#continuous-integration)
- [Performance and Optimization](#performance-and-optimization)
- [Deployment](#deployment)
- [Disclaimer](#disclaimer)
- [Author](#author)

## Features

### Public Website

- Responsive automotive showcase.
- Full-width video hero section.
- Dynamic promotional feature sections.
- Brand stories with configurable images and links.
- Interactive hyper sports car collection.
- On-demand video playback for car previews.
- Animated typewriter quotes.
- Social media gallery with engagement counts and pagination.
- Smooth scrolling and scroll-triggered animations.
- Dynamic content rendering through REST APIs.

### Admin Dashboard

- Centralized content statistics.
- Published and draft content summaries.
- Recently updated content across CMS modules.
- Interactive car collection carousel.
- Hero and feature banner previews.
- Published brand story previews.
- Live post gallery with engagement summaries.
- Automatically rotating quote previews.
- Responsive sidebar and account navigation.

### Content Management System

- Create, edit and delete content.
- Publish and unpublish supported content.
- Draft management.
- Drag-and-drop content reordering.
- Content duplication for supported modules.
- Search and filtering.
- Image, logo and video uploads.
- Live content previews.
- Input validation and confirmation dialogs.
- Toast notifications and error handling.

### Account Management

- Email and password authentication.
- Role-based permissions.
- Administrator creation and management.
- Account suspension and reactivation.
- Temporary password provisioning.
- Mandatory password replacement.
- Profile and password management.
- Session revocation.
- Super Admin account recovery.
- Public read-only demo access.

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Static type checking |
| Vite | Development server and production bundling |
| Tailwind CSS v4 | Styling and responsive layouts |
| React Router | Client-side routing and route protection |
| Framer Motion | Animations and transitions |
| Lenis | Smooth scrolling |
| Lucide React | Interface icons |
| React Simple Typewriter | Animated quote rendering |
| Sonner | Toast notifications |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | Server-side runtime |
| Fastify | REST API and request handling |
| TypeScript | Type-safe backend development |
| Better Auth | Authentication and session management |
| Drizzle ORM | Database queries and schema management |
| Drizzle Kit | Database migrations |
| Neon Serverless Driver | PostgreSQL connectivity |
| File Type | Binary file type detection |
| Saxes | SVG parsing and validation |

### Database and Infrastructure

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational data and binary media storage |
| Neon | Serverless PostgreSQL hosting |
| Vercel | Frontend and backend deployment |
| GitHub Actions | Continuous integration |

### Testing

| Technology | Purpose |
|---|---|
| Vitest | Unit and integration testing |
| React Testing Library | Component and user interaction testing |
| Testing Library User Event | Simulated user interactions |
| JSDOM | Browser-like testing environment |
| PGlite | Isolated PostgreSQL-compatible database testing |
| Fastify Inject | HTTP endpoint integration testing |

## System Architecture

The application is organized into independently deployable frontend and backend projects within a single repository.

The frontend communicates with the backend through relative `/api` routes. Vite handles API proxying during local development, while Vercel rewrites handle requests in production.

```mermaid
flowchart TD
    Visitor[Website Visitor]
    Admin[CMS User]

    Visitor --> Website
    Admin --> Dashboard

    subgraph Frontend
        Website[Public Website]
        Dashboard[Admin Dashboard]
        Client[Shared API Client]
    end

    Website --> Client
    Dashboard --> Client

    Client --> Proxy[API Proxy]

    subgraph Backend
        API[Fastify REST API]
        Auth[Better Auth]
        Middleware[Authorization Middleware]
        Controllers[Controllers and Validators]
        Services[Business Logic]
        ORM[Drizzle ORM]
    end

    Proxy --> API

    API --> Auth
    API --> Middleware
    API --> Controllers

    Middleware --> Controllers
    Controllers --> Services
    Services --> ORM
    Auth --> ORM

    ORM --> Database[(Neon PostgreSQL)]

    Database --- Content[CMS Content]
    Database --- Media[Binary Media]
    Database --- Accounts[Users and Sessions]
```

### Backend Architecture

The backend separates responsibilities across multiple layers.

| Layer | Responsibility |
|---|---|
| Routes | Endpoint registration and HTTP methods |
| Middleware | Authentication and authorization |
| Controllers | Request handling and HTTP responses |
| Validators | Input validation and normalization |
| Services | Business rules and database operations |
| Database | Schemas, transactions and persistence |

This separation allows individual modules to be maintained and tested independently.

## Content Management

The CMS manages five primary content modules.

| Module | Capabilities |
|---|---|
| Homepage Banners | Hero and feature section management, videos, logos and promotional content |
| Brand Stories | Image cards, titles, descriptions through configurable content and action links |
| Hyper Sports Cars | Car models, images, logos, videos and publication status |
| Quotes | Animated text management and display ordering |
| Live Posts | Social media images, engagement counts and publication management |

### Homepage Banners

The hero and feature sections share a database table while maintaining independent API endpoints and frontend rendering.

- One primary hero section.
- Up to three feature sections.
- Configurable logos, videos, subtitles and action buttons.
- Feature duplication and reordering.
- Publication controls and live previews.

### Brand Stories

- Configurable images and alternative text.
- Editable titles and action links.
- Up to three published stories.
- Draft management and content duplication.
- Custom display ordering.

### Hyper Sports Cars

- Car model management.
- Image, logo and optional video uploads.
- Draft and publication workflows.
- Search and filtering.
- Display order management.
- Interactive media previews.

### Quotes

- Create, edit and delete quotes.
- Search existing quotes.
- Drag-and-drop reordering.
- Live typewriter previews.
- Maximum length of 60 Unicode code points per quote.
- Minimum of two quotes after initial setup.
- Automatic rotation in the saved display order.

### Live Posts

- Image uploads with alternative text.
- Configurable like and comment counts.
- Content duplication and publication controls.
- Drag-and-drop reordering.
- Paginated public gallery.
- Six posts per public API request.
- Compact engagement formatting.

## Authentication and Authorization

Authentication is implemented using Better Auth with database-backed sessions and HTTP-only cookies.

The application supports three account roles.

| Permission | Super Admin | Admin | Demo |
|---|:---:|:---:|:---:|
| Access dashboard | ✅ | ✅ | ✅ |
| View CMS content | ✅ | ✅ | ✅ |
| Explore content previews | ✅ | ✅ | ✅ |
| Create and edit content | ✅ | ✅ | ❌ |
| Publish and unpublish content | ✅ | ✅ | ❌ |
| Delete and reorder content | ✅ | ✅ | ❌ |
| Upload media | ✅ | ✅ | ❌ |
| Update own profile | ✅ | ✅ | ❌ |
| Change own password | ✅ | ✅ | ❌ |
| Manage administrators | ✅ | ❌ | ❌ |
| Suspend administrator accounts | ✅ | ❌ | ❌ |
| Reset administrator passwords | ✅ | ❌ | ❌ |
| Revoke administrator sessions | ✅ | ❌ | ❌ |

### Super Admin

The application supports a single Super Admin account provisioned through a dedicated backend script.

The Super Admin manages administrator accounts, permissions-related account actions and CMS content. Super Admin creation is unavailable through the web interface.

### Admin

Administrators have access to content management features and their own account settings.

Administrator management is reserved for the Super Admin.

### Demo

The demo account provides a read-only experience for visitors exploring the CMS.

Mutation requests are rejected by the backend, and editing controls are restricted in the interface.

### Security Measures

- Database-backed session validation.
- HTTP-only authentication cookies.
- Secure cookies in production.
- Server-side role-based authorization.
- Request origin validation.
- Authentication rate limiting.
- Disabled account enforcement.
- Mandatory temporary password replacement.
- Session revocation following sensitive account operations.
- Sensitive request data redaction in application logs.
- Restricted production environment configuration.

Administrator sessions have a configured lifetime of seven days. Demo sessions have a shorter lifetime of two hours.

## Media Management

Uploaded media is stored directly in PostgreSQL using binary `bytea` columns.

A centralized media table allows multiple content records to reference uploaded files through foreign keys.

### Supported Formats

| Media | Formats |
|---|---|
| Images | AVIF, JPEG, PNG, WebP |
| Logos | Supported raster images and validated SVG files |
| Videos | MP4, WebM |

Individual CMS fields enforce their own media format restrictions.

### Media Processing

- Binary file type detection.
- File size validation.
- SHA-256 based duplicate detection.
- SVG parsing and security validation.
- Foreign key protection for referenced media.
- Publication-aware public media access.
- Authenticated administrative media access.

The application enforces a general upload limit of 4 MiB and a separate SVG limit of 512 KiB.

### Media Delivery

The media API supports browser caching and partial content delivery.

| Feature | Purpose |
|---|---|
| ETag | Identify unchanged media |
| Conditional requests | Return `304 Not Modified` for cached public content |
| HTTP byte ranges | Enable partial video retrieval and seeking |
| HEAD requests | Retrieve metadata without downloading file content |
| Cache-Control | Separate public and private caching behavior |
| Content Security Policy | Restrict SVG document capabilities |
| Content-Type validation | Enforce supported response formats |

Metadata queries and partial binary retrieval reduce unnecessary database transfers for supported requests.

## Database Design

The database schema is managed using Drizzle ORM and version-controlled SQL migrations.

### Content Tables

| Table | Purpose |
|---|---|
| `cars` | Car collection and publication data |
| `banner` | Hero and feature sections |
| `brand_stories` | Homepage brand stories |
| `quotes` | Animated quote collection |
| `live_posts` | Social media posts and engagement counts |
| `media` | Binary files and media metadata |

### Authentication Tables

| Table | Purpose |
|---|---|
| `user` | Account information, roles and access status |
| `session` | Active authentication sessions |
| `account` | Authentication credentials |
| `verification` | Authentication verification records |

### Data Integrity

The application combines service-level validation with PostgreSQL constraints and transactions.

- Foreign key relationships.
- Unique media file hashes.
- Display order constraints.
- Publication rules.
- Transactional content reordering.
- Collection locking for concurrent operations.
- Protection against invalid account role configurations.

## Project Structure

```text
bugatti-cms/
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   ├── drizzle/
│   ├── src/
│   │   ├── auth/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── db/
│   │   │   └── schema/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── buildApp.ts
│   │   └── index.ts
│   ├── tests/
│   │   ├── fixtures/
│   │   ├── helpers/
│   │   ├── integration/
│   │   └── unit/
│   ├── .env.example
│   ├── drizzle.config.ts
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   ├── animations/
│   │   │   └── public/
│   │   ├── context/
│   │   ├── data/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tests/
│   │   ├── integration/
│   │   └── unit/
│   ├── .env.example
│   ├── package.json
│   ├── vercel.ts
│   └── vite.config.ts
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24.x
- npm
- Git
- A Neon PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/AdityaSingh-18/bugatti-cms.git
cd bugatti-cms
```

### 2. Install dependencies

Install backend dependencies.

```bash
cd backend
npm ci
```

Install frontend dependencies.

```bash
cd ../frontend
npm ci
```

### 3. Configure environment variables

Create `backend/.env.local` using `backend/.env.example` as a reference.

See [Environment Variables](#environment-variables) for the required configuration.

### 4. Apply database migrations

From the backend directory, run the existing migrations.

```bash
cd ../backend
npm run db:migrate
```

This creates the database tables, relationships, indexes and constraints.

### 5. Create the Super Admin

```bash
npm run admin:create-super
```

Follow the interactive prompts to configure the initial Super Admin account.

### 6. Create the demo account

To enable the public read-only demo experience, run:

```bash
npm run admin:create-demo
```

### 7. Start the backend

```bash
npm run dev
```

The backend runs at:

```text
http://127.0.0.1:3000
```

Verify the backend through the health endpoint.

```text
http://127.0.0.1:3000/api/health
```

### 8. Start the frontend

Open a second terminal from the repository root.

```bash
cd frontend
npm run dev
```

| Page | Local URL |
|---|---|
| Website | http://localhost:5173 |
| Login | http://localhost:5173/login |
| Dashboard | http://localhost:5173/admin |
| Backend Health | http://127.0.0.1:3000/api/health |

### 9. Populate website content

Sign in using the Super Admin account and create content through the CMS.

The repository contains database migrations and account provisioning scripts. Website content and uploaded media are managed through the admin interface.

A newly migrated database starts without the content displayed on the live website.

## Environment Variables

### Backend

Create a `backend/.env.local` file.

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=your_neon_postgresql_connection_string

BETTER_AUTH_SECRET=your_secure_random_secret
BETTER_AUTH_URL=http://localhost:5173
FRONTEND_URL=http://localhost:5173
```

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Local backend server port |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Authentication secret containing at least 32 characters |
| `BETTER_AUTH_URL` | Application origin used by Better Auth |
| `FRONTEND_URL` | Trusted frontend origin for authentication and mutation requests |

Generate a random authentication secret using Node.js.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use the same frontend origin in your browser and environment configuration.

For example, `localhost` and `127.0.0.1` are different origins. Switching between them can cause authentication requests to fail origin validation.

### Frontend

The Vite development server proxies `/api` requests to the local backend.

The following environment variable is required for the Vercel frontend deployment.

```env
BACKEND_URL=https://your-backend.vercel.app
```

`BACKEND_URL` is used by the deployment configuration to forward API requests to the backend.

> [!IMPORTANT]
> Keep database credentials and authentication secrets in the backend environment. Never commit `.env.local` files or expose private credentials through frontend environment variables.

## Available Scripts

### Frontend

Run these commands from the `frontend` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Run TypeScript checks and build the production application |
| `npm run start` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run all frontend tests |
| `npm run test:watch` | Run tests in watch mode |

### Backend

Run these commands from the `backend` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the backend with automatic restarts |
| `npm run typecheck` | Run TypeScript validation |
| `npm test` | Run all backend tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:generate` | Generate database migrations |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run admin:create-super` | Provision the Super Admin account |
| `npm run admin:create-demo` | Provision the read-only demo account |
| `npm run admin:recover` | Verify Super Admin recovery prerequisites |
| `npm run admin:recover -- --apply` | Perform confirmed Super Admin password recovery |

## API Overview

The backend exposes REST endpoints grouped by access level and content domain.

### Public API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health status |
| GET | `/api/public/hero` | Published hero section |
| GET | `/api/public/features` | Published feature sections |
| GET | `/api/public/brand-stories` | Published brand stories |
| GET | `/api/public/cars` | Published car collection |
| GET | `/api/public/quotes` | Ordered quote collection |
| GET | `/api/public/posts` | Paginated live posts |
| GET | `/api/media/:id` | Publicly accessible media |
| HEAD | `/api/media/:id` | Public media metadata |

### Authentication and Account API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/sign-in/email` | Authenticate an account |
| GET | `/api/auth/get-session` | Retrieve the current session |
| POST | `/api/auth/sign-out` | End the current session |
| PATCH | `/api/account/profile` | Update profile information |
| POST | `/api/account/change-password` | Change account password |

### Protected Admin API

| Endpoint Group | Responsibility |
|---|---|
| `/api/admin/hero` | Hero section management |
| `/api/admin/features` | Feature section management |
| `/api/admin/brand-stories` | Brand story management |
| `/api/admin/cars` | Car collection management |
| `/api/admin/quotes` | Quote management |
| `/api/admin/posts` | Live post management |
| `/api/admin/media` | Media uploads and retrieval |
| `/api/admin/administrators` | Super Admin account management |

Protected endpoints validate authentication, account status and permissions before processing requests.

### Example Response

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "image": "/api/media/42",
      "imageAlt": "Bugatti Tourbillon",
      "likeCount": 28500,
      "commentCount": 190,
      "displayOrder": 1
    }
  ],
  "count": 1,
  "pagination": {
    "hasMore": false,
    "nextOffset": null
  }
}
```

## Testing

The project includes automated unit and integration tests across both applications.

### Backend Tests

- Account and administrator validation.
- Car, banner, brand story, quote and live post validation.
- SVG validation.
- Authentication middleware.
- Role-based access restrictions.
- Content publication rules.
- Database transactions and display ordering.
- Public API responses.
- Administrative API operations.
- Media access and delivery.
- Authentication sessions.

Database integration tests use an isolated in-memory PGlite environment.

```bash
cd backend
npm test
```

Run an individual test suite.

```bash
npm test -- quote.test.ts
```

### Frontend Tests

- Shared API client behavior.
- Authentication and session handling.
- Protected routes and access restrictions.
- Homepage content rendering.
- Live post pagination.
- CMS editor validation.
- Quote management.
- Demo account restrictions.
- Dashboard statistics and content previews.
- Banner video interaction.
- Automatic quote rotation.

```bash
cd frontend
npm test
```

Run an individual test suite.

```bash
npm test -- dashboard.test.tsx
```

## Continuous Integration

GitHub Actions automatically validates frontend and backend changes on pushes and pull requests targeting `main`.

The workflow also supports manual execution.

### Backend Pipeline

- Install locked dependencies.
- Run TypeScript checks.
- Execute unit and integration tests.

### Frontend Pipeline

- Install locked dependencies.
- Run ESLint.
- Execute unit and integration tests.
- Generate a production build.

Both pipelines run independently using Node.js 24.

[View CI Workflow](.github/workflows/ci.yml)

## Performance and Optimization

### Frontend

- Route-level code splitting with React lazy loading.
- Suspense boundaries for asynchronously loaded pages.
- Lazy loading and asynchronous image decoding.
- On-demand car video playback.
- Reduced-motion accessibility support.
- Paginated live post loading.
- Request cancellation with AbortController.
- Optimized production bundling.

### Backend

- Indexed database relationships.
- Transactional content updates.
- Binary media deduplication.
- Conditional HTTP requests.
- Partial media retrieval.
- Metadata-only media requests.
- Separate public and private caching policies.
- Publication-aware media delivery.

## Deployment

The frontend and backend are deployed as separate Vercel projects connected to the same GitHub repository.

Neon PostgreSQL provides persistent database and media storage.

| Service | Platform | Root Directory |
|---|---|---|
| Frontend | Vercel | `frontend` |
| Backend | Vercel | `backend` |
| Database | Neon | PostgreSQL |

### Backend Configuration

Configure the backend project with the Fastify framework preset and the following environment variables.

```env
DATABASE_URL=your_production_database_connection_string
BETTER_AUTH_SECRET=your_production_authentication_secret
BETTER_AUTH_URL=https://your-frontend.vercel.app
FRONTEND_URL=https://your-frontend.vercel.app
```

Apply the database migrations and provision the required accounts against the intended database.

### Frontend Configuration

Configure the frontend project with the Vite framework preset.

```env
BACKEND_URL=https://your-backend.vercel.app
```

The frontend deployment configuration handles API forwarding, client-side routing and security headers.

### Production Request Flow

```mermaid
flowchart LR
    Browser[Browser] --> Frontend[Vercel Frontend]
    Frontend -->|API Rewrite| Backend[Vercel Fastify API]
    Backend --> Neon[(Neon PostgreSQL)]
```

The public website and admin panel communicate through the frontend origin, allowing authentication cookies and API requests to follow the same application request flow.

## Disclaimer

This project is an independent educational and portfolio project inspired by the official Bugatti website.

It is not affiliated with, sponsored by or endorsed by Bugatti Automobiles S.A.S.

All trademarks, brand names, logos, photographs, videos and other third-party assets belong to their respective owners.

## Author

**Aditya Singh**

[![GitHub](https://img.shields.io/badge/GitHub-AdityaSingh--18-181717?style=flat-square&logo=github)](https://github.com/AdityaSingh-18)

---

<div align="center">

Built with React, TypeScript, Fastify and PostgreSQL.

[Website](https://bugatti-phi.vercel.app) · [Explore CMS](https://bugatti-phi.vercel.app/login) · [GitHub](https://github.com/AdityaSingh-18)

</div>