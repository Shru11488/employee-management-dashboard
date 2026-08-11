export function Pagination({ page, totalPages, totalItems, perPage, onPageChange }) {
  return (
    <div className="pagination">
      <span>
        Showing {totalItems ? (page - 1) * perPage + 1 : 0}-{Math.min(page * perPage, totalItems)} of {totalItems}
      </span>
      <div>
        <button className="secondary-button" disabled={page === 1} onClick={() => onPageChange(page - 1)}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button className="secondary-button" disabled={page === totalPages} onClick={() => onPageChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}
