import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface SlaPolicyRow {
  id: string;
  name: string;
  priority: number;
  target_minutes: number;
  business_hours_only: boolean;
  is_active: boolean;
}

export function SlaPoliciesPanel({ policies }: { policies: SlaPolicyRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>SLA policies</CardTitle>
      </CardHeader>
      {policies.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No SLA policies configured for this organization.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)]">
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">Priority</th>
                <th className="pb-2 pr-4 font-medium">Target</th>
                <th className="pb-2 pr-4 font-medium">Business hours only</th>
                <th className="pb-2 font-medium">Active</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border)]">
                  <td className="py-2 pr-4">{p.name}</td>
                  <td className="py-2 pr-4">P{p.priority}</td>
                  <td className="py-2 pr-4">{p.target_minutes} min</td>
                  <td className="py-2 pr-4">{p.business_hours_only ? "Yes" : "No"}</td>
                  <td className="py-2">
                    <Badge tone={p.is_active ? "recovered" : "neutral"}>{p.is_active ? "active" : "inactive"}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-[var(--muted)]">Read-only in this pass — editing SLA policies is out of scope.</p>
    </Card>
  );
}
