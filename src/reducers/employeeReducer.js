export const initialEmployeeState = { employees: [], loading: true, error: "" };

export function employeeReducer(state, action) {
  switch (action.type) {
    case "loaded":
      return { ...state, employees: action.payload, loading: false, error: "" };
    case "failed":
      return { ...state, loading: false, error: action.payload };
    case "added":
      return { ...state, employees: [action.payload, ...state.employees] };
    case "updated":
      return {
        ...state,
        employees: state.employees.map((employee) =>
          employee.id === action.payload.id ? action.payload : employee,
        ),
      };
    case "deleted":
      return { ...state, employees: state.employees.filter((employee) => employee.id !== action.payload) };
    default:
      return state;
  }
}
