from flask import Flask, request, jsonify, session
from flask_cors import CORS
import sqlite3
import json
from datetime import datetime
import os
from functools import wraps 

app = Flask(__name__)

# --- CRITICAL: App Configuration for CORS and Sessions ---
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your_super_secret_key_change_in_production')
app.config['SESSION_TYPE'] = 'filesystem'
app.config['SESSION_PERMANENT'] = False
app.config['SESSION_USE_SIGNER'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False
app.config['SESSION_COOKIE_HTTPONLY'] = True

# CORS must be configured BEFORE Session
CORS(app, 
     supports_credentials=True,
     origins=['http://localhost:3000', 'http://127.0.0.1:3000'],
     allow_headers=['Content-Type'],
     methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

DATABASE = 'livingedge.db'
DUMMY_USER_ID = 1 # All operations will use this ID

# --- User/Admin Model/Check SIMPLIFIED ---
def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute("SELECT is_admin FROM users WHERE id = ?", (DUMMY_USER_ID,))
        is_admin = cursor.fetchone()
        conn.close()
        
        if not is_admin:
            return jsonify({"error": "Admin user data missing (re-run init_db)"}), 500
        
        return f(*args, **kwargs)
    return decorated_function

# --- Database Initialization (Keep to ensure tables exist) ---
def init_db():
    """Initialize the database with required tables and ensure a dummy admin exists"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            name TEXT,
            password_hash TEXT NOT NULL,
            phone TEXT,
            is_admin BOOLEAN DEFAULT 0 NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Design requests table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS design_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            room_type TEXT NOT NULL,
            length REAL NOT NULL,
            width REAL NOT NULL,
            height REAL NOT NULL,
            style TEXT NOT NULL,
            color_preferences TEXT,
            budget TEXT NOT NULL,
            furniture_needs TEXT,
            additional_notes TEXT,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # Design recommendations table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS design_recommendations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            request_id INTEGER,
            design_data TEXT,
            confidence_score REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (request_id) REFERENCES design_requests (id)
        )
    ''')
    
    # Orders table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            request_id INTEGER,
            recommendation_id INTEGER,
            status TEXT DEFAULT 'pending',
            total_amount REAL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (request_id) REFERENCES design_requests (id),
            FOREIGN KEY (recommendation_id) REFERENCES design_recommendations (id)
        )
    ''')
    
    # Feedback table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS feedback (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            recommendation_id INTEGER,
            rating INTEGER,
            comments TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (recommendation_id) REFERENCES design_recommendations (id)
        )
    ''')

    # Saved Designs table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS saved_designs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            design_name TEXT,
            design_data TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    ''')
    
    # --- Ensure DUMMY USER/ADMIN exists (ID=1) ---
    cursor.execute("SELECT id FROM users WHERE id = ?", (DUMMY_USER_ID,))
    if cursor.fetchone() is None:
        cursor.execute(
            "INSERT INTO users (id, email, name, password_hash, is_admin) VALUES (?, ?, ?, ?, ?)",
            (DUMMY_USER_ID, 'public_admin@livingedge.com', 'Public Admin', 'dummy_hash_no_bcrypt', 1)
        )

    conn.commit()
    conn.close()
    print("Database initialized successfully!")

# Initialize database on startup
init_db()

@app.route('/')
def home():
    return jsonify({
        "message": "LivingEdge AI Interior Design API (Public Access)",
        "version": "1.0.0",
        "status": "running"
    })

# --- USER DASHBOARD ENDPOINT (RE-ADDED, PUBLIC) ---
@app.route('/api/user/dashboard', methods=['GET'])
def get_user_dashboard():
    try:
        user_id = DUMMY_USER_ID # Use dummy ID
        conn = sqlite3.connect(DATABASE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT o.id, o.status, o.total_amount, o.created_at, dr.room_type, dr.style
            FROM orders o LEFT JOIN design_requests dr ON o.request_id = dr.id
            WHERE o.user_id = ? ORDER BY o.created_at DESC LIMIT 5
        ''', (user_id,))
        orders = [dict(row) for row in cursor.fetchall()]

        cursor.execute('''
            SELECT id, design_name, design_data FROM saved_designs 
            WHERE user_id = ? ORDER BY created_at DESC LIMIT 5
        ''', (user_id,))
        
        saved_designs = []
        for row in cursor.fetchall():
            design_data = json.loads(row['design_data'])
            saved_designs.append({
                'id': row['id'],
                'name': row['design_name'],
                'style': design_data.get('style'),
                'cost': design_data.get('cost'),
            })

        conn.close()
        
        # Return a static user object
        return jsonify({
            "user": {"name": "Public User", "email": "View-only access"},
            "recent_orders": orders,
            "saved_designs": saved_designs
        }), 200
        
    except Exception as e:
        print(f"Dashboard error: {str(e)}")
        return jsonify({"error": str(e)}), 500

# --- DESIGN & ORDER ENDPOINTS (MODIFIED: Use DUMMY_USER_ID) ---
@app.route('/api/submit-design', methods=['POST'])
def submit_design():
    try:
        data = request.json
        required_fields = ['roomType', 'length', 'width', 'height', 'style', 'budget']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO design_requests 
            (user_id, room_type, length, width, height, style, color_preferences, 
             budget, furniture_needs, additional_notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            DUMMY_USER_ID, # Use dummy ID
            data['roomType'], float(data['length']), float(data['width']), float(data['height']),
            data['style'], json.dumps(data.get('colorPreference', [])), data['budget'],
            json.dumps(data.get('furnitureNeeds', [])), data.get('additionalNotes', '')
        ))
        request_id = cursor.lastrowid
        
        recommendations = generate_design_recommendations(data)
        
        cursor.execute('''
            INSERT INTO design_recommendations 
            (request_id, design_data, confidence_score) VALUES (?, ?, ?)
        ''', (request_id, json.dumps(recommendations), 0.85))
        recommendation_id = cursor.lastrowid
        
        conn.commit()
        conn.close()
        
        return jsonify({
            "success": True,
            "message": "Request logged",
            "request_id": request_id,
            "recommendation_id": recommendation_id
        }), 201
    except Exception as e:
        print(f"Submit design error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/create-order', methods=['POST'])
def create_order():
    try:
        print(f"Creating order for DUMMY user: {DUMMY_USER_ID}")
        data = request.json
        design_data = data.get('design')
        form_data = data.get('form')
        
        if not design_data or not form_data:
            return jsonify({"error": "Missing design or form data"}), 400

        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO design_requests 
            (user_id, room_type, length, width, height, style, budget, furniture_needs)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            DUMMY_USER_ID, # Use dummy ID
            form_data.get('roomType', 'N/A'),
            form_data.get('length', 0),
            form_data.get('width', 0),
            form_data.get('height', 0),
            form_data.get('style', 'N/A'),
            form_data.get('budget', 'N/A'),
            json.dumps(form_data.get('furnitureNeeds', []))
        ))
        request_id = cursor.lastrowid
        
        cursor.execute('''
            INSERT INTO design_recommendations (request_id, design_data) VALUES (?, ?)
        ''', (request_id, json.dumps(design_data)))
        recommendation_id = cursor.lastrowid

        cost_str = design_data.get('cost', '0').replace('₹', '').replace(',', '')
        try:
            total_amount = float(cost_str)
        except:
            total_amount = 0.0

        cursor.execute('''
            INSERT INTO orders (user_id, request_id, recommendation_id, status, total_amount)
            VALUES (?, ?, ?, 'pending', ?)
        ''', (DUMMY_USER_ID, request_id, recommendation_id, total_amount)) # Use dummy ID
        
        order_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        print(f"Order created successfully: {order_id}")
        
        return jsonify({
            "success": True,
            "message": "Order created successfully!",
            "order_id": order_id,
            "recommendation_id": recommendation_id
        }), 201
    except Exception as e:
        print(f"Create order error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/feedback', methods=['POST'])
def submit_feedback():
    try:
        data = request.json
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute(
            'INSERT INTO feedback (user_id, recommendation_id, rating, comments) VALUES (?, ?, ?, ?)',
            (DUMMY_USER_ID, data.get('recommendation_id'), data.get('rating'), data.get('comments')) # Use dummy ID
        )
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Feedback submitted"}), 201
    except Exception as e:
        print(f"Feedback error: {str(e)}")
        return jsonify({"error": str(e)}), 500

# --- SAVED DESIGNS ENDPOINTS (MODIFIED: Use DUMMY_USER_ID and simplified checks) ---
@app.route('/api/saved-designs', methods=['GET'])
def get_saved_designs():
    try:
        print(f"Fetching saved designs for DUMMY user: {DUMMY_USER_ID}")
        user_id = DUMMY_USER_ID # Use dummy ID
        conn = sqlite3.connect(DATABASE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute(
            'SELECT id, design_name, design_data FROM saved_designs WHERE user_id = ? ORDER BY created_at DESC',
            (user_id,)
        )
        
        designs = []
        for row in cursor.fetchall():
            design_data = json.loads(row['design_data'])
            designs.append({
                'id': row['id'],
                'name': row['design_name'],
                'style': design_data.get('style'),
                'cost': design_data.get('cost'),
            })
        
        conn.close()
        print(f"Found {len(designs)} saved designs")
        return jsonify({"saved_designs": designs}), 200
    except Exception as e:
        print(f"Get saved designs error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/saved-designs', methods=['POST'])
def save_design():
    try:
        print(f"Saving design for DUMMY user: {DUMMY_USER_ID}")
        data = request.json
        design_to_save = data.get('design')
        
        if not design_to_save:
            return jsonify({"error": "Missing design data"}), 400

        user_id = DUMMY_USER_ID # Use dummy ID
        design_name = design_to_save.get('name', 'Untitled Design')
        design_data_json = json.dumps(design_to_save)

        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO saved_designs (user_id, design_name, design_data)
            VALUES (?, ?, ?)
        ''', (user_id, design_name, design_data_json))
        
        design_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        print(f"Design saved successfully: {design_id}")
        return jsonify({"success": True, "message": "Design saved!", "design_id": design_id}), 201
        
    except Exception as e:
        print(f"Save design error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/saved-designs/<int:design_id>', methods=['GET'])
def get_saved_design_details(design_id):
    try:
        print(f"Fetching design {design_id} for DUMMY user: {DUMMY_USER_ID}")
        user_id = DUMMY_USER_ID # Use dummy ID
        conn = sqlite3.connect(DATABASE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute(
            'SELECT design_name, design_data FROM saved_designs WHERE id = ? AND user_id = ?',
            (design_id, user_id)
        )
        
        row = cursor.fetchone()
        conn.close()
        
        if row:
            design_data = json.loads(row['design_data'])
            return jsonify(design_data), 200
        else:
            return jsonify({"error": "Design not found or access denied"}), 404
            
    except Exception as e:
        print(f"Get design details error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/saved-designs/<int:design_id>', methods=['PUT'])
def update_saved_design(design_id):
    try:
        data = request.json
        design_to_update = data.get('design')
        
        if not design_to_update:
            return jsonify({"error": "Missing design data"}), 400

        user_id = DUMMY_USER_ID # Use dummy ID
        design_name = design_to_update.get('name', 'Untitled Design')
        design_data_json = json.dumps(design_to_update)

        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        
        cursor.execute('''
            UPDATE saved_designs 
            SET design_name = ?, design_data = ?
            WHERE id = ? AND user_id = ?
        ''', (design_name, design_data_json, design_id, user_id))
        
        rows_affected = cursor.rowcount
        conn.commit()
        conn.close()
        
        if rows_affected > 0:
            return jsonify({"success": True, "message": "Design updated successfully!"}), 200
        else:
            return jsonify({"error": "Design not found or access denied"}), 404
        
    except Exception as e:
        print(f"Update design error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/saved-designs/<int:design_id>', methods=['DELETE'])
def delete_saved_design(design_id):
    try:
        user_id = DUMMY_USER_ID # Use dummy ID
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute('DELETE FROM saved_designs WHERE id = ? AND user_id = ?', (design_id, user_id))
        rows_affected = cursor.rowcount
        conn.commit()
        conn.close()
        
        if rows_affected > 0:
            return jsonify({"success": True, "message": "Design deleted successfully!"}), 200
        else:
            return jsonify({"error": "Design not found or access denied"}), 404
    except Exception as e:
        print(f"Delete design error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/orders/<int:order_id>/cancel', methods=['PUT'])
def cancel_order(order_id):
    try:
        user_id = DUMMY_USER_ID # Use dummy ID
        conn = sqlite3.connect(DATABASE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        cursor.execute('SELECT id, user_id, status FROM orders WHERE id = ?', (order_id,))
        order = cursor.fetchone()

        if not order:
            conn.close()
            return jsonify({"error": "Order not found"}), 404

        if order['user_id'] != user_id:
            conn.close()
            return jsonify({"error": "Access denied"}), 403

        if order['status'] != 'pending':
            conn.close()
            return jsonify({"error": f"Order cannot be cancelled (Status: {order['status']})"}), 400

        cursor.execute(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            ('cancelled', order_id)
        )
        conn.commit()
        conn.close()

        return jsonify({"success": True, "message": "Order cancelled successfully"}), 200

    except Exception as e:
        print(f"Cancel order error: {str(e)}")
        return jsonify({"error": "An internal server error occurred"}), 500

# --- ADMIN ENDPOINTS (SIMPLIFIED ACCESS CHECK) ---
@app.route('/api/admin/check-auth', methods=['GET'])
@admin_required
def check_admin_auth():
    return jsonify({"success": True, "message": "Admin authenticated"}), 200

@app.route('/api/orders', methods=['GET'])
@admin_required
def get_orders():
    try:
        conn = sqlite3.connect(DATABASE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute('''
            SELECT o.id, o.status, o.total_amount, o.created_at, 
                   dr.room_type, dr.style, dr.budget, dr.furniture_needs,
                   u.name as user_name, u.email as user_email
            FROM orders o 
            LEFT JOIN design_requests dr ON o.request_id = dr.id 
            LEFT JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC
        ''')
        orders = []
        for row in cursor.fetchall():
            orders.append({
                'id': row['id'],
                'status': row['status'],
                'amount': row['total_amount'],
                'date': row['created_at'],
                'room_type': row['room_type'],
                'style': row['style'],
                'budget': row['budget'],
                'user_name': row['user_name'],
                'user_email': row['user_email'],
                'furniture_needs': json.loads(row['furniture_needs'] or '[]')
            })
        conn.close()
        return jsonify({"orders": orders}), 200
    except Exception as e:
        print(f"Get orders error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/orders/<int:order_id>', methods=['PUT'])
@admin_required
def update_order_status(order_id):
    try:
        data = request.json
        new_status = data.get('status')
        if not new_status:
            return jsonify({"error": "Status is required"}), 400
        
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute(
            'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            (new_status, order_id)
        )
        conn.commit()
        conn.close()
        return jsonify({"success": True, "message": "Order updated"}), 200
    except Exception as e:
        print(f"Update order error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/stats', methods=['GET'])
@admin_required
def get_stats():
    try:
        conn = sqlite3.connect(DATABASE)
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) FROM design_requests')
        total_requests = cursor.fetchone()[0]
        cursor.execute('SELECT COUNT(*) FROM orders')
        total_orders = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM orders WHERE status = 'pending'")
        pending_orders = cursor.fetchone()[0]
        cursor.execute('SELECT AVG(rating) FROM feedback')
        avg_rating = cursor.fetchone()[0] or 0
        conn.close()
        return jsonify({
            'total_requests': total_requests,
            'total_orders': total_orders,
            'pending_orders': pending_orders,
            'average_rating': round(avg_rating, 2)
        }), 200
    except Exception as e:
        print(f"Get stats error: {str(e)}")
        return jsonify({"error": str(e)}), 500

# --- Helper Function ---
def generate_design_recommendations(data):
    room_area = float(data['length']) * float(data['width'])
    style = data['style']
    budget = data['budget']
    budget_ranges = {
        'under50k': 40000,
        '50k-1L': 75000,
        '1L-2L': 150000,
        '2L-5L': 350000,
        'above5L': 700000
    }
    estimated_budget = budget_ranges.get(budget, 100000)
    style_palettes = {
        'Modern': {
            'colors': ['White', 'Gray', 'Black', 'Chrome'],
            'materials': ['Glass', 'Metal', 'Leather'],
            'furniture': ['Minimalist sofa', 'Glass coffee table', 'Modern lighting']
        },
        'Minimalist': {
            'colors': ['White', 'Beige', 'Light Gray'],
            'materials': ['Wood', 'Concrete', 'Linen'],
            'furniture': ['Simple sofa', 'Wooden table', 'Minimal decor']
        },
        'Traditional': {
            'colors': ['Warm Browns', 'Cream', 'Gold accents'],
            'materials': ['Dark Wood', 'Velvet', 'Brass'],
            'furniture': ['Classic sofa', 'Wooden furniture', 'Traditional art']
        }
    }
    style_info = style_palettes.get(style, style_palettes['Modern'])
    recommendations = {
        'design_id': f"DES-{datetime.now().strftime('%Y%m%d-%H%M%S')}",
        'style': style,
        'room_dimensions': {
            'length': data['length'],
            'width': data['width'],
            'height': data['height'],
            'area': round(room_area, 2)
        },
        'color_palette': style_info['colors'],
        'materials': style_info['materials'],
        'furniture_suggestions': style_info['furniture'],
        'estimated_cost': estimated_budget
    }
    return recommendations

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(debug=True, host='0.0.0.0', port=port)