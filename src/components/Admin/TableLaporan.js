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
  TextField,
  Stack,
  Box,
  CircularProgress,
  Card,
  CardContent,
  Grid,
  MenuItem,
  TablePagination
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import PrintIcon from '@mui/icons-material/Print';
import SearchIcon from '@mui/icons-material/Search';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import BackToDashboardButton from './BackToDashboardButton';
import { useNotification } from '../../context/NotificationContext';

function TableLaporan() {
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState(dayjs().subtract(1, 'month'));
  const [endDate, setEndDate] = useState(dayjs());
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [serviceOptions, setServiceOptions] = useState([]);
  const [typeOptions, setTypeOptions] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [appliedFilters, setAppliedFilters] = useState(false);
  const [summary, setSummary] = useState({ transactions: 0, revenue: 0, average: 0, lunas: 0, belumLunas: 0 });
  const { showNotification } = useNotification();

  useEffect(() => {
    fetchData(appliedFilters, page, rowsPerPage);
  }, [appliedFilters, page, rowsPerPage]);

  const fetchData = async (useFilters = false, pageValue = page, limitValue = rowsPerPage) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (useFilters) {
        if (startDate) params.append('startDate', startDate.format('YYYY-MM-DD'));
        if (endDate) params.append('endDate', endDate.format('YYYY-MM-DD'));
        if (statusFilter) params.append('status', statusFilter);
        if (serviceFilter) params.append('service', serviceFilter);
        if (typeFilter) params.append('type', typeFilter);
      }
      params.append('page', String(pageValue + 1));
      params.append('limit', String(limitValue));
      const url = `http://localhost:4000/api/laporan${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Gagal mengambil data');
      const payload = await res.json();
      setFilteredData(payload.rows || []);
      setTotalItems(Number(payload.pagination?.totalItems || 0));
      setSummary(payload.summary || { transactions: 0, revenue: 0, average: 0, lunas: 0, belumLunas: 0 });

      setServiceOptions(payload.filterOptions?.serviceOptions || []);
      setTypeOptions(payload.filterOptions?.typeOptions || []);
    } catch (err) {
      console.error(err);
      showNotification('Gagal mengambil data laporan', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterData = () => {
    if (!startDate || !endDate) {
      showNotification('Pilih rentang tanggal terlebih dahulu', 'warning');
      return;
    }
    setAppliedFilters(true);
    setPage(0);
    fetchData(true, 0, rowsPerPage);
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const calculateStats = () => {
    const total = Number(summary.revenue || 0);
    const count = Number(summary.transactions || 0);
    const lunas = Number(summary.lunas || 0);
    const belumLunas = Number(summary.belumLunas || 0);
    const average = Number(summary.average || 0);
    return { total, count, lunas, belumLunas, average };
  };

  const stats = calculateStats();

  const handlePrintPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(255, 111, 0);
    doc.rect(0, 0, doc.internal.pageSize.width, 35, 'F');
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text('Laporan Transaksi FAARSA Car Wash', 14, 15);
    doc.setFontSize(10);
    doc.text(`Periode: ${startDate.format('DD/MM/YYYY')} - ${endDate.format('DD/MM/YYYY')}`, 14, 25);

    // Summary Statistics
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text('Ringkasan:', 14, 45);
    doc.setFontSize(10);
    doc.text(`Total Transaksi: ${stats.count}`, 14, 52);
    doc.text(`Lunas: ${stats.lunas} | Belum Lunas: ${stats.belumLunas}`, 14, 58);
    doc.text(`Total Pendapatan: Rp ${stats.total.toLocaleString('id-ID')}`, 14, 64);
    doc.text(`Rata-rata per Transaksi: Rp ${stats.average.toLocaleString('id-ID')}`, 14, 70);

    // Table
    doc.autoTable({
      startY: 78,
      head: [['No', 'No. Antrian', 'Nama', 'Total', 'Status', 'Tanggal']],
      body: filteredData.map((row, index) => [
        index + 1,
        row.queue_no,
        row.name,
        `Rp ${parseInt(row.total).toLocaleString('id-ID')}`,
        row.status,
        dayjs(row.created_at).format('DD/MM/YYYY HH:mm')
      ]),
      theme: 'grid',
      headStyles: { fillColor: [255, 111, 0], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.text('Dicetak pada: ' + dayjs().format('DD/MM/YYYY HH:mm'), 14, doc.internal.pageSize.height - 10);
    doc.save(`Laporan_Transaksi_${dayjs().format('YYYYMMDD')}.pdf`);
    showNotification('Laporan berhasil dicetak', 'success');
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" gutterBottom>Laporan Transaksi</Typography>

      {/* Statistics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="primary">{stats.count}</Typography>
              <Typography variant="body2" color="textSecondary">Total Transaksi</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="success.main">Rp {stats.total.toLocaleString('id-ID')}</Typography>
              <Typography variant="body2" color="textSecondary">Total Pendapatan</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="info.main">Rp {stats.average.toLocaleString('id-ID')}</Typography>
              <Typography variant="body2" color="textSecondary">Rata-rata Transaksi</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="success.main">{stats.lunas} / {stats.belumLunas}</Typography>
              <Typography variant="body2" color="textSecondary">Lunas / Belum Lunas</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Stack direction="row" spacing={2} alignItems="center" mb={2} flexWrap="wrap">
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DatePicker
            label="Mulai Tanggal"
            value={startDate}
            onChange={(newValue) => setStartDate(newValue)}
            renderInput={(params) => <TextField {...params} />}
          />
          <DatePicker
            label="Sampai Tanggal"
            value={endDate}
            onChange={(newValue) => setEndDate(newValue)}
            renderInput={(params) => <TextField {...params} />}
          />
        </LocalizationProvider>
        <TextField
          select
          label="Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">Semua</MenuItem>
          <MenuItem value="Lunas">Lunas</MenuItem>
          <MenuItem value="Belum Lunas">Belum Lunas</MenuItem>
        </TextField>
        <TextField
          select
          label="Layanan"
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">Semua</MenuItem>
          {serviceOptions.map((item) => (
            <MenuItem key={item} value={item}>{item}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Tipe Mobil"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">Semua</MenuItem>
          {typeOptions.map((item) => (
            <MenuItem key={item} value={item}>{item}</MenuItem>
          ))}
        </TextField>
        <Button 
          variant="contained" 
          color="warning" 
          startIcon={<SearchIcon />} 
          onClick={handleFilterData}
          disabled={loading}
        >
          Filter Data
        </Button>
        <Button 
          variant="contained" 
          color="success" 
          startIcon={<PrintIcon />} 
          onClick={handlePrintPDF}
          disabled={loading || filteredData.length === 0}
        >
          Cetak PDF
        </Button>
      </Stack>

      {loading ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>No</strong></TableCell>
                <TableCell><strong>No. Antrian</strong></TableCell>
                <TableCell><strong>No. Nota</strong></TableCell>
                <TableCell><strong>Nama</strong></TableCell>
                <TableCell><strong>Total Biaya</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Tanggal</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredData.map((row, index) => (
                <TableRow key={row.id}>
                  <TableCell>{(page * rowsPerPage) + index + 1}</TableCell>
                  <TableCell>{row.queue_no}</TableCell>
                  <TableCell>{row.invoice_no}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>Rp {parseInt(row.total).toLocaleString('id-ID')}</TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        color: row.status === 'Lunas' ? 'success.main' : 'warning.main',
                        fontWeight: 'bold'
                      }}
                    >
                      {row.status}
                    </Typography>
                  </TableCell>
                  <TableCell>{dayjs(row.created_at).format('DD/MM/YYYY HH:mm')}</TableCell>
                </TableRow>
              ))}
              {filteredData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    Tidak ada data untuk periode yang dipilih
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

      <BackToDashboardButton />
    </Box>
  );
}

export default TableLaporan;
