# ReMatter AI - Machine Control Interface

A Next.js application with Clerk authentication for controlling ReMatter machines.

## Getting Started

### Prerequisites
- Node.js 18+ installed
- A Clerk account (free at https://clerk.com)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up Clerk:
   - Go to https://dashboard.clerk.com
   - Create a new application
   - Copy your Publishable Key and Secret Key
   - Open `.env.local` and replace the placeholder values:
     ```
     NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
     CLERK_SECRET_KEY=sk_test_your_key_here
     ```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### Features

- 🔐 **Secure Authentication** - Powered by Clerk
- 🎨 **Custom Branding** - ReMatter color scheme (Orange #e47d3c, Green #305a5a)
- 🎛️ **Machine Controls** - Mock interface with 9 control buttons:
  - Power Control
  - Temperature Monitor
  - Speed Control
  - Material Input
  - Pressure Control
  - Emergency Stop
  - Maintenance Mode
  - Output Monitor
  - Cycle Control

### Project Structure

```
ReMatterAI/
├── src/
│   ├── app/
│   │   ├── (auth)/          # Authentication pages
│   │   │   ├── sign-in/
│   │   │   └── sign-up/
│   │   ├── layout.tsx       # Root layout with ClerkProvider
│   │   ├── page.tsx         # Home page (machine controls)
│   │   └── globals.css      # Global styles
│   └── middleware.ts        # Clerk auth middleware
├── .env.local              # Environment variables
└── package.json
```

### Color Scheme

- **Primary Orange**: #e47d3c
- **Primary Green**: #305a5a  
- **White**: #ffffff

### Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Authentication**: Clerk
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Development

Run the development server:
```bash
npm run dev
```

Build for production:
```bash
npm run build
npm start
```

## Notes

- The application uses Clerk's authentication middleware to protect routes
- Users must sign in to access the machine control panel
- The control buttons are currently mock UI elements (no backend logic)
- The app is configured for localhost development