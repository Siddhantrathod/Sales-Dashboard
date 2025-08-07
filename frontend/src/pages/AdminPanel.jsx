import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Tabs, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Card, CardContent, Grid, Divider, Chip, IconButton,
  Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  Alert, CircularProgress
} from '@mui/material';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import PersonIcon from '@mui/icons-material/Person';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import FolderIcon from '@mui/icons-material/Folder';
import axios from 'axios';

const AdminPanel = () => {
  const [tabValue, setTabValue] = useState(0);
  const [csvFiles, setCsvFiles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState(null);
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    adminUsers: 0,
    regularUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0
  });
  const [fileStats, setFileStats] = useState({
    totalFiles: 0,
    totalRows: 0,
    averageRowsPerFile: 0,
    filesByMonth: []
  });

  const COLORS = ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', '#1abc9c'];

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
        
        // Fetch CSV files data
        const filesResponse = await axios.get('http://localhost:5000/admin/files');
        setCsvFiles(filesResponse.data.files || []);
        
        // Fetch users data
        const usersResponse = await axios.get('http://localhost:5000/admin/users');
        setUsers(usersResponse.data.users || []);
        
        // Calculate user statistics
        const userData = usersResponse.data.users || [];
        setUserStats({
          totalUsers: userData.length,
          adminUsers: userData.filter(user => user.role === 'admin').length,
          regularUsers: userData.filter(user => user.role === 'user').length,
          activeUsers: userData.filter(user => user.active).length,
          inactiveUsers: userData.filter(user => !user.active).length
        });
        
        // Calculate file statistics
        const fileData = filesResponse.data.files || [];
        const totalRows = fileData.reduce((sum, file) => sum + (file.rows || 0), 0);
        
        // Group files by month
        const monthCounts = {};
        fileData.forEach(file => {
          const month = file.upload_date ? new Date(file.upload_date).toLocaleString('default', { month: 'long' }) : 'Unknown';
          monthCounts[month] = (monthCounts[month] || 0) + 1;
        });
        
        const filesByMonth = Object.entries(monthCounts).map(([name, value]) => ({ name, value }));
        
        setFileStats({
          totalFiles: fileData.length,
          totalRows: totalRows,
          averageRowsPerFile: fileData.length > 0 ? Math.round(totalRows / fileData.length) : 0,
          filesByMonth: filesByMonth
        });
      } catch (err) {
        console.error('Error fetching admin data:', err);
        setError(err.response?.data?.msg || 'Failed to load admin data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleDeleteClick = (file) => {
    setFileToDelete(file);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!fileToDelete) return;
    
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      // Set authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      await axios.delete(`http://localhost:5000/admin/files/${fileToDelete.id}`);
      
      // Update the file list
      setCsvFiles(prevFiles => prevFiles.filter(file => file.id !== fileToDelete.id));
      
      // Update file statistics
      setFileStats(prev => ({
        ...prev,
        totalFiles: prev.totalFiles - 1,
        totalRows: prev.totalRows - (fileToDelete.rows || 0),
        averageRowsPerFile: prev.totalFiles > 1 ? 
          Math.round((prev.totalRows - (fileToDelete.rows || 0)) / (prev.totalFiles - 1)) : 0
      }));
    } catch (err) {
      console.error('Error deleting file:', err);
      setError(err.response?.data?.msg || 'Failed to delete file. Please try again.');
    } finally {
      setDeleteDialogOpen(false);
      setFileToDelete(null);
    }
  };

  const handleDownloadFile = async (file) => {
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      // Set authorization header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      const response = await axios.get(`http://localhost:5000/admin/files/${file.id}/download`, {
        responseType: 'blob'
      });
      
      // Create a URL for the blob
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.filename || 'data.csv');
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading file:', err);
      setError(err.response?.data?.msg || 'Failed to download file. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderUserRoleChip = (role) => {
    return role === 'admin' ? (
      <Chip 
        icon={<AdminPanelSettingsIcon />} 
        label="Admin" 
        color="primary" 
        size="small" 
      />
    ) : (
      <Chip 
        icon={<PersonIcon />} 
        label="User" 
        color="secondary" 
        size="small" 
      />
    );
  };

  const renderActiveStatusChip = (active) => {
    return active ? (
      <Chip 
        label="Active" 
        color="success" 
        size="small" 
        variant="outlined"
      />
    ) : (
      <Chip 
        label="Inactive" 
        color="error" 
        size="small" 
        variant="outlined"
      />
    );
  };

  const renderFileStats = () => (
    <Grid container spacing={3} sx={{ mb: 4 }}>
      <Grid item xs={12} md={4}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>File Statistics</Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Total Files:</Typography>
              <Typography variant="body1" fontWeight="bold">{fileStats.totalFiles}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Total Rows:</Typography>
              <Typography variant="body1" fontWeight="bold">{fileStats.totalRows.toLocaleString()}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body1">Avg. Rows Per File:</Typography>
              <Typography variant="body1" fontWeight="bold">{fileStats.averageRowsPerFile.toLocaleString()}</Typography>
            </Box>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} md={8}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Files by Month</Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ height: 250 }}>
              {fileStats.filesByMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={fileStats.filesByMonth}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <RechartsTooltip />
                    <Legend />
                    <Bar dataKey="value" name="Files" fill="#3498db" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography variant="body1" color="text.secondary">No file data available</Typography>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  const renderUserStats = () => (
    <Grid container spacing={3} sx={{ mb: 4 }}>
      <Grid item xs={12} md={4}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>User Statistics</Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Total Users:</Typography>
              <Typography variant="body1" fontWeight="bold">{userStats.totalUsers}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Admin Users:</Typography>
              <Typography variant="body1" fontWeight="bold">{userStats.adminUsers}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Regular Users:</Typography>
              <Typography variant="body1" fontWeight="bold">{userStats.regularUsers}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Active Users:</Typography>
              <Typography variant="body1" fontWeight="bold">{userStats.activeUsers}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body1">Inactive Users:</Typography>
              <Typography variant="body1" fontWeight="bold">{userStats.inactiveUsers}</Typography>
            </Box>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} md={8}>
        <Card sx={{ height: '100%' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>User Distribution</Typography>
            <Divider sx={{ mb: 2 }} />
            <Box sx={{ height: 250, display: 'flex', justifyContent: 'center' }}>
              {userStats.totalUsers > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Admin Users', value: userStats.adminUsers },
                        { name: 'Regular Users', value: userStats.regularUsers },
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[
                        { name: 'Admin Users', value: userStats.adminUsers },
                        { name: 'Regular Users', value: userStats.regularUsers },
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography variant="body1" color="text.secondary">No user data available</Typography>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );

  return (
    <Box>
      <Typography variant="h4" gutterBottom>Admin Panel</Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
      )}
      
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Paper sx={{ mb: 3 }}>
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              indicatorColor="primary"
              textColor="primary"
              variant="fullWidth"
            >
              <Tab icon={<FolderIcon />} label="Uploaded Files" />
              <Tab icon={<PersonIcon />} label="Users" />
            </Tabs>
          </Paper>
          
          {tabValue === 0 && (
            <>
              {renderFileStats()}
              
              <Paper>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Filename</TableCell>
                        <TableCell>Uploaded By</TableCell>
                        <TableCell>Upload Date</TableCell>
                        <TableCell>Rows</TableCell>
                        <TableCell>Columns</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {csvFiles.length > 0 ? (
                        csvFiles.map((file) => (
                          <TableRow key={file.id}>
                            <TableCell>{file.filename}</TableCell>
                            <TableCell>{file.uploaded_by}</TableCell>
                            <TableCell>{formatDate(file.upload_date)}</TableCell>
                            <TableCell>{file.rows?.toLocaleString() || 'N/A'}</TableCell>
                            <TableCell>{file.columns?.join(', ') || 'N/A'}</TableCell>
                            <TableCell align="right">
                              <IconButton
                                color="primary"
                                onClick={() => handleDownloadFile(file)}
                                size="small"
                                title="Download"
                              >
                                <DownloadIcon />
                              </IconButton>
                              <IconButton
                                color="error"
                                onClick={() => handleDeleteClick(file)}
                                size="small"
                                title="Delete"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} align="center">
                            No files uploaded yet
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          )}
          
          {tabValue === 1 && (
            <>
              {renderUserStats()}
              
              <Paper>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Username</TableCell>
                        <TableCell>Role</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Last Login</TableCell>
                        <TableCell>Files Uploaded</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.length > 0 ? (
                        users.map((user) => (
                          <TableRow key={user.id}>
                            <TableCell>{user.username}</TableCell>
                            <TableCell>{renderUserRoleChip(user.role)}</TableCell>
                            <TableCell>{renderActiveStatusChip(user.active)}</TableCell>
                            <TableCell>{formatDate(user.last_login)}</TableCell>
                            <TableCell>{user.files_uploaded || 0}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} align="center">
                            No users found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          )}
        </>
      )}
      
      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the file "{fileToDelete?.filename}"? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminPanel;