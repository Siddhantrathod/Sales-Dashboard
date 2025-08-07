from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity, get_jwt, decode_token
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import re

auth_bp = Blueprint('auth', __name__)

# Hardcoded users for demo with hashed passwords
USERS = {
    'admin': {
        'password': generate_password_hash('password123'),
        'role': 'admin'
    },
    'user': {
        'password': generate_password_hash('user123'),
        'role': 'user'
    }
}

# Token blocklist for logout functionality
TOKEN_BLOCKLIST = set()

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'msg': 'Missing username or password'}), 400
        
    user = USERS.get(username)
    if not user or not check_password_hash(user['password'], password):
        return jsonify({'msg': 'Bad username or password'}), 401
        
    # Create both access and refresh tokens
    access_token = create_access_token(identity=username)
    refresh_token = create_refresh_token(identity=username)
    
    return jsonify({
        'access_token': access_token,
        'refresh_token': refresh_token,
        'username': username,
        'role': user['role']
    }), 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Refresh access token using refresh token"""
    current_user = get_jwt_identity()
    new_access_token = create_access_token(identity=current_user)
    return jsonify(access_token=new_access_token), 200

@auth_bp.route('/logout', methods=['DELETE'])
@jwt_required()
def logout():
    """Add token to blocklist for logout"""
    jti = get_jwt()['jti']
    TOKEN_BLOCKLIST.add(jti)
    return jsonify(msg="Successfully logged out"), 200

@auth_bp.route('/check', methods=['GET'])
@jwt_required()
def check_auth():
    """Check if user is authenticated"""
    current_user = get_jwt_identity()
    return jsonify({
        'authenticated': True,
        'username': current_user,
        'role': USERS.get(current_user, {}).get('role', 'user')
    }), 200


def get_user_from_token(request):
    """Extract user information from JWT token"""
    auth_header = request.headers.get('Authorization')
    if not auth_header:
        return None
    
    # Extract token from header
    match = re.match(r'^Bearer\s+(.*)', auth_header)
    if not match:
        return None
    
    token = match.group(1)
    try:
        # Decode token without verification (we assume it's already verified by Flask-JWT-Extended)
        decoded = decode_token(token)
        username = decoded['sub']  # 'sub' is the identity claim in JWT
        
        # Get user details
        user = USERS.get(username)
        if not user:
            return None
        
        return {
            'username': username,
            'role': user.get('role', 'user')
        }
    except Exception as e:
        return None

def get_all_users():
    """Get all users (for admin purposes)"""
    users_list = []
    for username, user_data in USERS.items():
        users_list.append({
            'username': username,
            'role': user_data.get('role', 'user'),
            # Don't include password hash for security
        })
    return users_list