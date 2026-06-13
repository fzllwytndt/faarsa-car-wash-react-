// Reusable button to navigate back to the admin dashboard
import React from 'react';
import { Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';

function BackToDashboardButton({ sx }) {
  const navigate = useNavigate();

  return (
    <Button
      variant="outlined"
      startIcon={<ArrowBackIcon />}
      onClick={() => navigate('/admin/dashboard')}
      sx={{ mt: 3, ...sx }}
    >
      Kembali ke Beranda Admin
    </Button>
  );
}

export default BackToDashboardButton;
