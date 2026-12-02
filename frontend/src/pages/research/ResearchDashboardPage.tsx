import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, FlaskConical } from "lucide-react";
import { researchApi, ApiError } from "../../services/api";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

function formatMetric(value?: number | null, suffix = ""): string {
  if (value === undefined || value === null) return "Evaluation pending";
  return `${value.toFixed(3)}${suffix}`;
}

export function ResearchDashboardPage() {
  const [selectedExpId, setSelectedExpId] = useState<string>("");

  const expQuery = useQuery({
    queryKey: ["research-experiments"],
    queryFn: () => researchApi.listExperiments(),
    retry: false,
  });

  const experiments = expQuery.data ?? [];
  const activeExpId = selectedExpId || experiments[0]?.id || "";

  const metricsQuery = useQuery({
    queryKey: ["research-metrics", activeExpId],
    queryFn: () => researchApi.getMetrics(activeExpId),
    enabled: Boolean(activeExpId),
    retry: false,
  });

  if (expQuery.isLoading) return <Skeleton className="h-64 w-full" />;

  if (expQuery.isError) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Research & Biometric Evaluation
        </h1>
        <EmptyState
          description={
            expQuery.error instanceof ApiError && expQuery.error.isEndpointUnavailable
              ? "Evaluation pending — the research metrics API (/api/v1/research/experiments) is not yet available on the backend. No synthetic metrics are displayed."
              : "Unable to load experiment runs."
          }
          icon={<FlaskConical aria-hidden="true" className="h-6 w-6" />}
          title="Evaluation Pending"
        />
      </div>
    );
  }

  if (experiments.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-semibold text-dark-olive">
          Research & Biometric Evaluation
        </h1>
        <EmptyState
          description="Evaluation pending — no recorded experiment observations exist yet."
          icon={<FlaskConical aria-hidden="true" className="h-6 w-6" />}
          title="Evaluation Pending"
        />
      </div>
    );
  }

  const metrics = metricsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-olive-deep">
            Empirical Observations Only
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-dark-olive">
            Research & Evaluation Dashboard
          </h1>
        </div>
        {activeExpId && (
          <a href={researchApi.exportCsvUrl(activeExpId)} rel="noreferrer" target="_blank">
            <Button variant="outline">
              <Download aria-hidden="true" className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {experiments.map((exp) => (
          <button
            key={exp.id}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              activeExpId === exp.id
                ? "border-terracotta-deep bg-terracotta-deep text-white"
                : "border-soft-border bg-white text-dark-olive hover:bg-ivory-warm"
            }`}
            onClick={() => setSelectedExpId(exp.id)}
            type="button"
          >
            {exp.name} ({exp.modality})
          </button>
        ))}
      </div>

      {metricsQuery.isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : !metrics || metrics.status === "pending" ? (
        <EmptyState
          description={
            metrics?.note ??
            "Evaluation pending — awaiting sufficient collected observations from the backend."
          }
          title="Evaluation Pending"
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "FAR", val: formatMetric(metrics.far) },
              { label: "FRR", val: formatMetric(metrics.frr) },
              { label: "APCER", val: formatMetric(metrics.apcer) },
              { label: "BPCER", val: formatMetric(metrics.bpcer) },
              { label: "EER", val: formatMetric(metrics.eer) },
            ].map((item) => (
              <Card key={item.label} variant="default">
                <p className="text-xs font-semibold text-dark-olive/60">{item.label}</p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-dark-olive">
                  {item.val}
                </p>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {metrics.rocPoints && metrics.rocPoints.length > 0 && (
              <Card variant="default">
                <h2 className="font-heading text-lg font-bold">ROC Curve</h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer height="100%" width="100%">
                    <LineChart data={metrics.rocPoints}>
                      <CartesianGrid stroke="#D7D3CA" strokeDasharray="3 3" />
                      <XAxis dataKey="fpr" stroke="#424B35" />
                      <YAxis stroke="#424B35" />
                      <Tooltip />
                      <Line dataKey="tpr" dot={false} stroke="#B85E43" strokeWidth={2.5} type="monotone" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {metrics.latencyDistribution && metrics.latencyDistribution.length > 0 && (
              <Card variant="default">
                <h2 className="font-heading text-lg font-bold">
                  Verification Latency Distribution
                </h2>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer height="100%" width="100%">
                    <BarChart data={metrics.latencyDistribution}>
                      <CartesianGrid stroke="#D7D3CA" strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" stroke="#424B35" />
                      <YAxis stroke="#424B35" />
                      <Tooltip />
                      <Bar dataKey="count" fill="#77835B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
          </div>

          {metrics.confusionMatrix && (
            <Card variant="ivory">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold">Confusion Matrix</h2>
                <StatusBadge variant="info">Samples: {metrics.sampleCount}</StatusBadge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm sm:max-w-md">
                <div className="rounded-2xl border border-soft-border bg-white p-4">
                  <p className="text-xs text-dark-olive/60">True Positive</p>
                  <p className="font-heading text-xl font-bold">{metrics.confusionMatrix.tp}</p>
                </div>
                <div className="rounded-2xl border border-soft-border bg-white p-4">
                  <p className="text-xs text-dark-olive/60">False Positive</p>
                  <p className="font-heading text-xl font-bold">{metrics.confusionMatrix.fp}</p>
                </div>
                <div className="rounded-2xl border border-soft-border bg-white p-4">
                  <p className="text-xs text-dark-olive/60">False Negative</p>
                  <p className="font-heading text-xl font-bold">{metrics.confusionMatrix.fn}</p>
                </div>
                <div className="rounded-2xl border border-soft-border bg-white p-4">
                  <p className="text-xs text-dark-olive/60">True Negative</p>
                  <p className="font-heading text-xl font-bold">{metrics.confusionMatrix.tn}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
