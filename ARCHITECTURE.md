# Architecture & Design

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT APPLICATION                    │
│                  (Web/Mobile/Desktop App)                    │
└────────────┬────────────────────────────────────────────────┘
             │ HTTP/HTTPS Requests
             ▼
┌─────────────────────────────────────────────────────────────┐
│                     EXPRESS.JS SERVER                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │            ROUTES LAYER                             │   │
│  │  /api/auth/register    /api/videos                 │   │
│  │  /api/auth/login       /api/videos/:id             │   │
│  │  /api/auth/profile     /api/videos/:id/stream      │   │
│  └─────────────────────────────────────────────────────┘   │
│                         ▲                                    │
│                         │                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         MIDDLEWARE LAYER                            │   │
│  │  Authentication (JWT)                              │   │
│  │  Error Handling                                    │   │
│  │  CORS                                              │   │
│  │  Body Parser                                       │   │
│  └─────────────────────────────────────────────────────┘   │
│                         ▲                                    │
│                         │                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         CONTROLLER LAYER                            │   │
│  │  authController.js (register, login, profile)      │   │
│  │  videoController.js (upload, stream, delete)       │   │
│  └─────────────────────────────────────────────────────┘   │
│                         ▲                                    │
│                         │                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         UTILITY LAYER                               │   │
│  │  jwt.js - Token generation/verification            │   │
│  │  password.js - Hashing/comparison                  │   │
│  │  videoValidator.js - URL validation & streaming    │   │
│  └─────────────────────────────────────────────────────┘   │
│                         ▲                                    │
│                         │                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         MODEL LAYER                                 │   │
│  │  User Model (CRUD operations)                      │   │
│  │  Video Model (CRUD operations)                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                         ▲                                    │
│                         │ SQL Queries                       │
└─────────────────────────┼────────────────────────────────────┘
                          │
                          ▼
          ┌────────────────────────────────┐
          │    PostgreSQL Database         │
          ├────────────────────────────────┤
          │ Tables:                        │
          │ - users                        │
          │ - videos                       │
          │ - watch_history                │
          └────────────────────────────────┘


          ┌────────────────────────────────┐
          │   External Video Sources        │
          │  (CDN, Servers, Cloud)         │
          │   HTTP/HTTPS Downloads         │
          └────────────────────────────────┘
                    (Proxied via Stream)
```

## Data Flow Diagram

### Authentication Flow
```
Client                          Server                      Database
  │                               │                            │
  ├─Register/Login Request───────►│                            │
  │                               ├─Check Email─────────────────►│
  │                               │◄─User Data/Not Found────────┤
  │                               │                            │
  │                      [Hash Password]                       │
  │                               │                            │
  │                               ├─Insert/Compare User───────►│
  │                               │◄─User Saved/Verified───────┤
  │                               │                            │
  │                    [Generate JWT Token]                    │
  │                               │                            │
  │◄──────Response + Token────────┤                            │
  │                               │                            │
```

### Video Streaming Flow
```
Client                          Server                  External Video Source
  │                               │                            │
  ├─Stream Request────────────────►│                            │
  │                               ├─Validate Video URL────────►│
  │                               │◄─Headers (size, type)──────┤
  │                               │                            │
  │                               ├─Add Watch History─────────►│
  │            [Proxy Stream]       │                            │
  │◄───────────Video Chunk────────┤◄─Download Chunk───────────┤
  │                               │                            │
  │                    [Repeat for Range Requests]             │
  │                               │                            │
```

## MVC Pattern Implementation

```
REQUEST FLOW:
Client Request
    ↓
Routes (routes/)
    ├─ Defines endpoint paths
    ├─ Maps to controllers
    ├─ Applies middleware
    ↓
Middleware (middleware/)
    ├─ Authentication (verify JWT)
    ├─ Error handling
    ├─ CORS handling
    ↓
Controllers (controllers/)
    ├─ Receives request
    ├─ Validates input
    ├─ Calls models for data operations
    ├─ Calls utilities for business logic
    ↓
Models (models/)
    ├─ Performs database operations
    ├─ Returns data to controller
    ↓
Utilities (utils/)
    ├─ JWT token operations
    ├─ Password hashing
    ├─ Video validation & streaming
    ↓
