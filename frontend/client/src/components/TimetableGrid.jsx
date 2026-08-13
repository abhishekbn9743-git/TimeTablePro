import { useRef } from 'react';
import { Download } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fmt12(time24) {
  if (!time24) return '';
  let [h, m] = time24.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

function SlotCell({ slot, onClick }) {
  if (!slot) {
    return (
      <td className="tt-cell tt-cell-empty" onClick={onClick}>
        <span className="text-slate-300 text-[10px]">Free</span>
      </td>
    );
  }
  return (
    <td className={`tt-cell ${slot.isLab ? 'tt-cell-lab' : 'tt-cell-theory'}`} onClick={onClick}>
      <p className="font-bold leading-tight truncate text-slate-800" style={{ fontSize: 11 }}>
        {slot.subject?.name || slot.subjectName}
      </p>
      {slot.faculty && (
        <p className="truncate mt-0.5 text-slate-500" style={{ fontSize: 10 }}>
          {slot.faculty?.name?.split(' ').slice(-1)[0] || slot.facultyName}
        </p>
      )}
      {slot.room && <p className="mt-0.5 text-slate-400" style={{ fontSize: 10 }}>{slot.room}</p>}
      {slot.isLab && <span className="badge-lab mt-1 inline-block">Lab</span>}
    </td>
  );
}

function BreakCell({ label }) {
  return (
    <td className="py-1 px-2 text-center border" style={{
      fontSize: 10, color: '#92400e', background: '#fffbeb',
      borderColor: '#fde68a', fontWeight: 600,
    }}>
      {label || 'Break'}
    </td>
  );
}

export default function TimetableGrid({ timetable, title, onSlotClick, showExport = true, timeSlots = [] }) {
  const tableRef = useRef();

  const grid = {};
  DAYS.forEach((d) => { grid[d] = {}; });
  if (timetable?.slots) {
    for (const slot of timetable.slots) {
      if (!grid[slot.day]) grid[slot.day] = {};
      grid[slot.day][slot.period] = slot;
    }
  }

  let columns;
  if (timeSlots.length > 0) {
    let periodNum = 0;
    columns = timeSlots.map((ts) => {
      if (!ts.isBreak) periodNum++;
      return { order: ts.order, isBreak: ts.isBreak, breakLabel: ts.label, time: `${fmt12(ts.startTime)}–${fmt12(ts.endTime)}`, periodNum: ts.isBreak ? null : periodNum };
    });
  } else {
    const orders = [...new Set((timetable?.slots || []).map((s) => s.period))].sort((a, b) => a - b);
    columns = orders.map((o, i) => ({ order: o, isBreak: false, time: '', periodNum: i + 1 }));
  }

  const teachingCols = columns.filter((c) => !c.isBreak);

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14); doc.text(title || 'Timetable', 14, 15);
    doc.setFontSize(9); doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    const head = [['Day', ...teachingCols.map((c) => `P${c.periodNum}${c.time ? ` (${c.time})` : ''}`)]];
    const body = DAYS.map((day) => [day, ...teachingCols.map((c) => { const s = grid[day][c.order]; if (!s) return 'Free'; return `${s.subject?.name || ''}\n${s.faculty?.name || ''}\n${s.room || ''}`; })]);
    autoTable(doc, { head, body, startY: 28, styles: { fontSize: 7, cellPadding: 3 }, headStyles: { fillColor: [79, 70, 229] }, alternateRowStyles: { fillColor: [248, 250, 252] } });
    doc.save(`${(title || 'timetable').replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div>
      {showExport && (
        <div className="flex justify-end mb-4">
          <button className="btn-secondary text-xs" onClick={exportPDF}><Download size={14} /> Export PDF</button>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-100" ref={tableRef}>
        <table className="w-full border-collapse min-w-[700px]" style={{ fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
              <th className="py-3 px-4 text-left w-24 text-xs font-bold tracking-widest uppercase text-slate-400">Day</th>
              {columns.map((col) =>
                col.isBreak ? (
                  <th key={col.order} className="py-3 px-2 text-center" style={{ background: '#fffbeb', fontSize: 10, fontWeight: 600, color: '#92400e' }}>
                    <div>{col.breakLabel || 'Break'}</div>
                    {col.time && <div style={{ color: '#d97706', fontWeight: 400 }}>{col.time}</div>}
                  </th>
                ) : (
                  <th key={col.order} className="py-3 px-2 text-center" style={{ fontSize: 11, fontWeight: 700 }}>
                    <div style={{ color: '#4f46e5' }}>P{col.periodNum}</div>
                    {col.time && <div style={{ fontSize: 10, fontWeight: 400, color: '#94a3b8' }}>{col.time}</div>}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day} style={{ borderBottom: '1px solid #f8fafc' }}>
                <td className="py-2 px-4 font-bold text-xs tracking-widest uppercase" style={{ color: '#94a3b8', background: '#fafafa' }}>
                  {day.slice(0, 3)}
                </td>
                {columns.map((col) =>
                  col.isBreak ? (
                    <BreakCell key={col.order} label={col.breakLabel} />
                  ) : (
                    <SlotCell key={col.order} slot={grid[day][col.order]}
                      onClick={() => onSlotClick && onSlotClick(day, col.order, grid[day][col.order])} />
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
