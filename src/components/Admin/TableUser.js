import React, { useState, useEffect } from 'react';
import { 
  Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, 
  Typography, Dialog, DialogActions, DialogContent, DialogTitle, TextField,
  CircularProgress, Box, MenuItem, Select, FormControl, InputLabel, Chip, TablePagination
} from '@mui/material';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TabelDataPengguna() {
  const [pengguna, setPengguna] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null, name: '' });
  const [formData, setFormData] = useState({ 
    id: null, name: '', username: '', password: '', role: 'staff', email: '', phone: '', status: 'active' 
  });
  const [isEditing, setIsEditing] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => { fetchUsers(); }, [page, rowsPerPage]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/users?page=${page + 1}&limit=${rowsPerPage}`);
      if (!res.ok) throw new Error('Gagal mengambil data');
      const payload = await res.json();
      const rows = payload.rows || [];
      setPengguna(rows);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data pengguna', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleClickOpen = (user = null) => {
    if (user) {
      setFormData({ 
        id: user.id, 
        name: user.name, 
        username: user.username,
        password: '', // password tidak ditampilkan saat edit
        role: user.role, 
        email: user.email || '', 
        phone: user.phone || '', 
        status: user.status 
      });
      setIsEditing(true);
    } else {
      setFormData({ 
        id: null, name: '', username: '', password: '', role: 'staff', email: '', phone: '', status: 'active' 
      });
      setIsEditing(false);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setFormData({ id: null, name: '', username: '', password: '', role: 'staff', email: '', phone: '', status: 'active' });
    setIsEditing(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = async () => {
    if (!formData.name || formData.name.trim().length < 2) {
      showNotification('Nama harus minimal 2 karakter', 'warning');
      return;
    }
    if (!formData.username || formData.username.trim().length < 3) {
      showNotification('Username harus minimal 3 karakter', 'warning');
      return;
    }
    if (!isEditing && (!formData.password || formData.password.length < 6)) {
      showNotification('Password harus minimal 6 karakter', 'warning');
      return;
    }

    setLoading(true);
    try {
      const url = isEditing 
        ? `http://localhost:4000/api/users/${formData.id}`
        : 'http://localhost:4000/api/users';
      
      const payload = isEditing 
        ? { name: formData.name, role: formData.role, email: formData.email, phone: formData.phone, status: formData.status }
        : formData;

      const res = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menyimpan data', 'error');
        return;
      }

      showNotification(data.message || `Pengguna berhasil ${isEditing ? 'diperbarui' : 'ditambahkan'}`, 'success');
      handleClose();
      fetchUsers();
    } catch (err) {
      console.error(err);
      showNotification('Terjadi kesalahan saat menyimpan data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (user) => {
    setDeleteConfirm({ open: true, id: user.id, name: user.name });
  };

  const handleDeleteConfirm = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/users/${deleteConfirm.id}`, {
        method: 'DELETE'
      });

      const data = await res.json();

      if (!res.ok) {
        showNotification(data.message || 'Gagal menghapus data', 'error');
        return;
      }

      showNotification(data.message || 'Pengguna berhasil dihapus', 'success');
      setDeleteConfirm({ open: false, id: null, name: '' });
      fetchUsers();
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
      <Typography variant="h5" gutterBottom>Data Pengguna</Typography>
      <Button 
        variant="contained" 
        color="success" 
        style={{ marginBottom: '10px' }} 
        onClick={() => handleClickOpen()}
        disabled={loading}
      >
        + Tambah Pengguna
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
                <TableCell><strong>Nama</strong></TableCell>
                <TableCell><strong>Username</strong></TableCell>
                <TableCell><strong>Role</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>No. HP</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell align="center"><strong>Aksi</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pengguna.map((user, index) => (
                <TableRow key={user.id}>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>
                    <Chip 
                      label={user.role} 
                      color={user.role === 'admin' ? 'error' : 'primary'} 
                      size="small" 
                    />
                  </TableCell>
                  <TableCell>{user.email || '-'}</TableCell>
                  <TableCell>{user.phone || '-'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={user.status === 'active' ? 'Aktif' : 'Nonaktif'} 
                      color={user.status === 'active' ? 'success' : 'default'} 
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Button 
                      variant="contained" 
                      color="primary" 
                      size="small"
                      style={{ marginRight: '5px' }} 
                      onClick={() => handleClickOpen(user)}
                      disabled={loading}
                    >
                      Ubah
                    </Button>
                    <Button 
                      variant="contained" 
                      color="error" 
                      size="small"
                      onClick={() => handleDeleteClick(user)}
                      disabled={loading}
                    >
                      Hapus
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {pengguna.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center">Tidak ada data</TableCell>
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

      {/* Dialog Tambah/Edit */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{isEditing ? "Ubah Pengguna" : "Tambah Pengguna"}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Nama"
            name="name"
            fullWidth
            variant="outlined"
            value={formData.name}
            onChange={handleChange}
            disabled={loading}
            required
          />
          <TextField
            margin="dense"
            label="Username"
            name="username"
            fullWidth
            variant="outlined"
            value={formData.username}
            onChange={handleChange}
            disabled={loading || isEditing}
            required
            helperText={isEditing ? "Username tidak dapat diubah" : ""}
          />
          {!isEditing && (
            <TextField
              margin="dense"
              label="Password"
              name="password"
              type="password"
              fullWidth
              variant="outlined"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
              required
              helperText="Minimal 6 karakter"
            />
          )}
          <FormControl fullWidth margin="dense">
            <InputLabel>Role</InputLabel>
            <Select
              name="role"
              value={formData.role}
              onChange={handleChange}
              disabled={loading}
              label="Role"
            >
              <MenuItem value="admin">Admin</MenuItem>
              <MenuItem value="staff">Staff</MenuItem>
            </Select>
          </FormControl>
          <TextField
            margin="dense"
            label="Email"
            name="email"
            type="email"
            fullWidth
            variant="outlined"
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
          />
          <TextField
            margin="dense"
            label="No. HP"
            name="phone"
            fullWidth
            variant="outlined"
            value={formData.phone}
            onChange={handleChange}
            disabled={loading}
          />
          <FormControl fullWidth margin="dense">
            <InputLabel>Status</InputLabel>
            <Select
              name="status"
              value={formData.status}
              onChange={handleChange}
              disabled={loading}
              label="Status"
            >
              <MenuItem value="active">Aktif</MenuItem>
              <MenuItem value="inactive">Nonaktif</MenuItem>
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

      {/* Delete Confirmation */}
      <Dialog open={deleteConfirm.open} onClose={() => setDeleteConfirm({ open: false, id: null, name: '' })}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <Typography>
            Apakah Anda yakin ingin menghapus pengguna "{deleteConfirm.name}"?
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
    </div>
  );
}

export default TabelDataPengguna;
