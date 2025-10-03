# Custom Wallet Connect Backend

WebSocket relay server and API for custom wallet connect SDK.

## Features

- WebSocket relay for real-time communication
- Session management and persistence
- Message routing and validation
- Rate limiting and security
- MongoDB integration
- Redis caching

## Setup

1. Install dependencies: `npm install`
2. Configure environment: `cp .env.example .env`
3. Start development server: `npm run dev`

## API Endpoints

- `POST /api/sessions` - Create new session
- `GET /api/sessions/:id` - Get session details
- `DELETE /api/sessions/:id` - End session
- `WebSocket /ws` - Real-time messaging

## Documentation

See [API Documentation](../docs/api.md) for complete reference.
