// src/components/Feedback.js
import React, { useState } from 'react';
import { Container, TextField, Button, Typography, Box, Paper } from '@mui/material';
import { styled } from '@mui/system';

const FeedbackContainer = styled(Paper)({
  padding: '40px 30px',
  borderRadius: '12px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
  animation: 'fadeInUp 0.6s ease-out',
  '@keyframes fadeInUp': {
    from: {
      opacity: 0,
      transform: 'translateY(20px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    boxShadow: '0 12px 32px rgba(0,0,0,0.15)',
    transform: 'translateY(-2px)',
  },
});

const Title = styled(Typography)({
  fontSize: '2rem',
  fontWeight: 'bold',
  textAlign: 'center',
  marginBottom: '20px',
  color: '#333',
  animation: 'slideInDown 0.5s ease-out',
  '@keyframes slideInDown': {
    from: {
      opacity: 0,
      transform: 'translateY(-20px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
});

const StyledButton = styled(Button)({
  marginTop: '20px',
  padding: '12px 0',
  backgroundColor: '#FF6F00',
  borderRadius: '25px',
  fontWeight: 'bold',
  fontSize: '1rem',
  color: '#fff',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    backgroundColor: '#FF8F00',
    transform: 'translateY(-2px)',
    boxShadow: '0 12px 24px rgba(255,111,0,0.35)',
  },
  '&:active': {
    transform: 'translateY(0)',
  },
});

function Feedback() {
  const [feedbackData, setFeedbackData] = useState({
    name: '',
    message: '',
    friendliness: '',
    cleanliness: '',
    attentionToDetail: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFeedbackData({ ...feedbackData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('http://localhost:4000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackData)
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Gagal mengirim kritik dan saran');
      }

      alert('Kritik dan saran berhasil dikirim!');
      setFeedbackData({
        name: '',
        message: '',
        friendliness: '',
        cleanliness: '',
        attentionToDetail: '',
      });
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="sm" style={{ padding: '40px 0' }}>
      <FeedbackContainer elevation={3}>
        <Title variant="h4">Kritik dan Saran</Title>
        <form onSubmit={handleSubmit}>
          <Box display="flex" flexDirection="column" gap={2}>
            <TextField label="Nama" name="name" value={feedbackData.name} onChange={handleChange} required fullWidth />
            <TextField
              label="Pesan"
              name="message"
              value={feedbackData.message}
              multiline
              rows={4}
              onChange={handleChange}
              required
              fullWidth
            />
            <TextField label="Keramahan" name="friendliness" type="number" value={feedbackData.friendliness} onChange={handleChange} required fullWidth />
            <TextField label="Kebersihan" name="cleanliness" type="number" value={feedbackData.cleanliness} onChange={handleChange} required fullWidth />
            <TextField label="Ketelitian" name="attentionToDetail" type="number" value={feedbackData.attentionToDetail} onChange={handleChange} required fullWidth />
            <StyledButton type="submit" variant="contained" fullWidth disabled={submitting}>
              {submitting ? 'Mengirim...' : 'Kirim Kritik dan Saran'}
            </StyledButton>
          </Box>
        </form>
      </FeedbackContainer>
    </Container>
  );
}

export default Feedback;
