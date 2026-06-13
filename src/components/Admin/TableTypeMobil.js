import React, { useState, useEffect } from 'react';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  CircularProgress,
  Box,
  TablePagination
} from '@mui/material';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TabelTipeMobil() {
  const [tipeMobil, setTipeMobil] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '' });
  const [newTipe, setNewTipe] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => { fetchTypes(); }, [page, rowsPerPage]);

  const fetchTypes = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/type-mobil?page=${page + 1}&limit=${rowsPerPage}`);
      if (!res.ok) throw new Error('Gagal mengambil data');
      const payload = await res.json();
      const rows = payload.rows || [];
      setTipeMobil(rows);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data tipe mobil', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (tipe = null) => {
    if (tipe) {
      setNewTipe(tipe.name);
      setIsEditing(true);
      setEditId(tipe.id);
    } else {
      setNewTipe('');
      setIsEditing(false);
      setEditId(null);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setNewTipe('');
    setIsEditing(false);
    setEditId(null);
  };

  const handleSave = async () => {
    if (!newTipe.trim() || newTipe.trim().length < 2) {
      showNotification('Nama tipe mobil harus minimal 2 karakter', 'warning');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing 
        ? `http://localhost:4000/api/type-mobil/${editId}`
        : 'http://localhost:4000/api/type-mobil';
      
      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTipe.trim() })
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menyimpan data', 'error');
        return;
      }

      showNotification(data.message || `Tipe mobil berhasil ${isEditing ? 'diperbarui' : 'ditambahkan'}`, 'success');
      handleClose();
      fetchTypes();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menyimpan data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (tipe) => {
    setDeleteConfirm({ open: true, id: tipe.id, name: tipe.name });
  };

  const handleDeleteConfirm = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/type-mobil/${deleteConfirm.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menghapus data', 'error');
        return;
      }

      showNotification(data.message || 'Tipe mobil berhasil dihapus', 'success');
      setDeleteConfirm({ open: false, id: null, name: '' });
      fetchTypes();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menghapus data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <div>
      <Typography variant="h5" gutterBottom>Data Tipe Mobil</Typography>
      <Button
        variant="contained"
        color="success"
        style={{ marginBottom: '10px' }}
        onClick={() => handleOpen()}
        disabled={loading}
      >
        + Tambah Data
      </Button>

      {loading && !open && !deleteConfirm.open ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>No</strong></TableCell>
                <TableCell><strong>Tipe Mobil</strong></TableCell>
                <TableCell align="center"><strong>Aksi</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tipeMobil.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell align="center">
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={() => handleOpen(item)}
                      disabled={loading}
                      style={{ marginRight: '5px' }}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      onClick={() => handleDeleteClick(item)}
                      disabled={loading}
                    >
                      Hapus
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {tipeMobil.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} align="center">
                    Tidak ada data
                  </TableCell>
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
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>{isEditing ? "Ubah Tipe Mobil" : "Tambah Tipe Mobil"}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {isEditing ? "Ubah tipe mobil yang sudah ada." : "Masukkan tipe mobil baru."}
          </DialogContentText>
          <TextField
            autoFocus
            margin="dense"
            label="Tipe Mobil"
            fullWidth
            variant="outlined"
            value={newTipe}
            onChange={(e) => setNewTipe(e.target.value)}
            disabled={loading}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>Batal</Button>
          <Button onClick={handleSave} color="primary" disabled={loading}>
            {loading ? <CircularProgress size={20} /> : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, id: null, name: '' })}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus tipe mobil "{deleteConfirm.name}"?
          </DialogContentText>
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
    </div>
  );
}

export default TabelTipeMobil;
