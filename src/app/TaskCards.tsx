'use client';

import React from 'react';
import { Check, ListTodo, Plus, Trash2 } from 'lucide-react';

export interface TaskCardItem {
  id: string;
  text: string;
  completed: boolean;
}

interface TaskCardsProps {
  tasks: TaskCardItem[];
  newText: string;
  isAr: boolean;
  accentHex: string;
  onNewTextChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function TaskCards({
  tasks,
  newText,
  isAr,
  accentHex,
  onNewTextChange,
  onSubmit,
  onToggle,
  onDelete,
}: TaskCardsProps) {
  const done = tasks.filter((t) => t.completed).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <section className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
      <style>{`
        @keyframes tc-pop { 0% { transform: scale(.3); opacity: 0 } 70% { transform: scale(1.2) } 100% { transform: scale(1); opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .tc-check { animation: none !important } }
      `}</style>

      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold text-white">
          <ListTodo className="h-4 w-4 text-[#9d85ff]" />
          {isAr ? 'قائمة المهام اليومية' : 'Daily Task List'}
        </h2>
        <span className="text-xs font-bold" style={{ color: accentHex }}>
          {pct}%
        </span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, #7dd3fc, ${accentHex})` }}
        />
      </div>

      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={newText}
          onChange={(e) => onNewTextChange(e.target.value)}
          placeholder={isAr ? 'أضف مهمة جديدة لليوم...' : 'Add a new task for today...'}
          className="min-w-0 flex-1 rounded-2xl border border-slate-800 bg-[#0b0d14] px-3.5 py-2.5 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#7c5cff]"
        />
        <button
          type="submit"
          aria-label={isAr ? 'إضافة مهمة' : 'Add task'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7c5cff] text-white shadow-[0_0_15px_rgba(124,92,255,0.4)] transition-transform hover:bg-[#8b6eff] active:scale-95"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-5 text-center text-xs text-slate-400">
          {isAr ? 'لا توجد مهام بعد. أضف أول مهمة لليوم.' : 'No tasks yet. Add your first task for today.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-2.5 rounded-2xl border p-3 backdrop-blur-xl transition-colors"
              style={{
                borderColor: task.completed ? `${accentHex}66` : 'rgba(255,255,255,.12)',
                backgroundImage: task.completed
                  ? `linear-gradient(135deg, ${accentHex}22, transparent 65%)`
                  : 'linear-gradient(135deg, rgba(125,211,252,.10), transparent 65%)',
              }}
            >
              <button
                type="button"
                onClick={() => onToggle(task.id)}
                aria-pressed={task.completed}
                className="flex flex-1 items-center gap-3 text-start"
              >
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors"
                  style={
                    task.completed
                      ? { backgroundColor: '#34d39933', borderColor: '#34d399' }
                      : { borderColor: 'rgba(255,255,255,.3)' }
                  }
                >
                  {task.completed && (
                    <Check
                      className="tc-check h-3.5 w-3.5 stroke-[3] text-emerald-400"
                      style={{ animation: 'tc-pop .35s ease-out' }}
                    />
                  )}
                </span>
                <span
                  className={`text-xs leading-relaxed ${
                    task.completed ? 'text-slate-500 line-through' : 'font-medium text-slate-100'
                  }`}
                >
                  {task.text}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                aria-label={isAr ? 'حذف المهمة' : 'Delete task'}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-500/15 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
