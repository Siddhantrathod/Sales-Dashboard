# Testing Guide for Sales Dashboard CRM

## Test Data Files

This project includes the following test data files to help you test the functionality of the Sales Dashboard CRM:

### 1. sample_data.csv

A basic sample file with minimal data to demonstrate the format required by the application.

### 2. test_data.csv

A comprehensive test file with the following characteristics:
- 12 months of data (January through December)
- 5 products (Laptop, Smartphone, Headphones, Monitor, Keyboard)
- 2 categories (Electronics, Accessories)
- Sales and Quantity data for each entry
- 60 total records

Use this file to test:
- Monthly trends
- Product performance comparison
- Category filtering
- Basic dashboard functionality

### 3. test_data_extended.csv

An extended test file with additional data dimensions:
- 12 months of data (January through December)
- 7 products across multiple categories
- 4 categories (Electronics, Accessories, Furniture, Office Equipment, Office Supplies)
- 4 regions (North, South, East, West)
- Sales and Quantity data for each entry
- 84 total records

Use this file to test:
- More complex filtering scenarios
- Multi-dimensional grouping
- Region-based analysis (note: the current dashboard may need enhancement to utilize the Region field)

## Testing Procedures

### Basic Functionality Testing

1. **Authentication**
   - Test login with valid credentials (admin/password123 or user/user123)
   - Test login with invalid credentials
   - Test token refresh mechanism by waiting for token expiration
   - Test logout functionality

2. **CSV Upload**
   - Upload each test file and verify successful processing
   - Try uploading an invalid file format (non-CSV) and verify error handling
   - Try uploading a CSV with missing required columns and verify error handling

3. **Dashboard Visualization**
   - Verify charts load correctly after data upload
   - Test all filter combinations (Month, Product, Category)
   - Test different grouping options (Product, Category, Month)
   - Verify statistics calculations (total, average, max, min sales)

4. **Data Export**
   - Test CSV download with various filter combinations
   - Verify the downloaded data matches the applied filters

### Edge Case Testing

1. **Large Data Sets**
   - Create and test with a larger CSV file (1000+ records) to test performance

2. **Special Characters**
   - Test with product/category names containing special characters

3. **Concurrent Users**
   - Test multiple browser sessions with different user accounts

4. **Network Issues**
   - Test application behavior when backend is temporarily unavailable

## Enhancing the Dashboard

After testing, consider these potential enhancements:

1. **Additional Visualizations**
   - Line chart for time-series analysis
   - Stacked bar chart for category comparison

2. **Advanced Filtering**
   - Date range selection instead of just month filtering
   - Multi-select filters for products and categories

3. **Data Analysis**
   - Year-over-year comparison
   - Growth rate calculations
   - Trend indicators

4. **Region Support**
   - Add region-based filtering and visualization using the Region field in test_data_extended.csv
   - Create a map visualization for regional sales