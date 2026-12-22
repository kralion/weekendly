import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Text } from "~/components/ui/text";
import { Textarea } from "~/components/ui/textarea";
import { useReportPlan } from "../api/queries";

export function ReportPlan({
  planId,
  open,
  onOpenChange,
}: {
  planId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reportPlan = useReportPlan();
  const [report, setReport] = useState("");

  const handleReport = () => {
    reportPlan.mutate(planId, {
      onSuccess: () => {
        setReport("");
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reportar Plan</DialogTitle>
        </DialogHeader>
        <Textarea
          value={report}
          onChange={(e) => setReport(e.target.value)}
          placeholder="Escribe tu reporte..."
          rows={4}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <Text>Cancelar</Text>
          </Button>
          <Button
            variant="destructive"
            onClick={handleReport}
            disabled={reportPlan.isPending || report.length === 0}
          >
            {reportPlan.isPending ? (
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <Text className="text-white">Reportar</Text>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
