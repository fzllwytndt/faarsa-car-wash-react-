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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  CircularProgress,
  TablePagination,
} from '@mui/material';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TableTransaksi() {
  const [data, setData] = useState([]);
  const [open, setOpen] = useState(false);
  const [selectedData, setSelectedData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, data: null });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const { showNotification } = useNotification();

  useEffect(() => { fetchTransaksi(); }, [page, rowsPerPage]);

  const fetchTransaksi = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/transaksi?page=${page + 1}&limit=${rowsPerPage}`);
      if (!res.ok) throw new Error('Gagal mengambil data transaksi');
      const payload = await res.json();
      const rows = payload.rows || [];
      setTotalItems(Number(payload.pagination?.totalItems || 0));
      setData(rows.map(r => ({
        id: r.id,
        noAntrian: r.queue_no,
        noNota: r.invoice_no,
        nama: r.name,
        total: parseInt(r.total),
        status: r.status,
        penanggungJawab: r.responsible_user_id || '-'
      })));
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data transaksi', 'error');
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

  const handleSave = () => {
    setConfirmDialog({
      open: true,
      data: selectedData,
      message: `Ubah status transaksi menjadi "${selectedData.status}"?`
    });
  };

  const handleConfirmSave = async () => {
    setConfirmDialog({ open: false, data: null });
    try {
      const response = await fetch(`http://localhost:4000/api/transaksi/${selectedData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: selectedData.status })
      });
      if (!response.ok) throw new Error('Gagal memperbarui status transaksi');
      await fetchTransaksi();
      setOpen(false);
      showNotification('Status transaksi berhasil diperbarui', 'success');
    } catch (err) {
      console.error(err);
      showNotification('Gagal memperbarui status: ' + err.message, 'error');
    }
  };

  const handleEditClick = (rowData) => {
    setSelectedData(rowData);
    setOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSelectedData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <Box sx={{ padding: 4 }}>
      <Typography variant="h5" gutterBottom>Data Tabel Transaksi</Typography>
      <TableContainer component={Paper} sx={{ boxShadow: 3, borderRadius: 2, mt: 2 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>No</TableCell>
              <TableCell>Nomor Antrian</TableCell>
              <TableCell>No. Nota</TableCell>
              <TableCell>Nama</TableCell>
              <TableCell>Total (Rp)</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Penanggung Jawab Cuci</TableCell>
              <TableCell>Aksi</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row, index) => (
              <TableRow key={row.id}>
                <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                <TableCell>{row.noAntrian}</TableCell>
                <TableCell>{row.noNota}</TableCell>
                <TableCell>{row.nama}</TableCell>
                <TableCell>Rp {row.total.toLocaleString()}</TableCell>
                <TableCell>
                  <Box
                    component="span"
                    sx={{
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      color: row.status === 'Lunas' ? 'green' : 'red',
                      bgcolor: row.status === 'Lunas' ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
                      fontWeight: 'bold',
                    }}
                  >
                    {row.status}
                  </Box>
                </TableCell>
                <TableCell>{row.penanggungJawab}</TableCell>
                <TableCell>
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={() => handleEditClick(row)}
                    sx={{ mr: 1 }}
                  >
                    Ubah Status
                  </Button>
                </TableCell>
              </TableRow>
            ))}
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

      {/* Dialog Edit Status */}
      {selectedData && (
        <Dialog open={open} onClose={() => setOpen(false)}>
          <DialogTitle>Ubah Status Pembayaran</DialogTitle>
          <DialogContent>
            <FormControl fullWidth margin="dense" sx={{ mt: 1 }}>
              <InputLabel>Status</InputLabel>
              <Select
                label="Status"
                name="status"
                value={selectedData.status}
                onChange={handleChange}
              >
                <MenuItem value="Lunas">Lunas</MenuItem>
                <MenuItem value="Belum Lunas">Belum Lunas</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} color="secondary">
              Batal
            </Button>
            <Button onClick={handleSave} color="primary">
              Simpan
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog({ open: false, data: null })}>
        <DialogTitle>Konfirmasi</DialogTitle>
        <DialogContent>
          <Typography>{confirmDialog.message}</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog({ open: false, data: null })}>Batal</Button>
          <Button onClick={handleConfirmSave} variant="contained" color="primary">Ya, Lanjutkan</Button>
        </DialogActions>
      </Dialog>

      <BackToDashboardButton />
    </Box>
  );
}

export default TableTransaksi;