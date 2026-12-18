import { DashboardToolbar } from "../components/DashboardToolbar";
import { EmployeeProfile } from "../components/EmployeeProfile";
import { EmployeeTable } from "../components/EmployeeTable";
import { PageHeader } from "../components/PageHeader";
import { Pagination } from "../components/Pagination";
import { PER_PAGE } from "../constants/appConstants";

export function EmployeesPage({
  canManage,
  department,
  employees,
  filteredCount,
  loading,
  onDelete,
  onDepartmentChange,
  onEdit,
  onExport,
  onPageChange,
  onSearchChange,
  onStatusChange,
  onSelectEmployee,
  onSort,
  page,
  search,
  selectedEmployee,
  sort,
  status,
  totalPages,
}) {
  return (
    <>
      <PageHeader
        eyebrow="Directory"
        title="Employees"
        description={canManage ? "Manage employee records, contact details, salary data, and profile documents." : "View team contact details and job roles."}
      />

      <div className="split-layout">
        <section className="panel">
          <DashboardToolbar
            canExport={canManage}
            search={search}
            department={department}
            status={status}
            onSearchChange={onSearchChange}
            onDepartmentChange={onDepartmentChange}
            onStatusChange={onStatusChange}
            onExport={onExport}
          />

          {loading ? (
            <div className="empty-state">Loading employee records...</div>
          ) : employees.length ? (
            <EmployeeTable
              employees={employees}
              canManage={canManage}
              sort={sort}
              onSort={onSort}
              onEdit={onEdit}
              onDelete={onDelete}
              onSelect={onSelectEmployee}
            />
          ) : (
            <div className="empty-state">No employees match the current filters.</div>
          )}

          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filteredCount}
            perPage={PER_PAGE}
            onPageChange={onPageChange}
          />
        </section>

        <EmployeeProfile canManage={canManage} employee={selectedEmployee} />
      </div>
    </>
  );
}
