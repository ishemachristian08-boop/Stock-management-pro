# Stock Management Pro - Project Description

## Overview

Stock Management Pro is a modern, full-stack inventory management system designed for businesses to efficiently track products, suppliers, inventory movements, and sales. The application provides a clean, professional dashboard interface with real-time analytics and comprehensive CRUD operations.

---

## Architecture

### Backend (Node.js + Express + MongoDB)
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** JWT (JSON Web Tokens)
- **Password Hashing:** bcryptjs
- **API Style:** RESTful

### Frontend (React + Vite + Tailwind CSS)
- **Framework:** React 18
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Routing:** React Router v6
- **State Management:** React Context API
- **HTTP Client:** Axios
- **Animations:** Framer Motion
- **Charts:** Recharts
- **Icons:** Lucide React
- **Notifications:** React Hot Toast

---

## Project Structure

```
Stock management pro/
├── server.js                 # Express server entry point
├── package.json              # Backend dependencies
├── config/
│   └── db.js                 # MongoDB connection
├── middleware/
│   └── auth.js               # JWT authentication middleware
├── models/
│   ├── User.js               # User schema (manager/cashier)
│   ├── Product.js            # Product schema
│   ├── Company.js            # Company/Category schema
│   ├── Supplier.js           # Supplier schema
│   ├── StockIn.js            # Stock In records
│   └── StockOut.js           # Stock Out/Sales records
├── routes/
│   ├── auth.js               # Login, Register, Get User
│   ├── products.js           # Product CRUD
│   ├── companies.js          # Category CRUD
│   ├── suppliers.js          # Supplier CRUD
│   ├── stock.js              # Stock In/Out operations
│   └── reports.js            # Dashboard statistics
└── frontend/
    ├── index.html            # Vite entry HTML
    ├── package.json          # Frontend dependencies
    ├── vite.config.js        # Vite configuration
    ├── tailwind.config.js    # Tailwind configuration
    ├── postcss.config.js     # PostCSS configuration
    ├── .env                  # Environment variables
    └── src/
        ├── main.jsx          # React entry point
        ├── App.jsx           # Main app with routing
        ├── index.css          # Global styles + Tailwind
        ├── context/
        │   ├── AuthContext.jsx   # Authentication state
        │   └── ThemeContext.jsx  # Dark/Light mode
        ├── services/
        │   └── api.js            # Axios API service
        ├── components/
        │   ├── Layout.jsx        # Main layout wrapper
        │   ├── Sidebar.jsx       # Navigation sidebar
        │   ├── Navbar.jsx        # Top navigation bar
        │   ├── StockIn.jsx       # Stock In form
        │   ├── StockOut.jsx      # Stock Out form
        │   └── InventoryHistory.jsx # Transaction history
        └── pages/
            ├── Login.jsx         # Login page
            ├── Register.jsx      # Registration page
            ├── Dashboard.jsx     # Main dashboard
            ├── Products.jsx      # Product management
            ├── Categories.jsx    # Category management
            ├── Suppliers.jsx     # Supplier management
            ├── Inventory.jsx     # Inventory management
            ├── Analytics.jsx     # Analytics & charts
            ├── Notifications.jsx # Notifications center
            └── Settings.jsx      # User settings
```

---

## Features

### Authentication & Authorization
- User registration (Manager/Cashier roles)
- JWT-based login/logout
- Protected routes
- Automatic token refresh
- Session persistence

### Dashboard
- Real-time statistics cards
- Total Products, Companies, Suppliers counts
- Stock value calculation
- Low stock / Out of stock alerts
- Interactive charts (Bar, Line, Area)
- Inventory overview

### Product Management
- Full CRUD operations
- Search and filter products
- Product details: Name, SKU, Category, Supplier, Quantity, Cost Price, Selling Price
- Manufacturing and expiry dates
- Product status tracking

### Category Management
- Create, edit, delete categories
- Category statistics
- Product count per category

### Supplier Management
- Supplier information management
- Contact details, address, status
- Supply date tracking
- Agreement and termination dates

