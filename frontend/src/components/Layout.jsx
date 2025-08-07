import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Container, Box, Button, Divider } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LogoutIcon from '@mui/icons-material/Logout';

const Layout = () => {
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const user = JSON.parse(localStorage.getItem('user')) || {};
  const username = user.username || '';
  const isAdmin = user.role === 'admin';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            <DashboardIcon sx={{ mr: 1 }} />
            Sales Dashboard
          </Typography>
          {username && (
            <>
              <Typography variant="body1" sx={{ mr: 2 }}>
                Welcome, {username}
              </Typography>
              <Button 
                color="inherit" 
                onClick={() => navigate('/')} 
                startIcon={<DashboardIcon />}
                sx={{ mx: 0.5 }}
              >
                Dashboard
              </Button>
              <Button 
                color="inherit" 
                onClick={() => navigate('/upload')} 
                startIcon={<CloudUploadIcon />}
                sx={{ mx: 0.5 }}
              >
                Upload Data
              </Button>
              {isAdmin && (
                <Button 
                  color="inherit" 
                  onClick={() => navigate('/admin')} 
                  startIcon={<AdminPanelSettingsIcon />}
                  sx={{ mx: 0.5 }}
                >
                  Admin Panel
                </Button>
              )}
              <Divider orientation="vertical" flexItem sx={{ mx: 1, backgroundColor: 'rgba(255,255,255,0.3)' }} />
              <Button 
                color="inherit" 
                onClick={handleLogout} 
                startIcon={<LogoutIcon />}
                sx={{ mx: 0.5 }}
              >
                Logout
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Container component="main" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ py: 3, px: 2, mt: 'auto', backgroundColor: (theme) => theme.palette.primary.main, color: 'white' }}>
        <Container maxWidth="sm">
          <Typography variant="body2" align="center">
            Sales Dashboard © {new Date().getFullYear()}
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default Layout;