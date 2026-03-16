# Video Streaming Backend

A real-time video streamer backend that supports streaming direct video links without storing full files on the server. Built with Express.js, PostgreSQL, and JWT authentication following MVC architecture.

## Features

- **Direct Video Streaming**: Stream videos directly from source URLs
- **Range Request Support**: Full seeking/scrubbing support via HTTP range requests
- **User Authentication**: JWT-based authentication system
- **Video Management**: Upload, delete, and manage video links
- **Watch History**: Track user watch history
- **MVC Architecture**: Clean separation of concerns
- **Comprehensive Error Handling**: Structured error responses
- **Content Type Validation**: Validates video URLs before streaming

## Prerequisites

- Node.js v16+
- PostgreSQL 12+

## Installation

1. **Install dependencies**:
```bash
npm install
```

2. **Configure environment variables** - Update `.env`:
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=video_streamer
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_very_secret_jwt_key_change_this
NODE_ENV=development
```

3. **Create PostgreSQL database**:
```bash
createdb video_streamer
```

4. **Start the server**:
```bash
npm run dev  # Development with auto-reload
npm start   # Production
```

The server will initialize the database tables automatically on startup.

## API Endpoints

### Authentication

**Register**
```
POST /api/auth/register
Body: { email, password, username }
Response: { user, token }
```

**Login**
```
POST /api/auth/login
Body: { email, password }
Response: { user, token }
```

**Get Profile** (Protected)
```
GET /api/auth/profile
Headers: { Authorization: "Bearer <token>" }
```

### Videos

**Add Video Link** (Protected)
```
POST /api/videos
Headers: { Authorization: "Bearer <token>" }
Body: { title, videoUrl, description?, thumbnailUrl? }
Response: { video }
```

**Get Video Info**
```
GET /api/videos/:id
Response: { video }
```

**Stream Video**
```
GET /api/videos/:id/stream
Headers: { Range: "bytes=0-1024" } (Optional for seeking)
Response: Video stream with proper headers
```

**Get User Videos** (Protected)
```
GET /api/videos/user/videos?limit=10&offset=0
Headers: { Authorization: "Bearer <token>" }
Response: { videos }
```

**Get Watch History** (Protected)
```
GET /api/videos/user/history?limit=20&offset=0
Headers: { Authorization: "Bearer <token>" }
Response: { history }
```

**Delete Video** (Protected)
```
DELETE /api/videos/:id
Headers: { Authorization: "Bearer <token>" }
```

## Project Structure

```
.
├── config/
│   ├── db.js              # Database connection
│   └── constants.js       # App constants & error messages
├── models/
│   └── index.js           # Database models (User, Video)
├── controllers/
│   ├── authController.js  # Authentication logic
│   └── videoController.js # Video streaming logic
├── routes/
│   ├── authRoutes.js      # Auth endpoints
│   └── videoRoutes.js     # Video streaming endpoints
├── middleware/
│   ├── auth.js            # JWT authentication middleware
│   └── errorHandler.js    # Error handling middleware
├── utils/
│   ├── jwt.js             # JWT utilities
│   ├── password.js        # Password hashing/comparison
│   └── videoValidator.js  # Video URL validation & streaming utilities
├── server.js              # Main server file
├── .env                   # Environment variables
└── package.json           # Dependencies
```

## MVC Architecture

- **Models** (`models/index.js`): Database operations and schema definitions
- **Views** (Controllers): JSON API responses
- **Controllers** (`controllers/`): Business logic and request handling
- **Routes** (`routes/`): API endpoint definitions
- **Middleware**: Cross-cutting concerns (auth, error handling)

## How It Works

### Video Streaming Flow

1. User provides direct video URL (HTTP/HTTPS)
2. Backend validates URL and fetches video headers
3. On stream request, backend proxies the video to client
4. Supports HTTP 206 Partial Content for range requests (seeking)
5. No full file storage - direct proxy from source

### Range Request Support

The server fully supports HTTP range requests for:
- Video seeking/scrubbing
- Pause and resume
- Multiple simultaneous connections

Example:
```
GET /api/videos/1/stream
Range: bytes=0-1048575
Response: 206 Partial Content with video chunk
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common error codes:
- `400`: Invalid request/parameters
- `401`: Authentication required or invalid token
- `403`: Forbidden (permission denied)
- `404`: Resource not found
- `409`: Conflict (e.g., user already exists)
- `500`: Server error

## Security Considerations

1. **JWT Tokens**: 7-day expiration
2. **Password Hashing**: bcryptjs with 10 salt rounds
3. **CORS**: Enabled for all origins (configure as needed)
4. **URL Validation**: Validates video URLs before streaming
5. **Content Type Validation**: Ensures URL points to valid video file

## Testing

Example using curl:

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123","username":"john"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Add video
curl -X POST http://localhost:3000/api/videos \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"My Video","videoUrl":"https://example.com/video.mp4","description":"Test video"}'

# Stream video
curl http://localhost:3000/api/videos/1/stream \
  -H "Range: bytes=0-1048575"
```

## Performance Notes

- Videos are streamed on-demand without storage
- Supports concurrent stream requests
- HTTP caching headers for browser caching
- Efficient database queries with indexing
- Minimal memory footprint (stream proxying)

## Future Enhancements

- Playlist support
- User subscriptions
- Video recommendations
- Analytics/metrics
- Multi-quality streaming
- Transcoding support
- Comment system
- Video search/filtering

## License

ISC
