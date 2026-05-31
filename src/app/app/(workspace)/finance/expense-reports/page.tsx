import { ModuleDataPage } from "@/components/modules/module-data-page";

export const metadata = { title: "Expense Reports" };

export default function ExpenseReportsPage() {
  return (
    <ModuleDataPage
      title="Expense Reports"
      subtitle="Workspace expenses grouped into a reusable reporting table."
      table="expenses"
      titleField="description"
      fields={[
        { key: "category", label: "Category", type: "badge" },
        { key: "vendor", label: "Vendor" },
        { key: "amount", label: "Amount", type: "currency" },
        { key: "status", label: "Status", type: "status" },
        { key: "expense_date", label: "Expense date", type: "date" },
      ]}
      orderBy="expense_date"
      emptyTitle="No expense reports yet"
      emptyDescription="Submitted expenses will appear here for reporting and reimbursement."
      backHref="/app/finance/expenses"
    />
  );
}
