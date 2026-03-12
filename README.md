# Document Simplifier & Explainer

A B2C web application that allows users to upload documents and receive AI-powered explanations with risk highlights and key points.

## Features

- **Document Upload**: PDF, DOCX, TXT support (up to 10MB)
- **AI Analysis**: Powered by OpenAI GPT-4
- **Multiple Auth Options**: Email + Password, Email + OTP, Google OAuth
- **Payment Integration**: Razorpay for pay-per-document pricing
- **Multi-language**: English and Hindi explanations
- **Document History**: View past analyses

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- React 18
- TypeScript
- CSS Modules

### Backend
- Node.js + Express
- SQLite (better-sqlite3)
- JWT Authentication
- OpenAI API
- Razorpay SDK

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Backend Setup

```bash
cd backend
npm install

# Copy environment file and configure
cp .env.example .env
# Edit .env with your API keys

# Start development server
npm run dev
```

Backend runs on http://localhost:3001

### Frontend Setup

```bash
cd frontend
npm install

# Start development server
npm run dev
```

Frontend runs on http://localhost:3000

## Environment Variables

### Backend (.env)
```
# Required
JWT_SECRET=your-secret-key
OPENAI_API_KEY=your-openai-key
RAZORPAY_KEY_ID=your-razorpay-key
RAZORPAY_KEY_SECRET=your-razorpay-secret

# Optional (for OTP emails in production)
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email
SMTP_PASS=your-app-password

# Optional (for Google login)
GOOGLE_CLIENT_ID=your-google-client-id
```

### Frontend (.env.local)
```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register with email + password |
| POST | /api/auth/login | Login with email + password |
| POST | /api/auth/request-otp | Request OTP |
| POST | /api/auth/verify-otp | Verify OTP and login |
| POST | /api/auth/google | Google OAuth login |
| POST | /api/upload | Upload document |
| POST | /api/payment/create | Create payment order |
| POST | /api/payment/verify | Verify payment |
| POST | /api/analyze/:id | Start AI analysis |
| GET | /api/result/:id | Get analysis result |
| GET | /api/history | Get document history |

## Project Structure

```
document-simplifier/
├── frontend/
│   └── src/
│       ├── app/           # Next.js pages
│       ├── components/    # React components
│       ├── context/       # Auth context
│       ├── lib/           # API client
│       └── styles/        # Global CSS
│
└── backend/
    └── src/
        ├── config/        # Environment config
        ├── db/            # SQLite database
        ├── middleware/    # Auth middleware
        ├── routes/        # API routes
        └── services/      # Business logic
            ├── ai/        # OpenAI integration
            ├── auth/      # Authentication
            ├── document/  # Document management
            ├── extraction/# PDF/DOCX parsing
            └── payment/   # Razorpay integration
```

## License

MIT
# Console
# Console
