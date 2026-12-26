# LogicTrade: DLD Projects and Parts Marketplace
 
LogicTrade is an OLX-style campus marketplace where university students buy and sell Digital Logic Design (DLD) hardware projects and parts. Sellers post a listing, and buyers contact them directly on WhatsApp.
 
## Why LogicTrade
 
DLD courses need breadboards, ICs and working hardware. After the semester, much of it sits unused. LogicTrade helps those parts and projects reach the next batch of students.
 
## Features
 
**For buyers**
- Browse listings with photos, price in PKR, description and component list
- Search listings by title
- See whether an item is available or sold, and whether the price is negotiable
- Message the seller on WhatsApp
 
**For sellers**
- Sign in with Google
- Post, edit and delete listings with multiple images
- Manage everything from "My Listings" and mark items as sold
 
**Featured listings**
- Sellers can request promotion by email: 7 days for Rs. 100 or 30 days for Rs. 200
- Featured items appear first in the feed
 
**Admin and interface**
- Password-protected admin dashboard for managing listings, with JSON backup export
- Switchable colour themes
 
## Tech stack
 
| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Styling and build | Tailwind CSS, Vite |
| Authentication | Firebase Authentication (Google) |
| Database | Cloud Firestore |
| Images | ImgBB, with Firebase Storage fallback |
 
## Run locally
 
You need Node.js installed.
 
```bash
git clone https://github.com/moizcoder01/LogicTrade.git
cd LogicTrade
npm install
cp .env.example .env
npm run dev
```
 
Open http://localhost:3000. Set your own `VITE_ADMIN_SECRET_KEY` and `VITE_IMGBB_API_KEY` in `.env`. To use your own Firebase project, replace `firebase-applet-config.json`.
 
## Project structure
 
```
src/
├── components/   listing cards, detail view, post and promote forms, admin dashboard
├── context/      theme handling
├── utils/        admin authentication, image upload
├── firebase.ts   Firebase setup
└── types.ts      data models
```
 
## Team
 
A two-person project, co-built by Hafiz Muhammad Moiz Khan ([@moizcoder01](https://github.com/moizcoder01)).
 