Response to Client
```

## Video Streaming Process

### Without Range Request (Full File)
```
1. Client requests: GET /api/videos/1/stream
2. Server fetches video metadata from DB
3. Server makes HEAD request to video URL to get size/type
4. Server validates it's a video file
5. Server makes GET request to video URL
6. Server sets response headers:
   - Content-Type: video/mp4
   - Content-Length: [file size]
   - Accept-Ranges: bytes (for seeking)
7. Server pipes video stream to client
8. Client receives full video stream
```

### With Range Request (Seeking)
```
1. Client requests: GET /api/videos/1/stream
   Header: Range: bytes=1048576-5242880
2. Server fetches video metadata from DB
3. Server gets video size from source
4. Server validates range (start < end < total_size)
5. Server makes GET request with Range header:
   Range: bytes=1048576-5242880
6. Server responds with:
   - Status: 206 (Partial Content)
   - Content-Type: video/mp4
   - Content-Length: [chunk size]
   - Content-Range: bytes 1048576-5242880/[total]
7. Server pipes only requested chunk to client
8. Client receives video chunk for seeking
```

## Database Schema

```sql
users
├── id (PRIMARY KEY)
├── email (UNIQUE)
├── password (hashed)
├── username
├── created_at
└── updated_at

videos
├── id (PRIMARY KEY)
├── user_id (FOREIGN KEY → users.id)
├── title
├── video_url
├── thumbnail_url
├── description
├── duration
├── view_count
├── created_at
└── updated_at

watch_history
├── id (PRIMARY KEY)
├── user_id (FOREIGN KEY → users.id)
├── video_id (FOREIGN KEY → videos.id)
├── watched_at
└── UNIQUE(user_id, video_id)
```

## Error Handling Strategy

```
┌─────────────────────┐
│  Error Occurs       │
└──────────┬──────────┘
           ▼
┌─────────────────────┐
│  Caught in Try/Catch│
└──────────┬──────────┘
           ▼
┌─────────────────────────────────────┐
│  Determine Error Type:              │
│  - Validation Error (400)           │
│  - Authentication Error (401)       │
│  - Authorization Error (403)        │
│  - Not Found Error (404)            │
│  - Server Error (500)               │
└──────────┬──────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Pass to Error Handler Middleware   │
└──────────┬──────────────────────────┘
           ▼
┌─────────────────────────────────────┐
│  Format Error Response:             │
│  {                                  │
│    success: false,                  │
│    message: "Error description",    │
│    stack: (dev only)                │
│  }                                  │
└──────────┬──────────────────────────┘
           ▼
┌─────────────────────┐
│  Send to Client     │
└─────────────────────┘
```

## Security Layers

```
Request Flow Security:
  ↓
1. CORS Validation - Check origin
  ↓
2. Input Validation - Validate request body/params
  ↓
3. Authentication - Verify JWT token
  ↓
4. Authorization - Check user permissions
  ↓
5. URL Validation - Verify video URL is valid
  ↓
6. Content Type Validation - Ensure it's a video
  ↓
7. Rate Limiting - (Optional) Prevent abuse
  ↓
8. Encrypted Response - HTTPS/SSL
```

## Deployment Architecture

```
┌──────────────┐
│  User Device │
│ (Browser)    │
└──────┬───────┘
       │ HTTPS
       ▼
┌──────────────────────┐
│   Reverse Proxy      │
│  (Nginx/Apache)      │
│  - SSL/TLS           │
│  - Load Balancing    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  Node.js Cluster     │
│  - Process 1         │
│  - Process 2         │
│  - Process N         │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  PostgreSQL DB       │
│  - Main             │
│  - Backup/Replica    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  Video Sources       │
│  (CDNs/Servers)      │
└──────────────────────┘
```

## Performance Considerations

1. **Streaming**: Direct proxy - no disk I/O
2. **Range Requests**: Enables seeking without full download
3. **Database**: Indexed queries on user_id, video_id
4. **Caching**: HTTP cache headers for videos
5. **Concurrency**: Non-blocking I/O with Node.js
6. **Memory**: Stream-based, not loading full files into memory

## Scalability Options

1. **Horizontal Scaling**: Multiple server instances + load balancer
2. **Database**: PostgreSQL replication for read scaling
3. **Caching**: Redis for session/token caching
4. **CDN**: Cache videos at edge locations
5. **Message Queue**: Use for async operations
6. **Microservices**: Separate auth, video, analytics services
