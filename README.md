# Sales Dashboard CRM

A full-stack CRM application with a React frontend and Flask backend for visualizing sales data from CSV files.

## Features

- User authentication with JWT tokens
- CSV file upload and validation
- Interactive sales dashboard with charts
- Filtering and grouping of sales data
- Data export functionality
- Responsive design for all devices

## Project Structure

```
├── backend/               # Flask backend
│   ├── app.py            # Main application entry point
│   ├── auth.py           # Authentication routes and logic
│   ├── data.py           # Data processing and API routes
│   ├── data/             # Directory for storing uploaded data
│   └── requirements.txt  # Python dependencies
│
├── frontend/             # React frontend
│   ├── public/           # Static files
│   ├── src/              # Source code
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Page components
│   │   ├── utils/        # Utility functions
│   │   ├── App.jsx       # Main application component
│   │   └── main.jsx      # Entry point
│   ├── package.json      # Node.js dependencies
│   └── vite.config.js    # Vite configuration
│
└── sample_data.csv       # Sample data for testing
```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Create and activate a virtual environment:
   ```
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

4. Run the Flask application:
   ```
   python app.py
   ```
   The backend will be available at http://localhost:5000

### Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm run dev
   ```
   The frontend will be available at http://localhost:5173

## Usage

1. Login using the demo credentials:
   - Username: `admin`, Password: `password123`
   - Username: `user`, Password: `user123`

2. Upload a CSV file with sales data (must include Product and Sales columns)

3. View and interact with the dashboard:
   - Filter by month, product, or category
   - Group data by different fields
   - View statistics and charts
   - Download filtered data as CSV

## CSV Format

The application expects CSV files with the following format:

```
Month,Product,Category,Sales,Quantity
January,Laptop,Electronics,1200,5
January,Smartphone,Electronics,800,10
...
```

At minimum, the CSV must include `Product` and `Sales` columns. Including `Month` and `Category` columns enables additional filtering options.

## Technologies Used

### Backend
- Flask (Python web framework)
- Flask-JWT-Extended (Authentication)
- Flask-CORS (Cross-Origin Resource Sharing)
- Pandas (Data processing)

### Frontend
- React (UI library)
- React Router (Navigation)
- Material-UI (Component library)
- Chart.js (Data visualization)
- Axios (API requests)