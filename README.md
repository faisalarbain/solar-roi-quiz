# Solar ROI Quiz

An interactive drag-and-drop quiz application for calculating Return on Investment (ROI) for solar panel installations.

## Features

- 🎯 Drag-and-drop interface for building ROI calculations
- 🧮 Equation builder for creating custom calculations
- 🤖 AI-powered scenario generation using Groq API
- ✨ Confetti celebration on correct answers
- 📱 Responsive design with Tailwind CSS

## Getting Started

### Prerequisites

- Node.js 18+ 
- Yarn or npm
- A Groq API key (get one at [console.groq.com](https://console.groq.com/keys))

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd solar-roi-quiz
```

2. Install dependencies:
```bash
yarn install
# or
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Add your Groq API key to `.env.local`:
```env
NEXT_PUBLIC_GROQ_API_KEY=your_actual_api_key_here
```

5. Run the development server:
```bash
yarn dev
# or
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploying to Vercel

### Method 1: Deploy via Vercel CLI

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
vercel
```

3. Follow the prompts and set up your project.

4. Add environment variable:
```bash
vercel env add NEXT_PUBLIC_GROQ_API_KEY
```

### Method 2: Deploy via Vercel Dashboard (Recommended)

1. Push your code to GitHub/GitLab/Bitbucket

2. Go to [vercel.com](https://vercel.com) and sign in

3. Click "Add New Project"

4. Import your repository

5. Configure your project:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: ./
   - **Build Command**: `yarn build` (auto-detected)
   - **Output Directory**: .next (auto-detected)

6. **Add Environment Variable**:
   - Click "Environment Variables"
   - Add:
     - **Name**: `NEXT_PUBLIC_GROQ_API_KEY`
     - **Value**: Your Groq API key
     - **Environment**: Production, Preview, Development (select all)

7. Click "Deploy"

### Adding Environment Variables to Existing Vercel Project

1. Go to your project in Vercel Dashboard

2. Navigate to **Settings** → **Environment Variables**

3. Add new variable:
   - **Key**: `NEXT_PUBLIC_GROQ_API_KEY`
   - **Value**: Your Groq API key
   - **Environments**: Select Production, Preview, and Development

4. Redeploy your project for changes to take effect:
   - Go to **Deployments** tab
   - Click the three dots menu on latest deployment
   - Select "Redeploy"

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_GROQ_API_KEY` | Your Groq API key for AI scenario generation | Yes |

## Tech Stack

- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **AI**: Groq API (LLaMA 3.3 70B)
- **Animations**: canvas-confetti

## How to Play

1. Read the scenario provided
2. Drag tiles or create equations using the Equation Maker
3. Drop values into the three pots:
   - **Sell/Rent**: Total returns/income
   - **Expenses/Fees**: All costs and fees
   - **Price/Initial Investment**: Initial investment amount
4. Click "Check answer" to see if you got it right!
5. Use "Undo" to remove the last drop
6. Click "Generate!" to create new scenarios with AI

## License

MIT
