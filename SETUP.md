# Setup Guide - Video Streaming Backend

## Prerequisites

Before you start, make sure you have:
- Node.js v16 or higher
- PostgreSQL v12 or higher
- npm or yarn package manager

## Step 1: Install Dependencies

```bash
npm install
```

This will install all required packages:
- **express**: Web framework
- **postgres**: PostgreSQL driver
- **jsonwebtoken**: JWT authentication
- **bcryptjs**: Password hashing
- **dotenv**: Environment variable management
- **axios**: HTTP client for proxying videos

## Step 2: Setup Database

### On Windows (with PostgreSQL installed):

1. **Create the database**:
```bash
createdb video_streamer
```

Or using pgAdmin GUI:
- Right-click "Databases" → Create → Database
- Name: `video_streamer`

2. **Get your PostgreSQL credentials**:
- Default user: `postgres`
- Your password: (what you set during PostgreSQL installation)

### On macOS:

```bash
brew install postgresql
brew services start postgresql
createdb video_streamer
```

### On Linux:

```bash
sudo apt-get install postgresql postgresql-contrib
sudo -u postgres createdb video_streamer
```

## Step 3: Configure Environment Variables

1. **Copy the template**:
```bash
cp .env.example .env
```

2. **Edit `.env` with your PostgreSQL credentials**:
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=video_streamer
DB_USER=postgres
DB_PASSWORD=your_actual_postgres_password
JWT_SECRET=change_this_to_a_random_secret_key_in_production
NODE_ENV=development
```

## Step 4: Start the Server

### Development (with auto-reload):
```bash
npm run dev
```

### Production:
```bash
npm start
```

You should see:
```
✓ Database initialized
✓ Server running on port 3000
✓ Environment: development
```

## Step 5: Test the API

### Quick Test - Health Check
```bash
curl http://localhost:3000/health
```

### Full API Test Script

Make the test script executable:
```bash
chmod +x test-api.sh
```

Run all tests:
```bash
./test-api.sh
```

### Manual Testing with cURL

**1. Register a User**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "username": "john"
  }'
```

Response:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "username": "john"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**2. Add a Video Link**
```bash
curl -X POST http://localhost:3000/api/videos \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Big Buck Bunny",
    "videoUrl": "https://commondatastorage.googleapis.com/gtv-videos-library/sample/BigBuckBunny.mp4",
    "description": "A test video from Google"
  }'
```

**3. Stream the Video**
```bash
curl -X GET http://localhost:3000/api/videos/1/stream \
  -o downloaded_video.mp4
```

**4. Stream with Range (Seeking)**
```bash
# Get first 5MB only
curl -X GET http://localhost:3000/api/videos/1/stream \
  -H "Range: bytes=0-5242880" \
  -o video_chunk.mp4
```

## Using with Postman

1. **Import the API collection** (optional):
   - Create a new collection in Postman
   - Set base URL: `http://localhost:3000/api`

2. **Sample Requests**:

**POST /auth/register**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "username": "testuser"
}
```

**POST /auth/login**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**POST /videos (add video)**
```json
{
  "title": "My Video",
  "videoUrl": "https://example.com/video.mp4",
  "description": "Video description"
}
```

Headers:
```
Authorization: Bearer <token_from_login>
```

## Troubleshooting

### Error: "Cannot find module 'express'"
Solution: Run `npm install`

### Error: "connect ECONNREFUSED 127.0.0.1:5432"
Solution: 
- PostgreSQL is not running
- On Windows: Start PostgreSQL service
- On macOS: `brew services start postgresql`
- On Linux: `sudo systemctl start postgresql`

### Error: "Database video_streamer does not exist"
Solution: 
```bash
createdb video_streamer
```

### Error: "Protocol "https:" not supported"
Solution: Make sure you're using the correct video URL that is publicly accessible

### JWT Token expired
Solution: Get a new token by logging in again

## Database Initialization

The database tables are created automatically when the server starts:

1. **users** - Stores user account information
2. **videos** - Stores video metadata and URLs
3. **watch_history** - Tracks what videos each user has watched

## File Structure

```
.
├── server.js                 # Main server entry point
├── .env                      # Environment variables (YOUR PASSWORD HERE)
├── .env.example              # Template for .env
├── package.json              # Dependencies and scripts
├── README.md                 # Full documentation
├── SETUP.md                  # This file
├── test-api.sh              # API test script
│
├── config/
│   ├── db.js                # Database connection config
│   └── constants.js         # Error messages and status codes
│
├── models/                  # Database models
│   └── index.js
│
├── controllers/             # Business logic
│   ├── authController.js    # User auth logic
│   └── videoController.js   # Video streaming logic
│
├── routes/                  # API routes
│   ├── authRoutes.js        # Auth endpoints
│   └── videoRoutes.js       # Video endpoints
│
├── middleware/              # Express middleware
│   ├── auth.js             # JWT verification
│   └── errorHandler.js     # Error handling
│
└── utils/                   # Utility functions
    ├── jwt.js              # JWT token management
    ├── password.js         # Password hashing
    └── videoValidator.js   # Video validation
```

## Next Steps

1. Read [README.md](./README.md) for complete API documentation
2. Test all endpoints using the provided test script
3. Integrate with your frontend application
4. Configure environment variables for production
5. Deploy to your hosting platform

## Production Deployment

Before deploying to production:

1. **Change JWT_SECRET** to a long random string
2. **Set NODE_ENV=production**
3. **Use environment-specific databases**
4. **Enable HTTPS** (use SSL/TLS reverse proxy)
5. **Configure CORS** properly for your domain
6. **Add rate limiting** middleware
7. **Enable database backups**
8. **Monitor server logs**
9. **Use strong PostgreSQL passwords**
10. **Enable HTTPS for video sources**

## Support

For issues or questions, check:
- [README.md](./README.md) - Full documentation
- Database logs: `psql video_streamer`
- Server logs in console
- Environment variables in `.env`

Happy streaming! 🎬
