# Parkour Unlimited

## Overview

Parkour Unlimited is a web-based endless runner game with a global leaderboard system. Players navigate a parkour course by jumping and sliding to avoid obstacles, with the game speed increasing over time. The application features a React frontend with canvas-based game rendering and an Express backend that manages high score persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled using Vite
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and data fetching
- **Styling**: Tailwind CSS with custom CSS variables for theming (dark arcade/cyber aesthetic)
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Animations**: Framer Motion for UI transitions and effects
- **Game Engine**: Custom canvas-based rendering (no external game engine)
- **Fonts**: Oxanium (display/headers) and Outfit (body text) for arcade aesthetic

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript compiled with TSX for development, esbuild for production
- **API Design**: RESTful endpoints defined in shared route contracts with Zod validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect

### Data Storage
- **Database**: PostgreSQL (connection via DATABASE_URL environment variable)
- **Schema**: Single `scores` table with id, username, score, and createdAt fields
- **Migrations**: Managed via Drizzle Kit with `db:push` command

### API Structure
The API is contract-first with shared route definitions in `shared/routes.ts`:
- `GET /api/scores` - Retrieves top 10 scores ordered by score descending
- `POST /api/scores` - Submits a new score with username validation

### Build System
- **Development**: Vite dev server with HMR, TSX for server
- **Production**: Vite builds client to `dist/public`, esbuild bundles server to `dist/index.cjs`
- **Path Aliases**: `@/` for client source, `@shared/` for shared code

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection string via `DATABASE_URL` environment variable
- **Drizzle ORM**: Database access and schema management

### UI Framework
- **Radix UI**: Headless component primitives (dialog, dropdown, toast, etc.)
- **Shadcn/ui**: Pre-built styled components based on Radix

### Build & Development
- **Vite**: Frontend bundler with React plugin
- **esbuild**: Production server bundling
- **Replit Plugins**: Runtime error overlay, cartographer, and dev banner for Replit environment

### Fonts
- **Google Fonts**: Oxanium and Outfit font families loaded via CDN