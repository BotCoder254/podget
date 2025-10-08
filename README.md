# PODget - Professional Podcast Platform

A modern, professional podcast platform built with React, Tailwind CSS, and comprehensive features for podcast creators and listeners.

## ✨ Features

### 🎨 Modern UI/UX
- **Clean, professional design** with no gradients or excessive colors
- **Primary color**: #0B76FF for consistent branding
- **Dark/Light mode** toggle with system preference detection
- **Mobile-first responsive design** that works seamlessly across all devices
- **Smooth animations** powered by Framer Motion
- **Toast notifications** for user feedback

### 📱 Responsive Layout
- **Collapsible sidebar** for desktop navigation
- **Bottom navigation** for mobile devices
- **Proper spacing** (16-24px between components)
- **Mobile-responsive** design maintains UI consistency across all screen sizes

### 🏠 Landing Page
- **Hero section** with featured podcast card stack
- **Feature tiles** (Create, Publish, Listen) with Lucide icons
- **Horizontal carousel** of featured podcasts with smooth animations
- **Professional footer** with links and contact information

### 🔐 Authentication System
- **Split-screen layout** (image on one side, forms on the other)
- **JWT-based authentication** with refresh token support
- **Sign up & Login** with proper validation
- **Animated form transitions** and loading states
- **Social login options** (Google, GitHub)

### 🚀 Onboarding Experience
- **3-step wizard modal** for first podcast creation:
  1. Basic Information (title, description, category)
  2. Artwork Upload (with preview)
  3. First Episode Upload (optional)
- **Progress indicators** and smooth step transitions
- **Success animations** and toast notifications

### 🛠 Technical Features
- **TanStack Query** for server state management
- **React Router** for navigation
- **Context API** for global state (authentication)
- **Service layer** for API communication
- **TypeScript-ready** structure
- **Custom hooks** for API operations
- **Error handling** and loading states

## 📁 Project Structure

```
src/
├── components/
│   ├── layout/
│   │   ├── Layout.js           # Main layout wrapper
│   │   ├── Sidebar.js          # Desktop sidebar navigation
│   │   ├── TopBar.js           # Header with search and user menu
│   │   └── BottomNavigation.js # Mobile bottom navigation
│   └── ui/
│       ├── HeroSection.js      # Landing page hero
│       ├── FeatureTiles.js     # Feature showcase tiles
│       ├── FeaturedCarousel.js # Podcast carousel
│       ├── Footer.js           # Site footer
│       └── OnboardingWizard.js # 3-step podcast creation
├── pages/
│   ├── LandingPage.js          # Main landing page
│   └── AuthPage.js             # Authentication page
├── services/
│   ├── api.js                  # API client configuration
│   └── index.js                # Service methods (auth, podcasts, etc.)
├── hooks/
│   └── useApi.js               # React Query hooks
├── context/
│   └── AuthContext.js          # Authentication context
└── App.js                      # Main app component
```

## 🎯 Key Components

### Layout System
- **Responsive sidebar** that collapses on smaller screens
- **Top navigation** with search functionality
- **Bottom navigation** for mobile devices
- **Theme toggle** for dark/light mode switching

### Landing Page Components
- **HeroSection**: Left-aligned headline with CTA buttons and featured podcast cards
- **FeatureTiles**: Three feature cards with icons and descriptions
- **FeaturedCarousel**: Horizontal scrolling carousel with hover effects
- **Footer**: Complete footer with links and social media

### Authentication
- **AuthPage**: Split-screen design with image and form sections
- **Form validation** and error handling
- **Animated transitions** between login/signup modes
- **Loading states** and success feedback

### Onboarding
- **OnboardingWizard**: Multi-step modal for podcast creation
- **File upload** with drag-and-drop support
- **Form validation** at each step
- **Progress indicators** and navigation controls

## 🔧 API Integration

The platform is designed to work with a Go REST API backend:

### Endpoints
- `GET /public/podcasts?featured=true&limit=8` - Featured podcasts
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh
- `GET /v1/podcasts` - User's podcasts
- `POST /v1/podcasts` - Create podcast

### Features
- **JWT authentication** with automatic token refresh
- **Error handling** and retry logic
- **Caching** with TanStack Query
- **Optimistic updates** for better UX

## 🚀 Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm start
   ```

3. **Build for production**:
   ```bash
   npm run build
   ```

## 🎨 Design System

### Colors
- **Primary**: #0B76FF (Blue)
- **Accent**: Gray scale for secondary elements
- **Dark mode**: Full dark theme support

### Typography
- **Font Family**: Inter (primary), Poppins (display)
- **Consistent sizing** and spacing throughout

### Spacing
- **Consistent spacing** using Tailwind's scale
- **24px minimum** between major components
- **Responsive spacing** that adapts to screen size

### Icons
- **Lucide React** for consistent iconography
- **Play icons** for audio content
- **Navigation icons** for menu items

## 📱 Mobile Responsiveness

The platform is fully responsive with:
- **Mobile-first design** approach
- **Touch-friendly** interactions
- **Optimized layouts** for different screen sizes
- **Bottom navigation** for mobile devices
- **Collapsible sidebar** for tablet/desktop

## 🔒 Authentication Flow

1. **Landing page** with sign up/login CTAs
2. **Split-screen auth** page with animations
3. **Automatic onboarding** wizard for new users
4. **JWT token management** with refresh
5. **Protected routes** for authenticated features

## 🎉 User Experience

- **Smooth animations** with Framer Motion
- **Loading states** for all async operations
- **Error handling** with user-friendly messages
- **Success feedback** with toast notifications
- **Intuitive navigation** with clear visual hierarchy

## 🛡 Security Features

- **JWT tokens** stored securely
- **Automatic token refresh** to maintain sessions
- **Protected routes** requiring authentication
- **Input validation** on all forms
- **HTTPS-ready** for production deployment

## 📊 Performance Optimizations

- **Code splitting** with React Router
- **Image optimization** with proper sizing
- **Caching strategy** with TanStack Query
- **Lazy loading** for improved performance
- **Minimal bundle size** with tree shaking

---

**PODget** - Empowering podcast creators with professional tools and seamless user experience. 🎙️✨

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
