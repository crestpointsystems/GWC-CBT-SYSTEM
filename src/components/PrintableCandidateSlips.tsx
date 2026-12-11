import React from 'react';

interface SlipItem {
  result: any;
  exam: any;
  student: any;
}

interface PrintableCandidateSlipsProps {
  slips: SlipItem[];
  schoolSettings: any;
  subjectName?: string;
  className?: string;
}

export default function PrintableCandidateSlips({
  slips,
  schoolSettings,
  subjectName,
  className
}: PrintableCandidateSlipsProps) {
  return (
    <div className="hidden print:block absolute inset-0 bg-white text-black p-4 font-sans z-[999999]">
      {slips.map((slip, index) => {
        const percent = ((slip.result.score / slip.result.totalPossible) * 100).toFixed(1);
        const passMark = slip.exam?.passMark || 50;
        const isPassed = Number(percent) >= passMark;

        const watDate = slip.result.submittedAt 
          ? new Intl.DateTimeFormat('en-GB', {
              timeZone: 'Africa/Lagos',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            }).format(new Date(slip.result.submittedAt))
          : 'N/A';

        return (
          <div 
            key={slip.result.id || index}
            className="max-w-3xl mx-auto border-4 border-double border-slate-700 p-8 space-y-6 my-6 bg-white text-slate-900"
            style={{ pageBreakAfter: index < slips.length - 1 ? 'always' : 'auto' }}
          >
            {/* School Header */}
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
              {schoolSettings?.schoolLogo ? (
                <img 
                  src={schoolSettings.schoolLogo} 
                  alt="School Logo" 
                  className="w-16 h-16 object-contain"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg border-2 border-slate-900 flex items-center justify-center font-black text-lg text-slate-800">
                  CBT
                </div>
              )}

              <div className="text-center flex-1 px-4">
                <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                  {schoolSettings?.schoolName || 'CRESTPOINT SECONDARY SCHOOL'}
                </h1>
                <p className="text-[11px] font-semibold text-slate-600 uppercase">
                  {schoolSettings?.schoolAddress || 'Official CBT Assessment Center'}
                </p>
                <div className="inline-block mt-1 px-3 py-0.5 bg-slate-900 text-white rounded font-bold text-[11px] uppercase tracking-wider">
                  Official Candidate Examination Result Slip
                </div>
              </div>

              <div className="text-right text-[10px] text-slate-600 font-medium">
                <p className="font-bold text-slate-900">SESSION: {slip.exam?.session || schoolSettings?.currentSession || '2025/2026'}</p>
                <p className="font-bold text-slate-900">TERM: {slip.exam?.term || schoolSettings?.currentTerm || 'First Term'}</p>
              </div>
            </div>

            {/* Candidate & Exam Details */}
            <div className="grid grid-cols-2 gap-4 text-xs font-medium text-slate-800 bg-slate-50 p-4 border border-slate-300 rounded">
              <div className="space-y-1">
                <p><b className="text-slate-500 uppercase text-[10px] block">Candidate Name</b> {slip.student ? `${slip.student.lastName}, ${slip.student.firstName}` : 'Student Candidate'}</p>
                <p><b className="text-slate-500 uppercase text-[10px] block">Admission Number</b> <span className="font-mono font-bold">{slip.student?.admissionNo || 'N/A'}</span></p>
                <p><b className="text-slate-500 uppercase text-[10px] block">Class / Arm</b> {className || slip.student?.className || 'Assigned Class'}</p>
              </div>
              <div className="space-y-1 text-right">
                <p><b className="text-slate-500 uppercase text-[10px] block">Examination Paper</b> <span className="font-bold">{slip.exam?.title}</span></p>
                <p><b className="text-slate-500 uppercase text-[10px] block">Subject</b> {subjectName || 'Assigned Subject'}</p>
                <p><b className="text-slate-500 uppercase text-[10px] block">CBT Security Check</b> <span className="font-mono">{slip.result.violations > 0 ? `${slip.result.violations} Warnings` : 'Clean Submission'}</span></p>
              </div>
            </div>

            {/* Scorecard Table */}
            <table className="w-full text-left border-collapse text-xs border border-slate-400">
              <thead>
                <tr className="bg-slate-200 border-b border-slate-400 font-black text-slate-900 text-[10px] uppercase">
                  <th className="p-3 border-r border-slate-400">Evaluation Component</th>
                  <th className="p-3 border-r border-slate-400 text-center">Score Recorded</th>
                  <th className="p-3 text-right">Status / Evaluation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                <tr>
                  <td className="p-3 font-bold border-r border-slate-300">Raw Performance Score</td>
                  <td className="p-3 font-black text-center border-r border-slate-300 font-mono text-sm">{slip.result.score} / {slip.result.totalPossible}</td>
                  <td className="p-3 text-right font-bold text-slate-700">Questions Answered</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold border-r border-slate-300">Percentage Score</td>
                  <td className="p-3 font-black text-center border-r border-slate-300 font-mono text-base">{percent}%</td>
                  <td className="p-3 text-right">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-black ${
                      isPassed ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' : 'bg-red-100 text-red-900 border border-red-300'
                    }`}>
                      {isPassed ? 'PASS (ACADEMIC REQUIREMENT MET)' : 'FAIL (BELOW PASS MARK)'}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-bold border-r border-slate-300">Pass Mark Required</td>
                  <td className="p-3 font-semibold text-center border-r border-slate-300">{passMark}%</td>
                  <td className="p-3 text-right text-slate-600">Institutional Benchmark</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold border-r border-slate-300">Timestamp (WAT)</td>
                  <td className="p-3 text-center border-r border-slate-300 font-mono text-[11px]">{watDate} WAT</td>
                  <td className="p-3 text-right text-slate-600">Server Time Locked</td>
                </tr>
              </tbody>
            </table>

            {/* Signatures */}
            <div className="pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs text-slate-700">
              <div className="text-center">
                <div className="border-b border-slate-400 pb-8 mb-1"></div>
                <p className="font-bold text-slate-900">Exam Supervisor Signature</p>
              </div>
              <div className="text-center">
                <div className="border-b border-slate-400 pb-8 mb-1"></div>
                <p className="font-bold text-slate-900">Principal Stamp & Date</p>
              </div>
            </div>

            <div className="pt-4 border-t flex justify-between items-center text-[9px] text-slate-400 font-mono">
              <p>Autogenerated Secure Candidate Result Slip • West Africa Time (WAT) Certified</p>
              <p>Slip {index + 1} of {slips.length}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