### Inventory Management
- **Stock In:** Record incoming inventory with supplier selection and cost tracking
- **Stock Out:** Record outgoing stock with customer information
- **Inventory History:** Full transaction log with search and date filtering

### Analytics
- Stock status overview (Pie chart)
- Category distribution (Bar chart)
- Top products by value (Area chart)
- Inventory valuation (Bar chart)

### Notifications
- Low stock warnings
- Out of stock alerts
- New supplier updates
- Transaction confirmations

### Settings
- Profile management
- Password change
- Notification preferences
- Dark/Light theme toggle

---

## Technology Stack Details

### Backend
| Technology | Purpose |
|------------|---------|
| Express.js | Web server framework |
| MongoDB | Database |
| Mongoose | MongoDB ODM |
| JWT | Authentication tokens |
| bcryptjs | Password hashing |
| cors | Cross-origin requests |
| dotenv | Environment variables |

### Frontend
| Technology | Purpose |
|------------|---------|
| React 18 | UI library |
| Vite | Build tool & dev server |
| Tailwind CSS | Utility-first CSS |
| React Router v6 | Client-side routing |
| Axios | HTTP client |
| Framer Motion | Animations |
| Recharts | Data visualization |
| Lucide React | Icon library |
| React Hot Toast | Notifications |

---

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/user` - Get current user

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Create product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Companies (Categories)
- `GET /api/companies` - Get all categories
- `POST /api/companies` - Create category
- `PUT /api/companies/:id` - Update category
- `DELETE /api/companies/:id` - Delete category

### Suppliers
- `GET /api/suppliers` - Get all suppliers
- `POST /api/suppliers` - Create supplier
- `PUT /api/suppliers/:id` - Update supplier
- `DELETE /api/suppliers/:id` - Delete supplier

### Stock
- `POST /api/stock/in` - Record stock in
- `GET /api/stock/in` - Get stock in history
- `POST /api/stock/out` - Record stock out
- `GET /api/stock/out` - Get stock out history

### Reports
- `GET /api/reports/dashboard` - Get dashboard statistics

---

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "Stock management pro"
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Configure environment**
   - Create `.env` file in root with:
     ```
     MONGO_URI=mongodb://localhost:27017/sup_info
     JWT_SECRET=your_jwt_secret_key
     PORT=5000
     ```

5. **Start MongoDB**
   ```bash
   # Windows
   net start MongoDB
   
   # Or using MongoDB Compass
   ```

6. **Run the backend**
   ```bash
   node server.js
   ```
   Server runs on http://localhost:5000

7. **Run the frontend** (in a new terminal)
   ```bash
   cd frontend
   npm run dev
   ```
   Frontend runs on http://localhost:3001

---

## Design Philosophy

### Visual Design
- **Minimalist Interface:** Clean, uncluttered layout
- **Modern SaaS Aesthetic:** Inspired by Stripe, Linear, Notion
- **Consistent Spacing:** Professional padding and margins
- **Typography:** System fonts for optimal readability
- **Color Palette:** Primary blue (#3b82f6) with neutral grays

### Dark Mode
- Full dark mode support
- Smooth theme transitions
- Proper contrast ratios

### Responsive Design
- Mobile-friendly sidebar
- Adaptive grid layouts
- Touch-friendly interactions

### User Experience
- Smooth animations with Framer Motion
- Loading states and skeletons
- Toast notifications for feedback
- Intuitive navigation
- Quick access to common actions

---

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Protected API routes
- Input validation
- CORS configuration
- XSS protection via React
- Secure HTTP headers

---

## Performance Optimizations

- Vite for fast development and builds
- Code splitting with React Router
- Lazy loading for routes
- Optimized re-renders with React hooks
- Efficient MongoDB queries with indexing
- Image optimization ready

---

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

---

## Future Enhancements

- QR code generation for products
- Barcode scanning support
- PDF report generation
- Excel export functionality
- Advanced filtering and sorting
- Bulk operations
- Email notifications
- Multi-warehouse support
- Role-based access control (RBAC)
- Audit logs

---

## License

ISC

---

## Support

For issues or questions, please check the documentation or create an issue in the repository.
