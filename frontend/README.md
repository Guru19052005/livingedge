# LivingEdge: AI Interior Design Platform

LivingEdge is a full-stack web application that allows users to get AI-powered interior design recommendations. Users can input their room specifications, style preferences, and existing furniture to receive and visualize 2D and 3D design layouts. The platform includes user authentication, a user dashboard, a saved-design system, an order-placing flow, and a complete admin panel for managing orders.

## 🌟 Key Features

* **User Authentication:** Secure user registration and login system with session management (using Flask-Login and Flask-Session).
* **Detailed Design Form:** A comprehensive form for users to input room type, dimensions (length, width, height), preferred style, colors, and a dynamic list of furniture with their specific dimensions.
* **2D Visualization:** A top-down 2D floor plan (SVG) showing the room and furniture layout. Includes **drag-and-drop** functionality to reposition furniture.
* **3D Visualization:** An interactive 3D scene built with **three.js** allowing users to orbit, rotate, and view their room layout from any angle.
* **Design Generation:** The frontend generates three design variations (e.g., Premium, Standard, Budget) based on user inputs, complete with different layouts.
* **User Dashboard:** A personal dashboard for users to view their recent orders and saved designs.
* **Saved Designs:** Users can save, view, update, and delete their favorite design recommendations.
* **Order & Feedback System:**
    * Users can "Place Order" on a design, which logs it in the system.
    * A confirmation and feedback modal appears after ordering.
    * Users can cancel orders that are still in "pending" status from their dashboard.
* **Admin Dashboard:**
    * A secure, admin-only panel (`@admin_required`).
    * View high-level statistics: total requests, total orders, pending orders, and average user rating.
    * View, filter, and search all user orders.
    * Update the status of any order (e.g., from "pending" to "shipped").

## 🛠️ Technology Stack

* **Backend:**
    * **Python**
    * **Flask:** Core web framework.
    * **Flask-Login:** User authentication and session management.
    * **Flask-CORS:** Handling cross-origin requests from the React frontend.
    * **Flask-Bcrypt:** Hashing user passwords.
    * **Flask-Session:** Server-side session handling.
    * **SQLite:** Lightweight database for development and production.

* **Frontend:**
    * **React:** Core UI library.
    * **three.js:** For rendering the interactive 3D visualization.
    * **lucide-react:** For modern, clean icons.
    * **Fetch API:** For communicating with the Flask backend (using `credentials: 'include'` for cookies).

## 🚀 Getting Started

Follow these instructions to get the project running on your local machine.

### Prerequisites

* Python 3.8+ and `pip`
* Node.js 16+ and `npm` (or `yarn`)

### 1. Backend Setup (Flask)

1.  **Clone the repository:**
    ```bash
    git clone [https://github.com/your-username/livingedge.git](https://github.com/your-username/livingedge.git)
    cd livingedge/backend # (Assuming backend files are in a 'backend' folder)
    ```

2.  **Create and activate a virtual environment:**
    * On macOS/Linux:
        ```bash
        python3 -m venv venv
        source venv/bin/activate
        ```
    * On Windows:
        ```bash
        python -m venv venv
        .\venv\Scripts\activate
        ```

3.  **Install Python dependencies:**
    (Ensure you have the `requirements.txt` file from above in this folder).
    ```bash
    pip install -r requirements.txt
    ```

4.  **Run the Flask server:**
    The database (`livingedge.db`) will be automatically initialized and created on the first run.
    ```bash
    flask run
    ```
    The backend server will start on `http://127.0.0.1:5000`.

### 2. Frontend Setup (React)

1.  **Navigate to the frontend directory:**
    ```bash
    cd ../frontend # (Assuming frontend files are in a 'frontend' folder)
    ```

2.  **Install npm dependencies:**
    You will need to install React, `three.js`, and `lucide-react`.
    ```bash
    npm install react react-dom three lucide-react
    ```
    *(Note: This assumes a standard React setup, e.g., created with Vite or Create React App. You may need to install other build tools.)*

3.  **Run the React development server:**
    ```bash
    npm start
    ```
    The frontend will start on `http://localhost:3000` (or another port if specified). You can now open this URL in your browser to use the application.

## Endpoints (API Reference)

The Flask backend provides the following API endpoints.

### Auth
* `POST /api/register`: Register a new user.
* `POST /api/login`: Log in a user and create a session.
* `POST /api/logout`: Log out the current user.
* `GET /api/check-session`: Check if the current user is authenticated.

### User
* `GET /api/user/dashboard`: (Protected) Get data for the user's dashboard (orders, designs).

### Designs & Orders
* `POST /api/submit-design`: (Protected) Logs a new design request (called from the form).
* `POST /api/create-order`: (Protected) Creates a new order from a selected design.
* `POST /api/feedback`: (Protected) Submits user feedback for a recommendation.
* `PUT /api/orders/<int:order_id>/cancel`: (Protected) Cancels a user's own "pending" order.

### Saved Designs
* `GET /api/saved-designs`: (Protected) Get all saved designs for the logged-in user.
* `POST /api/saved-designs`: (Protected) Save a new design.
* `GET /api/saved-designs/<int:design_id>`: (Protected) Get the full data for a single saved design.
* `PUT /api/saved-designs/<int:design_id>`: (Protected) Update a saved design (e.g., with new 2D layout).
* `DELETE /api/saved-designs/<int:design_id>`: (Protected) Delete a saved design.

### Admin
* `GET /api/admin/check-auth`: (Admin) Checks if the user is an admin.
* `GET /api/stats`: (Admin) Get dashboard statistics.
* `GET /api/orders`: (Admin) Get a list of all user orders.
* `PUT /api/orders/<int:order_id>`: (Admin) Update the status of any order.