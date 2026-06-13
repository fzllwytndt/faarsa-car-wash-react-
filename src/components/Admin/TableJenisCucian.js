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

function TabelJenisCucian() {
  const [jenisCucian, setJenisCucian] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '' });
  const [newJenis, setNewJenis] = useState('');
  const [newBiaya, setNewBiaya] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => { fetchJenis(); }, [page, rowsPerPage]);

  const fetchJenis = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/jenis-cucian?page=${page + 1}&limit=${rowsPerPage}`);
      if (!res.ok) throw new Error('Gagal mengambil data');
      const payload = await res.json();
      const rows = payload.rows || [];
      setJenisCucian(rows);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data jenis cucian', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (cuci = null) => {
    if (cuci) {
      setNewJenis(cuci.nama);
      setNewBiaya(cuci.biaya.toString());
      setIsEditing(true);
      setEditId(cuci.id);
    } else {
      setNewJenis('');
      setNewBiaya('');
      setIsEditing(false);
      setEditId(null);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setNewJenis('');
    setNewBiaya('');
    setIsEditing(false);
    setEditId(null);
  };

  const handleSave = async () => {
    if (!newJenis.trim() || newJenis.trim().length < 2) {
      showNotification('Nama jenis cucian harus minimal 2 karakter', 'warning');
      return;
    }
    if (!newBiaya || parseInt(newBiaya) < 1000) {
      showNotification('Biaya harus minimal Rp 1.000', 'warning');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing 
        ? `http://localhost:4000/api/jenis-cucian/${editId}`
        : 'http://localhost:4000/api/jenis-cucian';
      
      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: newJenis.trim(), biaya: parseInt(newBiaya), is_active: true })
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menyimpan data', 'error');
        return;
      }

      showNotification(data.message || `Jenis cucian berhasil ${isEditing ? 'diperbarui' : 'ditambahkan'}`, 'success');
      handleClose();
      fetchJenis();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menyimpan data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (cuci) => {
    setDeleteConfirm({ open: true, id: cuci.id, name: cuci.nama });
  };

  const handleDeleteConfirm = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/jenis-cucian/${deleteConfirm.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menghapus data', 'error');
        return;
      }

      showNotification(data.message || 'Jenis cucian berhasil dihapus', 'success');
      setDeleteConfirm({ open: false, id: null, name: '' });
      fetchJenis();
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
      <Typography variant="h5" gutterBottom>Data Jenis Cucian</Typography>
      <Button variant="contained" color="success" style={{ marginBottom: '10px' }} onClick={() => handleOpen()} disabled={loading}>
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
                <TableCell><strong>Jenis Cucian</strong></TableCell>
                <TableCell><strong>Biaya</strong></TableCell>
                <TableCell align="center"><strong>Aksi</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {jenisCucian.map((cuci, index) => (
                <TableRow key={cuci.id}>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{cuci.nama}</TableCell>
                  <TableCell>Rp {cuci.biaya.toLocaleString('id-ID')}</TableCell>
                  <TableCell align="center">
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      style={{ marginRight: '5px' }}
                      onClick={() => handleOpen(cuci)}
                      disabled={loading}
                    >
                      Ubah
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      onClick={() => handleDeleteClick(cuci)}
                      disabled={loading}
                    >
                      Hapus
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {jenisCucian.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center">Tidak ada data</TableCell>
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
        <DialogTitle>{isEditing ? "Ubah Jenis Cucian" : "Tambah Jenis Cucian"}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {isEditing ? "Ubah jenis cucian dan biaya." : "Masukkan jenis cucian dan biaya baru."}
          </DialogContentText>
          <TextField
            autoFocus
            margin="dense"
            label="Jenis Cucian"
            fullWidth
            variant="outlined"
            value={newJenis}
            onChange={(e) => setNewJenis(e.target.value)}
            disabled={loading}
          />
          <TextField
            margin="dense"
            label="Biaya (Rp)"
            type="number"
            fullWidth
            variant="outlined"
            value={newBiaya}
            onChange={(e) => setNewBiaya(e.target.value)}
            disabled={loading}
            helperText="Minimal Rp 1.000"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>Batal</Button>
          <Button onClick={handleSave} color="primary" disabled={loading}>
            {loading ? <CircularProgress size={20} /> : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, id: null, name: '' })}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus jenis cucian "{deleteConfirm.name}"?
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

export default TabelJenisCucian;
