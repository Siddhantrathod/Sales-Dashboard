import React, { useState, useEffect } from 'react';
import { 
  Box, Paper, Typography, Grid, Card, CardContent, 
  FormControl, InputLabel, Select, MenuItem, CircularProgress,
  Button, Alert, Divider, Chip, Stack, useTheme
} from '@mui/material';
import PieChartIcon from '@mui/icons-material/PieChart';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';
import axios from 'axios';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import EqualizerIcon from '@mui/icons-material/Equalizer';
import FilterListIcon from '@mui/icons-material/FilterList';
import DownloadIcon from '@mui/icons-material/Download';

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const Dashboard = () => {
  const [chartData, setChartData] = useState(null);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    month: '',
    product: '',
    category: '',
    group_by: 'Product'
  });
  const [availableFilters, setAvailableFilters] = useState({
    months: [],
    products: [],
    categories: []
  });

  // Fetch data when component mounts or filters change
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      
      try {
        // Get token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('No authentication token found');
        }
        
        // Set authorization header
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        
        // Build query params from filters
        const params = {};
        if (filters.month) params.month = filters.month;
        if (filters.product) params.product = filters.product;
        if (filters.category) params.category = filters.category;
        if (filters.group_by) params.group_by = filters.group_by;
        
        const response = await axios.get('http://localhost:5000/data/chart-data', { params });
        
        if (response.data.data.length === 0) {
          setError('No data available for the selected filters');
          setChartData(null);
          setStats({});
        } else {
          // Extract unique values for filters
          const allData = response.data.data;
          
          // Update available filter options if we have the columns
          const months = [...new Set(allData.filter(item => item.Month).map(item => item.Month))];
          const products = [...new Set(allData.filter(item => item.Product).map(item => item.Product))];
          const categories = [...new Set(allData.filter(item => item.Category).map(item => item.Category))];
          
          setAvailableFilters({
            months: months.length > 0 ? months : [],
            products: products.length > 0 ? products : [],
            categories: categories.length > 0 ? categories : []
          });
          
          // Prepare chart data
          const labels = allData.map(item => item[filters.group_by] || 'Unknown');
          const values = allData.map(item => item.Sales || 0);
          
          // Get theme colors for charts
          const theme = {
            primary: '#2c3e50',
            secondary: '#3498db',
            success: '#2ecc71',
            warning: '#f39c12',
            error: '#e74c3c',
            info: '#5dade2'
          };
          
          // Generate colors based on the number of data points
          const generateColors = (count) => {
            const baseColors = [
              theme.primary,
              theme.secondary,
              theme.success,
              theme.warning,
              theme.error,
              theme.info,
              '#9b59b6',
              '#1abc9c',
              '#34495e',
              '#d35400'
            ];
            
            const backgroundColors = [];
            const borderColors = [];
            
            for (let i = 0; i < count; i++) {
              const color = baseColors[i % baseColors.length];
              backgroundColors.push(`${color}99`); // Add transparency
              borderColors.push(color);
            }
            
            return { backgroundColors, borderColors };
          };
          
          const { backgroundColors, borderColors } = generateColors(labels.length);
          
          setChartData({
            labels,
            datasets: [
              {
                label: 'Sales',
                data: values,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1,
              },
            ],
          });
          
          // Set statistics
          setStats(response.data.stats || {});
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.response?.data?.msg || 'Failed to load data. Please try again.');
        setChartData(null);
        setStats({});
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleDownload = async () => {
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      // Set authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Build query params from filters
      const params = {};
      if (filters.month) params.month = filters.month;
      if (filters.product) params.product = filters.product;
      if (filters.category) params.category = filters.category;
      
      // Make request with responseType blob to handle file download
      const response = await axios.get('http://localhost:5000/data/download', { 
        params,
        responseType: 'blob'
      });
      
      // Create a URL for the blob
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename based on filters
      let filename = 'sales_data';
      if (filters.month) filename += `_${filters.month}`;
      if (filters.product) filename += `_${filters.product}`;
      if (filters.category) filename += `_${filters.category}`;
      filename += '.csv';
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading data:', err);
      setError(err.response?.data?.msg || 'Failed to download data. Please try again.');
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <EqualizerIcon sx={{ fontSize: 32, mr: 1, color: 'primary.main' }} />
        <Typography variant="h4">Sales Dashboard</Typography>
      </Box>
      
      {/* Filters */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 2, boxShadow: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <FilterListIcon sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6">Filters</Typography>
        </Box>
        <Divider sx={{ mb: 3 }} />
        <Grid container spacing={2}>
          {availableFilters.months.length > 0 && (
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel id="month-label">Month</InputLabel>
                <Select
                  labelId="month-label"
                  id="month-select"
                  name="month"
                  value={filters.month}
                  label="Month"
                  onChange={handleFilterChange}
                >
                  <MenuItem value="">All Months</MenuItem>
                  {availableFilters.months.map(month => (
                    <MenuItem key={month} value={month}>{month}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
          
          {availableFilters.products.length > 0 && (
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel id="product-label">Product</InputLabel>
                <Select
                  labelId="product-label"
                  id="product-select"
                  name="product"
                  value={filters.product}
                  label="Product"
                  onChange={handleFilterChange}
                >
                  <MenuItem value="">All Products</MenuItem>
                  {availableFilters.products.map(product => (
                    <MenuItem key={product} value={product}>{product}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
          
          {availableFilters.categories.length > 0 && (
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel id="category-label">Category</InputLabel>
                <Select
                  labelId="category-label"
                  id="category-select"
                  name="category"
                  value={filters.category}
                  label="Category"
                  onChange={handleFilterChange}
                >
                  <MenuItem value="">All Categories</MenuItem>
                  {availableFilters.categories.map(category => (
                    <MenuItem key={category} value={category}>{category}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
          
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel id="group-by-label">Group By</InputLabel>
              <Select
                labelId="group-by-label"
                id="group-by-select"
                name="group_by"
                value={filters.group_by}
                label="Group By"
                onChange={handleFilterChange}
              >
                <MenuItem value="Product">Product</MenuItem>
                <MenuItem value="Category">Category</MenuItem>
                <MenuItem value="Month">Month</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
        
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button 
            variant="contained" 
            onClick={handleDownload}
            disabled={loading || !!error}
            startIcon={<DownloadIcon />}
            sx={{ borderRadius: 2 }}
          >
            Download CSV
          </Button>
        </Box>
      </Paper>
      
      {/* Error message */}
      {error && (
        <Alert severity="error" sx={{ mb: 4, borderRadius: 2 }}>
          {error}
        </Alert>
      )}
      
      {/* Loading indicator */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}
      
      {/* Stats cards */}
      {!loading && !error && stats && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, boxShadow: 2, height: '100%', bgcolor: 'primary.main', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <AttachMoneyIcon sx={{ mr: 1 }} />
                  <Typography variant="h6">Total Sales</Typography>
                </Box>
                <Divider sx={{ my: 1, bgcolor: 'rgba(255,255,255,0.2)' }} />
                <Typography variant="h4" sx={{ mt: 2, fontWeight: 'bold' }}>
                  {formatCurrency(stats.total_sales || 0)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, boxShadow: 2, height: '100%', bgcolor: 'secondary.main', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <EqualizerIcon sx={{ mr: 1 }} />
                  <Typography variant="h6">Average Sales</Typography>
                </Box>
                <Divider sx={{ my: 1, bgcolor: 'rgba(255,255,255,0.2)' }} />
                <Typography variant="h4" sx={{ mt: 2, fontWeight: 'bold' }}>
                  {formatCurrency(stats.avg_sales || 0)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, boxShadow: 2, height: '100%', bgcolor: 'success.main', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <TrendingUpIcon sx={{ mr: 1 }} />
                  <Typography variant="h6">Highest Sales</Typography>
                </Box>
                <Divider sx={{ my: 1, bgcolor: 'rgba(255,255,255,0.2)' }} />
                <Typography variant="h4" sx={{ mt: 2, fontWeight: 'bold' }}>
                  {formatCurrency(stats.max_sales || 0)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2, boxShadow: 2, height: '100%', bgcolor: 'warning.main', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <TrendingDownIcon sx={{ mr: 1 }} />
                  <Typography variant="h6">Lowest Sales</Typography>
                </Box>
                <Divider sx={{ my: 1, bgcolor: 'rgba(255,255,255,0.2)' }} />
                <Typography variant="h4" sx={{ mt: 2, fontWeight: 'bold' }}>
                  {formatCurrency(stats.min_sales || 0)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
      
      {/* Charts */}
      {!loading && !error && chartData && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <EqualizerIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Sales by {filters.group_by}</Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />
              <Box sx={{ height: 400 }}>
                <Bar 
                  data={chartData} 
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      title: {
                        display: false,
                      },
                      tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        padding: 12,
                        bodyFont: {
                          size: 14
                        },
                        titleFont: {
                          size: 16,
                          weight: 'bold'
                        },
                        callbacks: {
                          label: function(context) {
                            return `Sales: ${formatCurrency(context.raw)}`;
                          }
                        }
                      }
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        grid: {
                          color: 'rgba(0, 0, 0, 0.05)'
                        },
                        ticks: {
                          callback: function(value) {
                            return formatCurrency(value);
                          }
                        }
                      },
                      x: {
                        grid: {
                          display: false
                        }
                      }
                    }
                  }}
                />
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PieChartIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Sales Distribution</Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />
              <Box sx={{ height: 400 }}>
                <Pie 
                  data={chartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'right',
                        labels: {
                          padding: 20,
                          font: {
                            size: 12
                          }
                        }
                      },
                      tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        padding: 12,
                        bodyFont: {
                          size: 14
                        },
                        titleFont: {
                          size: 16,
                          weight: 'bold'
                        },
                        callbacks: {
                          label: function(context) {
                            const label = context.label || '';
                            const value = formatCurrency(context.raw);
                            const percentage = Math.round(context.parsed * 100) + '%';
                            return `${label}: ${value} (${percentage})`;
                          }
                        }
                      }
                    },
                  }}
                />
              </Box>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default Dashboard;