import React from 'react';
import { Typography, Box, Button } from '@mui/material';
import { styled } from '@mui/system';
import { useNavigate } from 'react-router-dom';

const HeroContainer = styled(Box)({
  textAlign: 'center',
  padding: '0',
  borderRadius: '0',
  color: '#fff',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  position: 'relative',
  overflow: 'hidden',
  width: '100%',
  margin: '0',
});

const Overlay = styled(Box)({
  backgroundImage: 'url("/ChatGPT%20Image%2023%20Feb%202026,%2006.36.42.png")',
  backgroundSize: 'cover',
  backgroundPosition: 'center center',
  backgroundRepeat: 'no-repeat',
  borderRadius: '0',
  padding: '60px 24px 60px',
  textAlign: 'center',
  width: '100%',
  minHeight: '100vh',
  height: '100vh',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  alignItems: 'center',
  position: 'relative',
  paddingBottom: '80px',
});

const StyledButton = styled(Button)({
  marginTop: '28px',
  padding: '12px 36px',
  fontSize: '16px',
  fontWeight: 700,
  letterSpacing: '0.3px',
  color: '#fff',
  backgroundColor: '#FF6F00',
  borderRadius: '999px',
  boxShadow: '0 10px 24px rgba(255,111,0,0.35)',
  '&:hover': {
    backgroundColor: '#FF8F00',
    transform: 'translateY(-1px)'
  },
});

function Home() {
  const navigate = useNavigate();

  const handleRegisterClick = () => {
    navigate('/Registration'); // Ganti '/pendaftaran' sesuai dengan route pendaftaran Anda
  };

  return (
    <Box sx={{ 
      margin: 0, 
      padding: 0, 
      width: '100vw', 
      height: '100vh',
      position: 'relative', 
      left: '50%', 
      right: '50%', 
      marginLeft: '-50vw', 
      marginRight: '-50vw',
      overflow: 'hidden'
    }}>
      <HeroContainer>
        <Overlay>
          <Typography
            variant="h5"
            gutterBottom
            sx={{
              color: '#fff',
              fontWeight: 700,
              textShadow: '0 4px 16px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.8)',
              lineHeight: 1.3,
              maxWidth: 700,
              marginBottom: '16px',
            }}
          >
            Layanan cuci mobil profesional dengan kebersihan, kecepatan, dan kepuasan terjamin.
          </Typography>
          <StyledButton variant="contained" onClick={handleRegisterClick}>
            Daftar Sekarang
          </StyledButton>
        </Overlay>
      </HeroContainer>
    </Box>
  );
}

export default Home;