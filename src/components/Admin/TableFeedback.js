import React from 'react';
import { Table } from 'react-bootstrap';
import BackToDashboardButton from './BackToDashboardButton';

const TabelFeedback = () => {
  const [rows, setRows] = React.useState([]);
  const [page, setPage] = React.useState(1);
  const [limit] = React.useState(10);
  const [totalPages, setTotalPages] = React.useState(1);

  React.useEffect(() => { fetchFeedback(); }, [page]);

  const fetchFeedback = async () => {
    try {
      const res = await fetch(`http://localhost:4000/api/feedback?page=${page}&limit=${limit}`);
      const payload = await res.json();
      setRows(payload.rows || []);
      setTotalPages(Number(payload.pagination?.totalPages || 1));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="container mt-4">
      <h5>Data Kritik dan Saran</h5>
      <div className="table-responsive">
        <Table striped bordered hover>
          <thead>
            <tr>
              <th>No.</th>
              <th>Nama</th>
              <th>Email</th>
              <th>Pesan</th>
              <th>Point Kebersihan</th>
              <th>Point Keramahan</th>
              <th>Point Ketelitian</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item, index) => (
              <tr key={item.id}>
                <td>{((page - 1) * limit) + index + 1}</td>
                <td>{item.nama}</td>
                <td>{item.email || '-'}</td>
                <td>{item.pesan}</td>
                <td>{item.point_kebersihan}</td>
                <td>{item.point_keramahan}</td>
                <td>{item.point_ketelitian}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="d-flex justify-content-between">
          <span>Menampilkan {rows.length} data</span>
          <nav aria-label="Page navigation example">
            <ul className="pagination pagination-sm">
              <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
                <button className="page-link" onClick={() => setPage((prev) => Math.max(1, prev - 1))}>Sebelumnya</button>
              </li>
              <li className="page-item active">
                <span className="page-link">{page}</span>
              </li>
              <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
                <button className="page-link" onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}>Berikutnya</button>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <BackToDashboardButton />
    </div>
  );
};

export default TabelFeedback;
