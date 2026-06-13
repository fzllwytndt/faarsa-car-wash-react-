import React, { useState } from 'react';
import { 
  Container, TextField, Button, Typography, MenuItem, Box, Paper, Divider, Card, CardContent 
} from '@mui/material';
import { styled } from '@mui/system';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import PrintIcon from '@mui/icons-material/Print';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNotification } from '../context/NotificationContext';

const FormContainer = styled(Paper)({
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

// Fungsi untuk mencetak PDF
const generatePDF = (receiptData) => {
  const doc = new jsPDF();
  
  doc.setFillColor(255, 111, 0); // Header warna oranye
  doc.rect(0, 0, doc.internal.pageSize.width, 30, 'F');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('Struk Pendaftaran Cucian Mobil Faarsa', 14, 20);

  const receiptDetails = [
    ['Nama', receiptData.name],
    ['Alamat', receiptData.address],
    ['Tipe Mobil', receiptData.carType],
    ['Jenis Cucian', receiptData.washType],
    ['Waktu Pendaftaran', receiptData.registrationTime],
    ['Nomor HP', receiptData.phoneNumber],
    ['Nomor Plat', receiptData.licensePlate],
    ['Tanggal Pendaftaran', receiptData.registrationDate],
    ['Nomor Antrian', receiptData.queueNumber],
  ];

  doc.autoTable({
    startY: 40,
    head: [['Label', 'Informasi']],
    body: receiptDetails,
    theme: 'grid',
    headStyles: { fillColor: [255, 111, 0], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 245, 245] },
  });

  doc.text('Terima kasih telah menggunakan layanan kami.', 14, doc.internal.pageSize.height - 10);
  doc.save('Struk_Pendaftaran_Modern.pdf');
};

const ModernReceipt = ({ receiptData, handleBack }) => (
  <Card sx={{ maxWidth: 600, margin: 'auto', mt: 4, boxShadow: 3 }}>
    <CardContent>
      <Typography variant="h5" sx={{ color: 'primary.main', fontWeight: 'bold', mb: 2 }}>
        Struk Pendaftaran
      </Typography>
      <Divider sx={{ my: 2 }} />

      {[
        ['Nama', receiptData.name],
        ['Alamat', receiptData.address],
        ['Tipe Mobil', receiptData.carType],
        ['Jenis Cucian', receiptData.washType],
        ['Waktu Pendaftaran', receiptData.registrationTime],
        ['Nomor HP', receiptData.phoneNumber],
        ['Nomor Plat', receiptData.licensePlate],
        ['Tanggal Pendaftaran', receiptData.registrationDate],
        ['Nomor Antrian', receiptData.queueNumber],
      ].map(([label, value]) => (
        <Typography key={label} sx={{ mb: 1 }}>
          <strong>{label}:</strong> {value}
        </Typography>
      ))}

      <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
        <Button
          onClick={() => generatePDF(receiptData)}
          variant="contained"
          color="primary"
          startIcon={<PrintIcon />}
          fullWidth
        >
          Cetak PDF
        </Button>
        <Button
          onClick={handleBack}
          variant="outlined"
          color="secondary"
          startIcon={<ArrowBackIcon />}
          fullWidth
        >
          Kembali
        </Button>
      </Box>
    </CardContent>
  </Card>
);

function Registration() {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    carType: '',
    washType: '',
    registrationTime: '',
    phoneNumber: '',
    licensePlate: '',
    queueNumber: 1,
    registrationDate: '',
    slotTime: '',
  });

  const [showReceipt, setShowReceipt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [slotOptions, setSlotOptions] = useState([]);
  const { showNotification } = useNotification();

  const handleChange = (e) => {
    const next = { ...formData, [e.target.name]: e.target.value };
    setFormData(next);
    // Clear error when user types
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }

    if (e.target.name === 'registrationDate' && e.target.value) {
      fetchSlots(e.target.value);
    }
  };

  const fetchSlots = async (date) => {
    try {
      const res = await fetch(`http://localhost:4000/api/booking/slots?date=${date}`);
      if (!res.ok) throw new Error('Gagal mengambil slot');
      const data = await res.json();
      setSlotOptions(data.slots || []);
    } catch (err) {
      setSlotOptions([]);
      showNotification('Gagal mengambil slot waktu', 'warning');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Nama wajib diisi';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Nama minimal 2 karakter';
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = 'Alamat wajib diisi';
    }

    // Car type validation
    if (!formData.carType.trim()) {
      newErrors.carType = 'Tipe mobil wajib diisi';
    }

    // Wash type validation
    if (!formData.washType) {
      newErrors.washType = 'Jenis cucian wajib dipilih';
    }

    // Registration time validation
    if (!formData.registrationTime) {
      newErrors.registrationTime = 'Waktu pendaftaran wajib diisi';
    }

    // Phone validation (10-15 digits, allow spaces, dashes, parentheses, plus)
    const phoneRegex = /^[0-9\-\+\(\)\s]{10,15}$/;
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Nomor HP wajib diisi';
    } else if (!phoneRegex.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Format nomor HP tidak valid (10-15 digit)';
    }

    // License plate validation (e.g., K 123 ABC or K1234ABC)
    const plateRegex = /^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,3}$/i;
    if (!formData.licensePlate.trim()) {
      newErrors.licensePlate = 'Nomor plat wajib diisi';
    } else if (!plateRegex.test(formData.licensePlate)) {
      newErrors.licensePlate = 'Format plat tidak valid (contoh: K 123 ABC)';
    }

    // Registration date validation
    if (!formData.registrationDate) {
      newErrors.registrationDate = 'Tanggal pendaftaran wajib diisi';
    }

    if (!formData.slotTime) {
      newErrors.slotTime = 'Slot waktu wajib dipilih';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form before submission
    if (!validateForm()) {
      showNotification('Mohon perbaiki kesalahan pada formulir', 'error');
      return;
    }

    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:4000/api/pendaftaran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Gagal mengirim pendaftaran');
      }
      
      const result = await response.json();
      setFormData({ ...formData, queueNumber: result.queueNumber });
      setShowReceipt(true);
      showNotification(`Pendaftaran berhasil! Nomor antrian: ${result.queueNumber}`, 'success');
    } catch (err) {
      showNotification('Gagal mengirim pendaftaran: ' + err.message, 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" style={{ padding: '40px 0' }}>
      <FormContainer elevation={3}>
        {showReceipt ? (
          <ModernReceipt receiptData={formData} handleBack={() => setShowReceipt(false)} />
        ) : (
          <>
            <Title>Daftar Cucian Mobil</Title>
            <form onSubmit={handleSubmit}>
              <Box display="flex" flexDirection="column" gap={2}>
                <TextField 
                  label="Nama" 
                  name="name" 
                  value={formData.name}
                  onChange={handleChange} 
                  required 
                  fullWidth 
                  error={!!errors.name}
                  helperText={errors.name}
                />
                <TextField 
                  label="Alamat" 
                  name="address" 
                  value={formData.address}
                  onChange={handleChange} 
                  required 
                  fullWidth 
                  error={!!errors.address}
                  helperText={errors.address}
                />
                <TextField 
                  label="Tipe Mobil" 
                  name="carType" 
                  value={formData.carType}
                  onChange={handleChange} 
                  required 
                  fullWidth 
                  error={!!errors.carType}
                  helperText={errors.carType}
                />
                <TextField
                  label="Jenis Cucian"
                  name="washType"
                  value={formData.washType}
                  select
                  onChange={handleChange}
                  required
                  fullWidth
                  error={!!errors.washType}
                  helperText={errors.washType}
                >
                  <MenuItem value="Body Only">Hanya Body</MenuItem>
                  <MenuItem value="Full">Menyeluruh</MenuItem>
                </TextField>
                <TextField
                  label="Waktu Pendaftaran"
                  name="registrationTime"
                  type="datetime-local"
                  value={formData.registrationTime}
                  InputLabelProps={{ shrink: true }}
                  onChange={handleChange}
                  required
                  fullWidth
                  error={!!errors.registrationTime}
                  helperText={errors.registrationTime}
                />
                <TextField 
                  label="Nomor HP" 
                  name="phoneNumber" 
                  value={formData.phoneNumber}
                  onChange={handleChange} 
                  required 
                  fullWidth 
                  error={!!errors.phoneNumber}
                  helperText={errors.phoneNumber || 'Contoh: 081234567890'}
                />
                <TextField 
                  label="Nomor Plat" 
                  name="licensePlate" 
                  value={formData.licensePlate}
                  onChange={handleChange} 
                  required 
                  fullWidth 
                  error={!!errors.licensePlate}
                  helperText={errors.licensePlate || 'Contoh: K 123 ABC'}
                />
                <TextField
                  label="Tanggal Pendaftaran"
                  name="registrationDate"
                  type="date"
                  value={formData.registrationDate}
                  InputLabelProps={{ shrink: true }}
                  onChange={handleChange}
                  required
                  fullWidth
                  error={!!errors.registrationDate}
                  helperText={errors.registrationDate}
                />
                <TextField
                  label="Slot Waktu"
                  name="slotTime"
                  value={formData.slotTime}
                  select
                  onChange={handleChange}
                  required
                  fullWidth
                  error={!!errors.slotTime}
                  helperText={errors.slotTime || 'Pilih slot waktu yang masih tersedia'}
                >
                  {slotOptions.length === 0 && <MenuItem value="">Belum ada slot (pilih tanggal dulu)</MenuItem>}
                  {slotOptions.map((slot) => (
                    <MenuItem key={slot.slot} value={slot.slot} disabled={!slot.isAvailable}>
                      {slot.slot} {slot.isAvailable ? `(tersisa ${slot.remaining})` : '(penuh)'}
                    </MenuItem>
                  ))}
                </TextField>
                <StyledButton type="submit" variant="contained" fullWidth disabled={loading}>
                  {loading ? 'Mengirim...' : 'Kirim Pendaftaran'}
                </StyledButton>
              </Box>
            </form>
          </>
        )}
      </FormContainer>
    </Container>
  );
}

export default Registration;
