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
  TextField,
  Box,
  CircularProgress,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  TablePagination
} from '@mui/material';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TableCustomer() {
  const [data, setData] = useState([]);
  const [typeMobil, setTypeMobil] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '' });
  const [selectedData, setSelectedData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => { 
    fetchCustomers(); 
    fetchTypeMobil();
  }, [page, rowsPerPage]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/customers?page=${page + 1}&limit=${rowsPerPage}`);
      if (!res.ok) throw new Error('Gagal mengambil data');
      const payload = await res.json();
      const rows = payload.rows || [];
      setData(rows);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data pelanggan', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchTypeMobil = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/type-mobil');
      if (!res.ok) throw new Error('Gagal mengambil tipe mobil');
      const rows = await res.json();
      setTypeMobil(rows);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpen = (customer = null) => {
    if (customer) {
      setSelectedData({
        id: customer.id,
        name: customer.name,
        phone: customer.phone || '',
        address: customer.address || '',
        license_plate: customer.license_plate,
        type_mobil_id: customer.type_mobil_id || ''
      });
      setIsEditing(true);
    } else {
      setSelectedData({
        name: '',
        phone: '',
        address: '',
        license_plate: '',
        type_mobil_id: ''
      });
      setIsEditing(false);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setSelectedData(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!selectedData.name || selectedData.name.trim().length < 2) {
      showNotification('Nama harus minimal 2 karakter', 'warning');
      return;
    }
    if (!selectedData.phone || !/^[0-9\-\+\(\)\s]+$/.test(selectedData.phone)) {
      showNotification('Nomor HP tidak valid', 'warning');
      return;
    }
    if (!selectedData.license_plate || selectedData.license_plate.trim().length < 3) {
      showNotification('Plat nomor harus minimal 3 karakter', 'warning');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing 
        ? `http://localhost:4000/api/customers/${selectedData.id}`
        : 'http://localhost:4000/api/customers';
      
      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedData)
      });

      const responseData = await res.json();

      if (!res.ok) {
        showNotification(responseData.message || 'Gagal menyimpan data', 'error');
        return;
      }

      showNotification(responseData.message || `Pelanggan berhasil ${isEditing ? 'diperbarui' : 'ditambahkan'}`, 'success');
      handleClose();
      fetchCustomers();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menyimpan data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (customer) => {
    setDeleteConfirm({ open: true, id: customer.id, name: customer.name });
  };

  const handleDeleteConfirm = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/customers/${deleteConfirm.id}`, {
        method: 'DELETE'
      });

      const responseData = await res.json();

      if (!res.ok) {
        showNotification(responseData.message || 'Gagal menghapus data', 'error');
        return;
      }

      showNotification(responseData.message || 'Pelanggan berhasil dihapus', 'success');
      setDeleteConfirm({ open: false, id: null, name: '' });
      fetchCustomers();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menghapus data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSelectedData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box sx={{ padding: 4 }}>
      <Typography variant="h5" gutterBottom>Data Pelanggan</Typography>
      <Button 
        variant="contained" 
        color="success" 
        onClick={() => handleOpen()} 
        disabled={loading}
        sx={{ mb: 2 }}
      >
        + Tambah Pelanggan
      </Button>

      {loading && !open && !deleteConfirm.open ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} sx={{ boxShadow: 3, borderRadius: 2 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>No</strong></TableCell>
                <TableCell><strong>Nama</strong></TableCell>
                <TableCell><strong>No. HP</strong></TableCell>
                <TableCell><strong>Alamat</strong></TableCell>
                <TableCell><strong>Nomor Plat</strong></TableCell>
                <TableCell><strong>Tipe Mobil</strong></TableCell>
                <TableCell align="center"><strong>Aksi</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.map((row, index) => (
                <TableRow key={row.id}>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.phone || '-'}</TableCell>
                  <TableCell>{row.address || '-'}</TableCell>
                  <TableCell>{row.license_plate}</TableCell>
                  <TableCell>{row.type_name || '-'}</TableCell>
                  <TableCell align="center">
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={() => handleOpen(row)}
                      disabled={loading}
                      sx={{ mr: 1 }}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      onClick={() => handleDeleteClick(row)}
                      disabled={loading}
                    >
                      Hapus
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">Tidak ada data</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <TablePagination
        component="div"
        count={totalItems}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[10, 20, 50]}
      />

      {/* Dialog Add/Edit */}
      {selectedData && (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
          <DialogTitle>{isEditing ? 'Ubah Pelanggan' : 'Tambah Pelanggan'}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Nama"
              name="name"
              value={selectedData.name}
              onChange={handleChange}
              fullWidth
              variant="outlined"
              disabled={loading}
              required
            />
            <TextField
              margin="dense"
              label="No. HP"
              name="phone"
              value={selectedData.phone}
              onChange={handleChange}
              fullWidth
              variant="outlined"
              disabled={loading}
              required
              helperText="Contoh: 081234567890"
            />
            <TextField
              margin="dense"
              label="Alamat"
              name="address"
              value={selectedData.address}
              onChange={handleChange}
              fullWidth
              variant="outlined"
              disabled={loading}
              multiline
              rows={2}
            />
            <TextField
              margin="dense"
              label="Nomor Plat"
              name="license_plate"
              value={selectedData.license_plate}
              onChange={handleChange}
              fullWidth
              variant="outlined"
              disabled={loading}
              required
              helperText="Contoh: B 1234 ABC"
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Tipe Mobil</InputLabel>
              <Select
                name="type_mobil_id"
                value={selectedData.type_mobil_id}
                onChange={handleChange}
                disabled={loading}
                label="Tipe Mobil"
              >
                <MenuItem value=""><em>Pilih Tipe Mobil</em></MenuItem>
                {typeMobil.map(type => (
                  <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose} disabled={loading}>Batal</Button>
            <Button onClick={handleSave} color="primary" disabled={loading}>
              {loading ? <CircularProgress size={20} /> : 'Simpan'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Delete Confirmation */}
      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, id: null, name: '' })}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <Typography>
            Apakah Anda yakin ingin menghapus pelanggan "{deleteConfirm.name}"?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm({ open: false, id: null, name: '' })} disabled={loading}>
            Batal
          </Button>
          <Button onClick={handleDeleteConfirm} color="error" disabled={loading}>
            {loading ? <CircularProgress size={20} /> : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>

      <BackToDashboardButton />
    </Box>
  );
}

export default TableCustomer;
