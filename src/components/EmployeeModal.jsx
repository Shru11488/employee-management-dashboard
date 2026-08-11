import { useState } from "react";
import { DEPARTMENTS } from "../constants/appConstants";
import { createEmployee, getInitials, validateEmployee } from "../lib/employeeUtils";
import { Field } from "./Field";

export function EmployeeModal({ employee, employees, onClose, onSave }) {
  const isEdit = Boolean(employee);
  const [form, setForm] = useState(() => employee || createEmployee());
  const [errors, setErrors] = useState({});

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function setPhoto(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setField("photo", reader.result);
    reader.readAsDataURL(file);
  }

  function submit(event) {
    event.preventDefault();
    const nextErrors = validateEmployee(form, employees, isEdit ? employee.id : null);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSave({ ...form, salary: Number(form.salary) }, isEdit);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={isEdit ? "Edit employee" : "Add employee"}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">{isEdit ? "Edit employee" : "New employee"}</p>
            <h2>{isEdit ? form.fullName : "Add employee"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">x</button>
        </div>

        <div className="photo-row">
          <div className="avatar avatar-lg">{form.photo ? <img src={form.photo} alt="" /> : getInitials(form.fullName)}</div>
          <label className="secondary-button">
            Upload photo
            <input hidden type="file" accept="image/*" onChange={(event) => setPhoto(event.target.files?.[0])} />
          </label>
        </div>

        <div className="form-grid">
          <Field label="Full name" error={errors.fullName}>
            <input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input value={form.email} type="email" onChange={(event) => setField("email", event.target.value)} />
          </Field>
          <Field label="Phone" error={errors.phone}>
            <input maxLength={10} value={form.phone} onChange={(event) => setField("phone", event.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="Employee ID" error={errors.employeeId}>
            <input value={form.employeeId} onChange={(event) => setField("employeeId", event.target.value.toUpperCase())} />
          </Field>
          <Field label="Department" error={errors.department}>
            <select value={form.department} onChange={(event) => setField("department", event.target.value)}>
              <option value="">Select department</option>
              {DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
            </select>
          </Field>
          <Field label="Designation" error={errors.designation}>
            <input value={form.designation} onChange={(event) => setField("designation", event.target.value)} />
          </Field>
          <Field label="Date of joining" error={errors.dateOfJoining}>
            <input value={form.dateOfJoining} type="date" max={new Date().toISOString().slice(0, 10)} onChange={(event) => setField("dateOfJoining", event.target.value)} />
          </Field>
          <Field label="Salary" error={errors.salary}>
            <input value={form.salary} type="number" onChange={(event) => setField("salary", event.target.value)} />
          </Field>
        </div>

        <div className="modal-actions">
          <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
          <button className="primary-button" type="submit">{isEdit ? "Save changes" : "Add employee"}</button>
        </div>
      </form>
    </div>
  );
}
