from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from datetime import timedelta
import os
import numpy as np
import json
import datetime
import glob

from auth import auth_bp, get_user_from_token, get_all_users
from data import data_bp

# Custom JSON encoder to handle NumPy data types
class CustomJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        elif isinstance(obj, np.floating):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        elif isinstance(obj, datetime.datetime):
            return obj.isoformat()
        return super(CustomJSONEncoder, self).default(obj)

app = Flask(__name__)
app.json_encoder = CustomJSONEncoder

# JWT Configuration
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'super-secret-key')  # Change this in production
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=1)
app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=30)
app.config['JWT_ERROR_MESSAGE_KEY'] = 'msg'

# Enable CORS
CORS(app)
jwt = JWTManager(app)

# Import here to avoid circular imports
from auth import TOKEN_BLOCKLIST

@jwt.token_in_blocklist_loader
def check_if_token_in_blocklist(jwt_header, jwt_payload):
    """Check if the token is in the blocklist (logged out)"""
    return jwt_payload["jti"] in TOKEN_BLOCKLIST

# Register blueprints
app.register_blueprint(auth_bp, url_prefix='/auth')
app.register_blueprint(data_bp, url_prefix='/data')

# Admin endpoints
@app.route('/admin/uploads', methods=['GET'])
def get_all_uploads():
    # Check if the user is authenticated and is an admin
    user = get_user_from_token(request)
    if not user:
        return jsonify({'error': 'Authentication required'}), 401
    if user.get('role') != 'admin':
        return jsonify({'error': 'Admin privileges required'}), 403
    
    # Get all user data directories
    data_dir = os.path.join(os.path.dirname(__file__), 'data')
    if not os.path.exists(data_dir):
        return jsonify({'uploads': []}), 200
    
    uploads = []
    for username in os.listdir(data_dir):
        user_dir = os.path.join(data_dir, username)
        if os.path.isdir(user_dir):
            # Get snapshots
            snapshots = glob.glob(os.path.join(user_dir, '*.json'))
            for snapshot in snapshots:
                try:
                    with open(snapshot, 'r') as f:
                        data = json.load(f)
                        # Extract timestamp from filename
                        filename = os.path.basename(snapshot)
                        timestamp = filename.split('_')[1].split('.')[0]
                        formatted_time = datetime.datetime.fromtimestamp(
                            int(timestamp)
                        ).isoformat()
                        
                        uploads.append({
                            'username': username,
                            'filename': filename,
                            'timestamp': formatted_time,
                            'rows': data.get('rows', 0),
                            'columns': data.get('columns', []),
                            'path': snapshot
                        })
                except Exception as e:
                    # Skip files that can't be processed
                    continue
    
    # Sort by timestamp (newest first)
    uploads.sort(key=lambda x: x['timestamp'], reverse=True)
    return jsonify({'uploads': uploads}), 200

@app.route('/admin/uploads/<username>/<filename>', methods=['DELETE'])
def delete_upload(username, filename):
    # Check if the user is authenticated and is an admin
    user = get_user_from_token(request)
    if not user:
        return jsonify({'error': 'Authentication required'}), 401
    if user.get('role') != 'admin':
        return jsonify({'error': 'Admin privileges required'}), 403
    
    # Construct the file path
    data_dir = os.path.join(os.path.dirname(__file__), 'data')
    file_path = os.path.join(data_dir, username, filename)
    
    # Check if the file exists
    if not os.path.exists(file_path):
        return jsonify({'error': 'File not found'}), 404
    
    # Delete the file
    try:
        os.remove(file_path)
        return jsonify({'message': 'File deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/admin/uploads/<username>/<filename>', methods=['GET'])
def download_upload(username, filename):
    # Check if the user is authenticated and is an admin
    user = get_user_from_token(request)
    if not user:
        return jsonify({'error': 'Authentication required'}), 401
    if user.get('role') != 'admin':
        return jsonify({'error': 'Admin privileges required'}), 403
    
    # Construct the file path
    data_dir = os.path.join(os.path.dirname(__file__), 'data')
    file_path = os.path.join(data_dir, username, filename)
    
    # Check if the file exists
    if not os.path.exists(file_path):
        return jsonify({'error': 'File not found'}), 404
    
    # Send the file
    return send_file(file_path, as_attachment=True)

@app.route('/admin/users', methods=['GET'])
def admin_get_users():
    # Check if the user is authenticated and is an admin
    user = get_user_from_token(request)
    if not user:
        return jsonify({'error': 'Authentication required'}), 401
    if user.get('role') != 'admin':
        return jsonify({'error': 'Admin privileges required'}), 403
    
    # Get all users
    users = get_all_users()
    
    # Get user statistics
    data_dir = os.path.join(os.path.dirname(__file__), 'data')
    for user in users:
        username = user['username']
        user_dir = os.path.join(data_dir, username)
        
        # Count uploads
        if os.path.exists(user_dir):
            snapshots = glob.glob(os.path.join(user_dir, '*.json'))
            user['uploads_count'] = len(snapshots)
            
            # Get last upload time
            if snapshots:
                latest_snapshot = max(snapshots, key=os.path.getmtime)
                user['last_upload'] = datetime.datetime.fromtimestamp(
                    os.path.getmtime(latest_snapshot)
                ).isoformat()
            else:
                user['last_upload'] = None
        else:
            user['uploads_count'] = 0
            user['last_upload'] = None
    
    return jsonify({'users': users}), 200

@app.route('/admin/stats', methods=['GET'])
def admin_get_stats():
    # Check if the user is authenticated and is an admin
    user = get_user_from_token(request)
    if not user:
        return jsonify({'error': 'Authentication required'}), 401
    if user.get('role') != 'admin':
        return jsonify({'error': 'Admin privileges required'}), 403
    
    # Get all users
    users = get_all_users()
    
    # Get data directory
    data_dir = os.path.join(os.path.dirname(__file__), 'data')
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
    
    # Calculate statistics
    total_uploads = 0
    total_rows = 0
    uploads_by_user = {}
    uploads_by_date = {}
    
    for username in os.listdir(data_dir):
        user_dir = os.path.join(data_dir, username)
        if os.path.isdir(user_dir):
            # Get snapshots
            snapshots = glob.glob(os.path.join(user_dir, '*.json'))
            user_uploads = len(snapshots)
            total_uploads += user_uploads
            uploads_by_user[username] = user_uploads
            
            for snapshot in snapshots:
                try:
                    with open(snapshot, 'r') as f:
                        data = json.load(f)
                        total_rows += data.get('rows', 0)
                    
                    # Extract date from file modification time
                    mod_time = os.path.getmtime(snapshot)
                    date_str = datetime.datetime.fromtimestamp(mod_time).strftime('%Y-%m-%d')
                    
                    if date_str in uploads_by_date:
                        uploads_by_date[date_str] += 1
                    else:
                        uploads_by_date[date_str] = 1
                except Exception as e:
                    # Skip files that can't be processed
                    continue
    
    # Convert uploads_by_date to sorted list for charting
    date_data = []
    for date_str, count in sorted(uploads_by_date.items()):
        date_data.append({
            'date': date_str,
            'count': count
        })
    
    # Convert uploads_by_user to list for charting
    user_data = []
    for username, count in uploads_by_user.items():
        user_data.append({
            'username': username,
            'count': count
        })
    
    stats = {
        'total_users': len(users),
        'total_uploads': total_uploads,
        'total_rows_processed': total_rows,
        'uploads_by_date': date_data,
        'uploads_by_user': user_data
    }
    
    return jsonify(stats), 200

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)