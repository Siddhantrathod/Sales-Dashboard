import React, { useState } from 'react';
import { 
  Box, Paper, Typography, Button, Alert, 
  CircularProgress, List, ListItem, ListItemText,
  Divider
} from '@mui/material';
import BarChartIcon from '@mui/icons-material/BarChart';
import { Grid, Stack, Chip, Card, CardContent, LinearProgress } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import TableChartIcon from '@mui/icons-material/TableChart';
import DescriptionIcon from '@mui/icons-material/Description';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ViewListIcon from '@mui/icons-material/ViewList';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fileInfo, setFileInfo] = useState(null);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'text/csv') {
        setError('Please upload a CSV file');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError('');
      setSuccess('');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setFileInfo(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      // Set authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      const response = await axios.post('http://localhost:5000/data/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess('File uploaded successfully!');
      setFileInfo({
        rows: response.data.rows,
        columns: response.data.columns
      });
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.msg || 'Failed to upload file. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <CloudUploadIcon sx={{ fontSize: 32, mr: 1, color: 'primary.main' }} />
        <Typography variant="h4">Upload Sales Data</Typography>
      </Box>
      
      <Grid container spacing={3}>
        <Grid item xs={12} md={fileInfo ? 7 : 12}>
          <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <DescriptionIcon sx={{ mr: 1, color: 'primary.main' }} />
              <Typography variant="h6">Upload CSV File</Typography>
            </Box>
            <Divider sx={{ mb: 3 }} />
            
            <Typography variant="body1" paragraph>
              Upload a CSV file containing your sales data. The system will process your data and make it available for analysis in the dashboard.
            </Typography>
            
            <Card sx={{ mb: 3, bgcolor: 'background.default', borderRadius: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" fontWeight="medium" gutterBottom>
                  File Requirements:
                </Typography>
                <Stack spacing={1}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Chip label="Required" size="small" color="primary" sx={{ mr: 1 }} />
                    <Typography variant="body2">File format must be CSV</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Chip label="Required" size="small" color="primary" sx={{ mr: 1 }} />
                    <Typography variant="body2">Must include 'Product' and 'Sales' columns</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Chip label="Recommended" size="small" color="secondary" sx={{ mr: 1 }} />
                    <Typography variant="body2">Include 'Month' and 'Category' columns for better filtering</Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
            
            <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                accept=".csv"
                style={{ display: 'none' }}
                id="raised-button-file"
                type="file"
                onChange={handleFileChange}
              />
              <label htmlFor="raised-button-file">
                <Button 
                  variant="outlined" 
                  component="span" 
                  startIcon={<InsertDriveFileIcon />}
                  sx={{ mr: 2, mb: 1 }}
                >
                  Select File
                </Button>
              </label>
              {file && (
                <Chip
                  icon={<InsertDriveFileIcon />}
                  label={file.name}
                  variant="outlined"
                  color="primary"
                  sx={{ mb: 1 }}
                />
              )}
            </Box>
            
            {error && <Alert severity="error" sx={{ mb: 3 }} icon={<ErrorIcon />}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 3 }} icon={<CheckCircleIcon />}>{success}</Alert>}
            
            {loading && (
              <Box sx={{ width: '100%', mb: 3 }}>
                <LinearProgress />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                  Uploading and processing your data...
                </Typography>
              </Box>
            )}
            
            <Button
              variant="contained"
              color="primary"
              onClick={handleUpload}
              disabled={!file || loading}
              startIcon={<CloudUploadIcon />}
              size="large"
              sx={{ borderRadius: 2 }}
            >
              {loading ? 'Processing...' : 'Upload File'}
            </Button>
            
            {fileInfo && (
              <Box sx={{ mt: 3, display: { xs: 'block', md: 'none' } }}>
                <Divider sx={{ my: 3 }} />
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <TableChartIcon sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6">File Information</Typography>
                </Box>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Card sx={{ bgcolor: 'primary.main', color: 'white', borderRadius: 2 }}>
                      <CardContent>
                        <Typography variant="subtitle2" gutterBottom>Number of Rows</Typography>
                        <Typography variant="h4">{fileInfo.rows.toLocaleString()}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Card sx={{ bgcolor: 'secondary.main', color: 'white', borderRadius: 2 }}>
                      <CardContent>
                        <Typography variant="subtitle2" gutterBottom>Number of Columns</Typography>
                        <Typography variant="h4">{fileInfo.columns.length}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
                
                <Card sx={{ mt: 2, borderRadius: 2 }}>
                  <CardContent>
                    <Typography variant="subtitle1" gutterBottom>Available Columns:</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {fileInfo.columns.map((column, index) => (
                        <Chip key={index} label={column} variant="outlined" size="small" />
                      ))}
                    </Box>
                  </CardContent>
                </Card>
                
                <Button 
                  variant="contained" 
                  color="secondary" 
                  onClick={() => navigate('/')}
                  startIcon={<BarChartIcon />}
                  sx={{ mt: 3, borderRadius: 2 }}
                  fullWidth
                >
                  View Dashboard
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>
        
        {fileInfo && (
          <Grid item xs={12} md={5} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: 3, height: '100%' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TableChartIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">File Information</Typography>
              </Box>
              <Divider sx={{ mb: 3 }} />
              
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Card sx={{ bgcolor: 'primary.main', color: 'white', borderRadius: 2 }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <ViewListIcon sx={{ mr: 1 }} />
                        <Typography variant="subtitle1">Rows</Typography>
                      </Box>
                      <Typography variant="h3" sx={{ fontWeight: 'bold' }}>{fileInfo.rows.toLocaleString()}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={6}>
                  <Card sx={{ bgcolor: 'secondary.main', color: 'white', borderRadius: 2 }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <TableChartIcon sx={{ mr: 1 }} />
                        <Typography variant="subtitle1">Columns</Typography>
                      </Box>
                      <Typography variant="h3" sx={{ fontWeight: 'bold' }}>{fileInfo.columns.length}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
              
              <Card sx={{ mb: 3, borderRadius: 2 }}>
                <CardContent>
                  <Typography variant="subtitle1" fontWeight="medium" gutterBottom>
                    Available Columns:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {fileInfo.columns.map((column, index) => (
                      <Chip 
                        key={index} 
                        label={column} 
                        variant="outlined" 
                        color={column === 'Product' || column === 'Sales' ? 'primary' : 'default'}
                      />
                    ))}
                  </Box>
                </CardContent>
              </Card>
              
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Button 
                  variant="contained" 
                  color="secondary" 
                  onClick={() => navigate('/')}
                  startIcon={<BarChartIcon />}
                  size="large"
                  sx={{ borderRadius: 2, px: 4 }}
                >
                  View Dashboard
                </Button>
              </Box>
            </Paper>
          </Grid>
        )}
      </Grid>
      
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" gutterBottom>Sample CSV Format</Typography>
        <Typography variant="body2" component="div" sx={{ mb: 2 }}>
          Your CSV file should follow this format:
        </Typography>
        <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 1, overflowX: 'auto' }}>
          <pre>
            Month,Product,Category,Sales,Quantity<br/>
            January,Laptop,Electronics,1200,5<br/>
            January,Smartphone,Electronics,800,10<br/>
            February,Headphones,Accessories,150,15<br/>
            ...
          </pre>
        </Box>
      </Paper>
    </Box>
  );
};

export default Upload;