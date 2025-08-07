from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
import pandas as pd
import io
import json
import os
from datetime import datetime

data_bp = Blueprint('data', __name__)

# In-memory storage for uploaded data (per user)
user_data = {}

# Directory for saving data snapshots
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

@data_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_csv():
    if 'file' not in request.files:
        return jsonify({'msg': 'No file part'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'msg': 'No selected file'}), 400
        
    try:
        df = pd.read_csv(file)
        
        # Basic data validation
        required_columns = ['Product', 'Sales']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            return jsonify({
                'msg': f'Missing required columns: {missing_columns}. Please ensure your CSV has Product and Sales columns.'
            }), 400
            
        # Convert Sales to numeric, handling errors
        df['Sales'] = pd.to_numeric(df['Sales'], errors='coerce')
        if df['Sales'].isna().any():
            return jsonify({
                'msg': 'Some Sales values could not be converted to numbers. Please check your data.'
            }), 400
            
    except Exception as e:
        return jsonify({'msg': f'Error reading CSV: {e}'}), 400
        
    user = get_jwt_identity()
    user_data[user] = df
    
    # Save a snapshot of the data
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    snapshot_path = os.path.join(DATA_DIR, f'{user}_{timestamp}.csv')
    df.to_csv(snapshot_path, index=False)
    
    return jsonify({
        'msg': 'File uploaded and data processed',
        'rows': len(df),
        'columns': list(df.columns)
    }), 200

@data_bp.route('/chart-data', methods=['GET'])
@jwt_required()
def chart_data():
    user = get_jwt_identity()
    df = user_data.get(user)
    if df is None:
        return jsonify({'msg': 'No data uploaded'}), 400
        
    try:
        # Filters
        month = request.args.get('month')
        product = request.args.get('product')
        category = request.args.get('category')
        group_by = request.args.get('group_by', 'Product')
        
        filtered = df.copy()
        
        # Apply filters
        if month and 'Month' in filtered.columns:
            filtered = filtered[filtered['Month'].str.contains(month, case=False, na=False)]
        if product and 'Product' in filtered.columns:
            filtered = filtered[filtered['Product'].str.contains(product, case=False, na=False)]
        if category and 'Category' in filtered.columns:
            filtered = filtered[filtered['Category'].str.contains(category, case=False, na=False)]
            
        # Check if we have data after filtering
        if filtered.empty:
            return jsonify({'data': [], 'msg': 'No data matches the selected filters'}), 200
            
        # Group by selected column if it exists
        if group_by in filtered.columns and 'Sales' in filtered.columns:
            chart = filtered.groupby(group_by)['Sales'].sum().reset_index()
            chart = chart.sort_values('Sales', ascending=False)
            data = chart.to_dict(orient='records')
        # Default grouping by Product if available    
        elif 'Product' in filtered.columns and 'Sales' in filtered.columns:
            chart = filtered.groupby('Product')['Sales'].sum().reset_index()
            chart = chart.sort_values('Sales', ascending=False)
            data = chart.to_dict(orient='records')
        else:
            # Just return the filtered data if we can't group
            data = filtered.to_dict(orient='records')
            
        # Calculate summary statistics
        stats = {}
        if 'Sales' in filtered.columns:
            # Explicitly convert NumPy types to Python native types
            stats['total_sales'] = float(filtered['Sales'].sum())
            stats['avg_sales'] = float(filtered['Sales'].mean())
            stats['max_sales'] = float(filtered['Sales'].max())
            stats['min_sales'] = float(filtered['Sales'].min())
            
        return jsonify({
            'data': data, 
            'stats': stats,
            'count': len(data),
            'filtered_from': len(df)
        }), 200
        
    except Exception as e:
        return jsonify({'msg': f'Error processing data: {str(e)}'}), 500

@data_bp.route('/download', methods=['GET'])
@jwt_required()
def download_csv():
    user = get_jwt_identity()
    df = user_data.get(user)
    if df is None:
        return jsonify({'msg': 'No data uploaded'}), 400
        
    try:
        # Apply same filters as chart_data
        month = request.args.get('month')
        product = request.args.get('product')
        category = request.args.get('category')
        
        filtered = df.copy()
        
        # Apply filters with partial matching
        if month and 'Month' in filtered.columns:
            filtered = filtered[filtered['Month'].str.contains(month, case=False, na=False)]
        if product and 'Product' in filtered.columns:
            filtered = filtered[filtered['Product'].str.contains(product, case=False, na=False)]
        if category and 'Category' in filtered.columns:
            filtered = filtered[filtered['Category'].str.contains(category, case=False, na=False)]
            
        # Generate filename with filters
        filename_parts = ['data']
        if month: filename_parts.append(f'month-{month}')
        if product: filename_parts.append(f'product-{product}')
        if category: filename_parts.append(f'category-{category}')
        filename = '_'.join(filename_parts) + '.csv'
        
        # Convert to CSV in-memory
        csv_buffer = io.StringIO()
        filtered.to_csv(csv_buffer, index=False)
        csv_buffer.seek(0)
        
        return send_file(
            io.BytesIO(csv_buffer.getvalue().encode()),
            mimetype='text/csv',
            as_attachment=True,
            download_name=filename
        )
        
    except Exception as e:
        return jsonify({'msg': f'Error generating CSV: {str(e)}'}), 500