# PODget AI Coding Agent Instructions

## Project Overview
PODget is a full-stack podcast platform with React frontend and Go backend using MongoDB Atlas. The architecture separates into distinct client/server boundaries with JWT authentication.

## Architecture & Service Boundaries

### Frontend (React + Tailwind)
- **Service Layer**: `src/services/api.js` - Central API client with automatic token refresh
- **State Management**: React Query for server state, Context API for auth/audio global state
- **Layout System**: Responsive with collapsible sidebar (`Layout.js`) and bottom navigation (`BottomNavigation.js`)
- **Primary Color**: `#0B76FF` defined in `tailwind.config.js` as `primary.500`

### Backend (Go + Gin + MongoDB)
- **Entry Point**: `backend/cmd/main.go` - Service initialization and route registration  
- **Service Layer**: `backend/internal/services/` - Business logic (auth, podcast, episode, dashboard, rss)
- **Handlers**: `backend/internal/handlers/` - HTTP request handling and response formatting
- **Models**: `backend/internal/models/models.go` - MongoDB document structures with BSON tags

## Critical Developer Workflows

### Running the Application
```bash
# Frontend (from project root)
npm start  # Runs on :3000

# Backend (from backend/ directory) 
go run cmd/main.go  # Runs on :8080
```

### Database Configuration
Set environment variables for MongoDB Atlas connection:
```bash
set MONGODB_URI=mongodb+srv://telvin:PASSWORD@stream.r9nhpn4.mongodb.net/?retryWrites=true&w=majority&appName=stream
set MONGODB_DATABASE=podget  # Optional, defaults to "podget"
```

## Project-Specific Conventions

### API Routes Structure
- **Public Routes**: `/public/*` - No authentication (featured podcasts, RSS feeds)
- **Auth Routes**: `/auth/*` - Registration, login, token refresh
- **Protected Routes**: `/v1/*` - Requires JWT authentication
- **Upload Routes**: `/v1/uploads/*` - File handling with presigned URLs

### Authentication Flow
1. JWT access tokens stored in `localStorage` 
2. Refresh tokens handled via HTTP-only cookies
3. `AuthContext.js` manages token lifecycle with automatic refresh
4. `middleware.RequireAuth()` protects Go routes

### File Upload Pattern
- **Frontend**: Requests presigned URL from `/v1/uploads/presign`
- **Backend**: Returns presigned URL for direct uploads to `/v1/uploads/direct/*`
- **Serving**: Files served via `/v1/uploads/file/*` (regular) or `/v1/uploads/stream/*` (range requests)

### Database Patterns
- **Collections**: `users`, `podcasts`, `episodes`, `feedback`
- **ID Fields**: Use `primitive.ObjectID` with BSON tag `_id,omitempty`
- **Tenant Isolation**: Podcasts belong to users via `tenant_id` field
- **Aggregation**: Dashboard services use MongoDB aggregation pipelines for analytics

### Frontend Component Patterns
- **Layout Components**: `components/layout/` - Sidebar, TopBar, BottomNavigation
- **UI Components**: `components/ui/` - Reusable widgets (HeroSection, FeatureTiles, etc.)  
- **Pages**: Route-level components with TanStack Query hooks
- **Services**: `src/services/index.js` exports API methods used by React Query

### Error Handling
- **Frontend**: React Query handles retries, `ErrorBoundary.js` catches render errors
- **Backend**: Gin middleware returns JSON error responses with HTTP status codes
- **Authentication**: Token refresh failures trigger automatic logout

## Integration Points

### React Query Configuration
```javascript
// App.js - Global query client setup
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});
```

### CORS Configuration  
Backend allows `localhost:3000` and `127.0.0.1:3000` with credentials for cookie-based refresh tokens.

### Multi-Step Forms
Onboarding wizard (`OnboardingWizard.js`) demonstrates pattern:
1. Basic info collection
2. File upload with preview  
3. Optional first episode creation
4. Success feedback with animations

## Key Files for Understanding Patterns
- `backend/cmd/main.go` - Service dependency injection and route registration
- `src/services/api.js` - Request interceptors and token management
- `src/context/AuthContext.js` - Authentication state lifecycle  
- `backend/internal/services/dashboard.go` - MongoDB aggregation patterns
- `src/components/layout/Layout.js` - Responsive layout implementation