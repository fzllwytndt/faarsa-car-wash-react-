import React, { useState, useEffect } from 'react';
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Box,
  CircularProgress,
  Alert,
  TablePagination,
} from '@mui/material';
import jsPDF from 'jspdf';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TablePendaftaran() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedData, setSelectedData] = useState(null);
  const [openPayment, setOpenPayment] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, action: null, data: null });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => {
    fetchPendaftaran();
  }, [page, rowsPerPage]);

  const fetchPendaftaran = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:4000/api/pendaftaran?page=${page + 1}&limit=${rowsPerPage}`);
      if (!response.ok) throw new Error('Gagal mengambil data');
      const payload = await response.json();
      const rows = payload.rows || [];
      setData(rows);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
      setError('');
    } catch (err) {
      setError('Gagal mengambil data: ' + err.message);
      showNotification('Gagal mengambil data pendaftaran', 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (rowData) => {
    setSelectedData(rowData);
    setOpen(true);
  };

  const handleSave = async () => {
    setConfirmDialog({
      open: true,
      action: 'updateStatus',
      data: selectedData,
      message: `Ubah status pendaftaran menjadi "${selectedData.status}"?`
    });
  };

  const handleConfirmAction = async () => {
    const { action, data: actionData } = confirmDialog;
    setConfirmDialog({ open: false, action: null, data: null });

    if (action === 'updateStatus') {
      try {
        const response = await fetch(`http://localhost:4000/api/pendaftaran/${actionData.id}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: actionData.status })
        });
        if (!response.ok) throw new Error('Gagal memperbarui status');
        await fetchPendaftaran();
        setOpen(false);
        showNotification('Status pendaftaran berhasil diperbarui', 'success');
      } catch (err) {
        showNotification('Gagal memperbarui status: ' + err.message, 'error');
        console.error(err);
      }
    } else if (action === 'processPayment') {
      try {
        const response = await fetch('http://localhost:4000/api/transaksi/pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pendaftaranId: actionData.id })
        });
        if (!response.ok) throw new Error('Gagal memproses pembayaran');
        await fetchPendaftaran();
        setOpenPayment(false);
        showNotification('Pembayaran berhasil diproses', 'success');
        generatePDF(actionData);
      } catch (err) {
        showNotification('Gagal memproses pembayaran: ' + err.message, 'error');
        console.error(err);
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSelectedData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePaymentClick = (rowData) => {
    setPaymentData(rowData);
    setOpenPayment(true);
  };

  const handlePaymentSave = async () => {
    setConfirmDialog({
      open: true,
      action: 'processPayment',
      data: paymentData,
      message: `Proses pembayaran untuk ${paymentData.name}?`
    });
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Struk Pembayaran Cucian Mobil", 20, 20);
    
    doc.setFontSize(12);
    doc.text(`Nomor Antrian: ${paymentData.queue_no}`, 20, 40);
    doc.text(`Nama: ${paymentData.name}`, 20, 50);
    doc.text(`Nomor Plat: ${paymentData.license_plate}`, 20, 60);
    doc.text(`Jenis Cucian: ${paymentData.jenis_name}`, 20, 70);
    doc.text(`Total Biaya: Rp ${parseInt(paymentData.biaya).toLocaleString()}`, 20, 80);
    doc.text(`Status: ${paymentData.status}`, 20, 90);
    doc.text(`Tanggal Daftar: ${paymentData.registration_date}`, 20, 100);

    doc.save(`Struk_${paymentData.queue_no}.pdf`);
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>;

  return (
    <Box sx={{ padding: 4 }}>
      <Typography variant="h5" gutterBottom>Data Tabel Pendaftaran</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <TableContainer component={Paper} sx={{ boxShadow: 3, borderRadius: 2, overflowX: 'auto' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#FF6F00' }}>
              <TableCell sx={{ color: 'white' }}>No</TableCell>
              <TableCell sx={{ color: 'white' }}>Nomor Antrian</TableCell>
              <TableCell sx={{ color: 'white' }}>Nama</TableCell>
              <TableCell sx={{ color: 'white' }}>Nomor Plat</TableCell>
              <TableCell sx={{ color: 'white' }}>Tipe Mobil</TableCell>
              <TableCell sx={{ color: 'white' }}>Jenis Cucian</TableCell>
              <TableCell sx={{ color: 'white' }}>Biaya (Rp)</TableCell>
              <TableCell sx={{ color: 'white' }}>Status</TableCell>
              <TableCell sx={{ color: 'white' }}>Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center">Tidak ada data pendaftaran</TableCell>
              </TableRow>
            ) : (
              data.map((row, index) => (
                <TableRow key={row.id} hover>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{row.queue_no || '-'}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.license_plate}</TableCell>
                  <TableCell>{row.type_name}</TableCell>
                  <TableCell>{row.jenis_name}</TableCell>
                  <TableCell>{parseInt(row.biaya).toLocaleString()}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ 
                      backgroundColor: row.status === 'completed' ? '#4caf50' : row.status === 'in_progress' ? '#ff9800' : '#2196f3',
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      display: 'inline-block',
                      textTransform: 'capitalize'
                    }}>
                      {row.status}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Button 
                      size="small"
                      variant="outlined" 
                      color="primary" 
                      onClick={() => handleEditClick(row)} 
                      sx={{ mr: 1 }}
                    >
                      Ubah
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      color="success"
                      onClick={() => handlePaymentClick(row)}
                    >
                      Cetak
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={totalItems}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[10, 20, 50]}
      />

      <BackToDashboardButton />

      {selectedData && (
        <Dialog open={open} onClose={() => setOpen(false)}>
          <DialogTitle>Ubah Status Pendaftaran</DialogTitle>
          <DialogContent>
            <FormControl fullWidth margin="dense" sx={{ mt: 1 }}>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                name="status"
                value={selectedData.status}
                onChange={handleChange}
              >
                <MenuItem value="Pendaftaran">Pendaftaran</MenuItem>
                <MenuItem value="Dalam Pengerjaan">Dalam Pengerjaan</MenuItem>
                <MenuItem value="Selesai">Selesai</MenuItem>
                <MenuItem value="Batal">Batal</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} color="secondary">Batal</Button>
            <Button onClick={handleSave} color="primary">Simpan</Button>
          </DialogActions>
        </Dialog>
      )}

      {paymentData && (
        <Dialog open={openPayment} onClose={() => setOpenPayment(false)}>
          <DialogTitle>Konfirmasi Pembayaran</DialogTitle>
          <DialogContent>
            <Typography>
              Apakah Anda yakin ingin melakukan pembayaran sebesar{' '}
              <strong>Rp {paymentData.totalBiaya.toLocaleString()}</strong> untuk
              pelanggan <strong>{paymentData.nama}</strong>?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenPayment(false)} color="secondary">Batal</Button>
            <Button onClick={handlePaymentSave} color="primary">Bayar</Button>
            <Button onClick={generatePDF} color="primary" variant="outlined">Cetak Struk</Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog({ open: false, action: null, data: null })}>
        <DialogTitle>Konfirmasi</DialogTitle>
        <DialogContent>
          <Typography>{confirmDialog.message}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog({ open: false, action: null, data: null })}>Batal</Button>
          <Button onClick={handleConfirmAction} variant="contained" color="primary">Ya, Lanjutkan</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default TablePendaftaran;