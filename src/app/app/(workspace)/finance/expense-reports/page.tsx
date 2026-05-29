import { ModuleRouteState } from "@/components/ui/module-route-state";

export default function ExpenseReportsPage() {
  return (
    <ModuleRouteState
      title="Expense reports"
      description="Expense reports need approval and reimbursement workflows before grouped reports can be shown."
      backHref="/app/finance/expenses"
      backLabel="Back to expenses"
    />
  );
}
