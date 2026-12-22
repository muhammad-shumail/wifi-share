# Wi-Fi Local Content Sharing App

## Overview

This is a local Wi-Fi network content sharing web application that allows users to quickly share text, images, and files across devices connected to the same network. The app generates local IP-based URLs for instant sharing without requiring internet connectivity, user accounts, or authentication. Content is stored temporarily and expires automatically after 30 minutes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Styling**: TailwindCSS with shadcn/ui component library for consistent UI design
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **UI Components**: Radix UI primitives with custom styling through shadcn/ui

### Backend Architecture
- **Framework**: Express.js with TypeScript for the REST API server
- **File Handling**: Multer middleware for file upload processing with 100MB size limit
- **Storage**: In-memory storage system (MemStorage class) for temporary data persistence
- **Network Detection**: Built-in OS network interface detection to provide local IP addresses

### Data Storage Solutions
- **Primary Storage**: Custom in-memory storage implementation using JavaScript Maps
- **File Storage**: Local filesystem storage in `/uploads` directory for uploaded files
- **Database Ready**: Drizzle ORM configured for PostgreSQL (schema defined but using memory storage currently)
- **Auto-cleanup**: Automatic expiration of shares after 30 minutes with background cleanup processes

## Key Components

### Core Features
1. **Text Sharing**: Users can input text content and generate shareable links
2. **File Upload**: Drag-and-drop file upload with support for images and documents
3. **QR Code Generation**: Automatic QR code generation for easy mobile device access
4. **Auto-expiration**: Configurable content expiration (default 30 minutes)
5. **Network Detection**: Automatic local IP address detection and display

### UI Components
- **Home Page**: Main interface for creating shares with text input and file upload
- **Share Page**: View individual shared content with download/copy functionality
- **File Upload Component**: Drag-and-drop interface with file type icons and preview
- **QR Code Component**: Canvas-based QR code generation for share URLs

### Storage Management
- **MemStorage Class**: In-memory storage with automatic cleanup and expiration handling
- **Share Schema**: Structured data model supporting both text and file shares
- **Cleanup Process**: Background interval process to remove expired content

## Data Flow

1. **Content Creation**: User inputs text or uploads files through the home page interface
2. **Share Generation**: Server creates unique share ID (8-character nanoid) and stores content
3. **URL Generation**: Local IP address combined with share ID creates accessible URL
4. **Content Access**: Other devices access content via generated URL on same network
5. **Auto-cleanup**: Background process removes expired shares every minute

### API Endpoints
- `GET /api/network` - Returns local IP address and port information
- `POST /api/shares` - Creates new text shares
- `POST /api/shares/upload` - Handles file uploads
- `GET /api/shares/:id` - Retrieves specific share content
- `GET /api/shares/:id/download` - Downloads shared files
- `DELETE /api/shares/:id` - Removes specific shares

## External Dependencies

### Frontend Dependencies
- **React Ecosystem**: React 18+ with TypeScript and modern hooks
- **UI Framework**: Radix UI primitives for accessible components
- **Styling**: TailwindCSS with CSS variables for theming
- **HTTP Client**: Built-in fetch API with TanStack React Query wrapper
- **QR Generation**: qrcode library for generating QR codes
- **File Handling**: react-dropzone for drag-and-drop functionality

### Backend Dependencies
- **Server Framework**: Express.js with TypeScript support
- **File Processing**: Multer for multipart form handling
- **Database ORM**: Drizzle ORM (configured for future PostgreSQL integration)
- **Utilities**: nanoid for unique ID generation, OS module for network detection

### Development Tools
- **Build Tool**: Vite with React plugin and runtime error overlay
- **Code Quality**: TypeScript with strict configuration
- **Styling**: PostCSS with TailwindCSS and Autoprefixer

## Deployment Strategy

### Development Environment
- **Hot Reload**: Vite development server with HMR for frontend
- **API Server**: Express server with tsx for TypeScript execution
- **File Serving**: Static file serving for uploaded content
- **Network Access**: Automatic local IP detection for same-network device access

### Production Build
- **Frontend**: Vite builds optimized React bundle to `dist/public`
- **Backend**: esbuild compiles TypeScript server code to `dist/index.js`
- **File Storage**: Uploads directory for temporary file storage
- **Process Management**: Single Node.js process serving both API and static files

### Network Configuration
- **Local Network Only**: Designed for Wi-Fi LAN access without internet dependency
- **Port Configuration**: Configurable port (default 5000) with automatic IP detection
- **CORS Handling**: Configured for local network cross-origin requests
- **File Access**: Direct file serving through Express static middleware

The application prioritizes simplicity, speed, and privacy by keeping all data local to the network and implementing automatic cleanup to prevent storage accumulation.