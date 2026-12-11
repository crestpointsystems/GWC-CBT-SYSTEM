import React from 'react';

interface PrintableResultLedgerProps {
  exam: any;
  schoolSettings: any;
  records: Array<{
    result: any;
    student: any;
    rank: number;
    percentage: string;
    isPassed: boolean;
  }>;
  stats: {
    total: number;
    passed: number;
    failed: number;
    passRate: string;
    average: string;
    highest: string;
    lowest: string;
  };
  subjectName?: string;
  className?: string;
}

export default function PrintableResultLedger({
  exam,
  schoolSettings,
  records,
  stats,
  subjectName,
  className
}: PrintableResultLedgerProps) {
  const currentWat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(new Date());

  return (
    <div className="hidden print:block absolute inset-0 bg-white text-black p-8 font-sans z-[999999]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* School Header */}
        <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
          {schoolSettings?.schoolLogo ? (
            <img 
              src={schoolSettings.schoolLogo} 
              alt="School Logo" 
              className="w-20 h-20 object-contain"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl border-2 border-slate-900 flex items-center justify-center font-black text-xl text-slate-800">
              CBT
            </div>
          )}

          <div className="text-center flex-1 px-4">
            <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
              {schoolSettings?.schoolName || 'CRESTPOINT SECONDARY SCHOOL'}
            </h1>
            <p className="text-xs font-semibold text-slate-600 uppercase">
              {schoolSettings?.schoolAddress || 'Official CBT Center & Computer-Based Testing Portal'}
            </p>
            <div className="inline-block mt-2 px-4 py-1 bg-slate-900 text-white rounded font-bold text-xs uppercase tracking-wider">
              Official Institutional Examination Score Ledger
            </div>
          </div>

          <div className="text-right text-[11px] text-slate-600 font-medium">
            <p className="font-bold text-slate-900">ACADEMIC SESSION</p>
            <p>{exam?.session || schoolSettings?.currentSession || '2025/2026'}</p>
            <p className="font-bold text-slate-900 mt-1">ACADEMIC TERM</p>
            <p>{exam?.term || schoolSettings?.currentTerm || 'First Term'}</p>
          </div>
        </div>

        {/* Exam Metadata Grid */}
        <div className="grid grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-300 rounded text-xs">
          <div>
            <span className="font-bold text-slate-500 uppercase text-[10px] block">Examination Paper</span>
            <span className="font-extrabold text-slate-900">{exam?.title}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase text-[10px] block">Subject / Class</span>
            <span className="font-bold text-slate-900">{subjectName || 'All Assigned'} • {className || 'Assigned Class'}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase text-[10px] block">Pass Mark Threshold</span>
            <span className="font-bold text-slate-900">{exam?.passMark || 50}%</span>
          </div>
          <div>
            <span className="font-bold text-slate-500 uppercase text-[10px] block">Printed (WAT)</span>
            <span className="font-bold text-slate-900 font-mono text-[11px]">{currentWat} WAT</span>
          </div>
        </div>

        {/* Results Matrix Table */}
        <table className="w-full text-left border-collapse text-xs border border-slate-400">
          <thead>
            <tr className="bg-slate-200 border-b border-slate-400 text-[10px] font-black uppercase text-slate-900">
              <th className="p-2 border-r border-slate-400 text-center w-10">Pos</th>
              <th className="p-2 border-r border-slate-400">Candidate Full Name</th>
              <th className="p-2 border-r border-slate-400">Admission No.</th>
              <th className="p-2 border-r border-slate-400 text-center">Raw Score</th>
              <th className="p-2 border-r border-slate-400 text-center">Score %</th>
              <th className="p-2 border-r border-slate-400 text-center">Evaluation</th>
              <th className="p-2 border-r border-slate-400 text-center">Security Violations</th>
              <th className="p-2 text-right">Submitted At (WAT)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-300 text-[11px]">
            {records.map((rec) => {
              const formattedDate = rec.result.submittedAt 
                ? new Intl.DateTimeFormat('en-GB', {
                    timeZone: 'Africa/Lagos',
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  }).format(new Date(rec.result.submittedAt))
                : 'N/A';

              return (
                <tr key={rec.result.id} className={rec.rank % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                  <td className="p-2 border-r border-slate-300 text-center font-bold font-mono">
                    {rec.rank}
                  </td>
                  <td className="p-2 border-r border-slate-300 font-bold text-slate-900">
                    {rec.student ? `${rec.student.lastName}, ${rec.student.firstName}` : 'Unknown Student'}
                  </td>
                  <td className="p-2 border-r border-slate-300 font-mono text-slate-700">
                    {rec.student?.admissionNo || 'N/A'}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-center font-semibold">
                    {rec.result.score} / {rec.result.totalPossible}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-center font-black">
                    {rec.percentage}%
                  </td>
                  <td className="p-2 border-r border-slate-300 text-center font-bold">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-black ${
                      rec.isPassed ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-red-100 text-red-900 border border-red-300'
                    }`}>
                      {rec.isPassed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="p-2 border-r border-slate-300 text-center font-mono">
                    {rec.result.violations > 0 ? (
                      <span className="text-red-700 font-bold">{rec.result.violations} Warnings</span>
                    ) : (
                      <span className="text-slate-500">0 Clean</span>
                    )}
                  </td>
                  <td className="p-2 text-right font-mono text-[10px] text-slate-600">
                    {formattedDate} WAT
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Aggregated Statistical Breakdown */}
        <div className="grid grid-cols-7 gap-2 p-3 bg-slate-100 border border-slate-300 rounded text-center">
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Candidates</span>
            <span className="text-sm font-black text-slate-900">{stats.total}</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Passed</span>
            <span className="text-sm font-black text-emerald-700">{stats.passed}</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Failed</span>
            <span className="text-sm font-black text-red-700">{stats.failed}</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Pass Rate</span>
            <span className="text-sm font-black text-indigo-700">{stats.passRate}%</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Average</span>
            <span className="text-sm font-black text-blue-700">{stats.average}%</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Highest</span>
            <span className="text-sm font-black text-emerald-700">{stats.highest}%</span>
          </div>
          <div className="p-2 bg-white rounded border border-slate-200">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Lowest</span>
            <span className="text-sm font-black text-red-700">{stats.lowest}%</span>
          </div>
        </div>

        {/* Signatures & Certification Footer */}
        <div className="pt-8 border-t-2 border-slate-400 grid grid-cols-3 gap-6 text-xs text-slate-700">
          <div className="text-center">
            <div className="border-b border-slate-400 pb-8 mb-1"></div>
            <p className="font-bold text-slate-900">Subject Teacher</p>
            <p className="text-[10px] text-slate-500">Signature & Date</p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-400 pb-8 mb-1"></div>
            <p className="font-bold text-slate-900">CBT Examination Officer</p>
            <p className="text-[10px] text-slate-500">Signature & Date</p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-400 pb-8 mb-1"></div>
            <p className="font-bold text-slate-900">Principal / Head of School</p>
            <p className="text-[10px] text-slate-500">Official Stamp & Date</p>
          </div>
        </div>

        <div className="pt-4 flex justify-between items-center text-[10px] text-slate-400 font-mono">
          <p>Autogenerated Secure Institutional Broad Sheet • West Africa Time (WAT) Certified</p>
          <p>Document Security Hash: verified-institution-record</p>
        </div>
      </div>
    </div>
  );
}
