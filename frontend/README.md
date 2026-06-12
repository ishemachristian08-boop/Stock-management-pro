# Stock Management Pro - Frontend

A modern, production-ready frontend for the Stock Management System built with Vite + React + Tailwind CSS.

## Features

- Modern SaaS dashboard design
- Dark/Light mode support
- Responsive layout
- Authentication (Login/Register)
- Dashboard with analytics
- Products management (CRUD)
- Categories management
- Suppliers management
- Inventory management (Stock In/Out/History)
- Analytics with charts
- Notifications
- Settings

## Tech Stack

- React 18
- Vite
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- Recharts
- React Hot Toast
- Lucide React Icons

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open http://localhost:3001 in your browser

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Layout.jsx
│   │   ├── Navbar.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StockIn.jsx
│   │   ├── StockOut.jsx
│   │   └── InventoryHistory.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ThemeContext.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Products.jsx
│   │   ├── Categories.jsx
│   │   ├── Suppliers.jsx
│   │   ├── Inventory.jsx
│   │   ├── Analytics.jsx
│   │   ├── Notifications.jsx
│   │   └── Settings.jsx
│   ├── services/
│   │   └── api.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## API Integration

The frontend connects to the backend API at `http://localhost:5000/api` by default. You can change this in the `.env` file.

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
