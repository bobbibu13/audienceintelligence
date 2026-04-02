import { CSVUploader } from "@/components/upload/CSVUploader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";

export default function UploadPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-lg font-bold text-zinc-100">Upload CSV</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          Import cohort feedback, survey responses, or workshop feedback from CSV files
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-medium text-zinc-300">Import from CSV</h2>
        </CardHeader>
        <CardContent>
          <CSVUploader />
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-medium text-zinc-300">Format Guide</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-zinc-400">
            <p>Export from Typeform, Google Forms, or any spreadsheet tool as a <code className="text-zinc-300 bg-zinc-800 px-1 py-0.5 rounded text-xs">.csv</code> file.</p>
            <div>
              <p className="font-medium text-zinc-300 mb-1.5">Expected columns:</p>
              <div className="space-y-1">
                {[
                  { col: "body / comment / text / feedback", req: true, desc: "The comment or response text" },
                  { col: "author / name", req: false, desc: "Respondent name or ID" },
                  { col: "date / created_at / published_at", req: false, desc: "When the response was submitted" },
                ].map((row) => (
                  <div key={row.col} className="flex items-start gap-2">
                    <code className="text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded text-xs shrink-0">
                      {row.col}
                    </code>
                    {row.req && <span className="text-xs text-red-400 shrink-0">required</span>}
                    <span className="text-xs text-zinc-500">{row.desc}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs text-zinc-600">
              Duplicate comments (matching an existing body + source) are automatically skipped.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
