'use client';

import React from 'react';
import { BookOpen, Check, Droplet, Moon, PersonStanding, Plus, Star, Target, Timer, Trash2 } from 'lucide-react';

interface Task {
  id: string;
  text: string;
  completed: boolean;
  target?: number;
  unit?: string;
  progress?: number;
}

interface Props {
  tasks: Task[];
  isAr: boolean;
  newText: string;
  onNewTextChange: (v: string) => void;
  accentHex?: string;
  onSubmit: (e: React.FormEvent) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

// أيقونة حسب كلمات في عنوان المهمة
function iconFor(text: string) {
  const t = text.toLowerCase();
  if (/ماء|مياه|water|شرب/.test(t)) return Droplet;
  if (/تمرين|تمارين|رياض|جري|مشي|gym|workout|run/.test(t)) return PersonStanding;
  if (/قراء|كتاب|read|book|صفح/.test(t)) return BookOpen;
  if (/نوم|نام|sleep/.test(t)) return Moon;
  return Target;
}

const FILLED = new Set<unknown>([Droplet, Moon]);

const isTimed = (unit?: string) => !!unit && /دقيق|min/i.test(unit);

// المهام اليومية: بطاقات داكنة بأيقونة وعنوان وعدّاد مثل 0/5 أكواب
export default function TaskCards({ tasks, isAr, newText: value, onNewTextChange: onChange, onSubmit, onToggle, onDelete }: Props) {
  return (
    <section className="space-y-3">
      {tasks.map((task) => {
        const Icon = iconFor(task.text);
        const hasTarget = !!task.target;
        const timed = isTimed(task.unit);
        const prog = task.completed && hasTarget ? task.target! : task.progress ?? 0;
        return (
          <div
            key={task.id}
            className="flex items-center gap-1 rounded-[22px] transition-all duration-300"
            style={{
              background: task.completed ? 'linear-gradient(180deg,#14201f,#0d1514)' : 'linear-gradient(180deg,#17142b,#0f0d1f)',
              border: `1.5px solid ${task.completed ? 'rgba(52,211,153,.45)' : 'rgba(124,92,255,.28)'}`,
              boxShadow: task.completed ? '0 0 14px rgba(52,211,153,.12)' : '0 0 14px rgba(124,92,255,.1)',
            }}
          >
            <button onClick={() => onToggle(task.id)} className="flex items-center gap-3.5 flex-1 min-w-0 text-start p-3.5">
              <span
                className="w-11 h-11 shrink-0 flex items-center justify-center"
                style={{ color: task.completed ? '#34d399' : '#a78bfa' }}
              >
                {task.completed ? <Check className="w-8 h-8 stroke-[3]" /> : <Icon className="w-8 h-8" fill={FILLED.has(Icon) ? 'currentColor' : 'none'} />}
              </span>
              <span className="flex-1 min-w-0">
                <span className={`block text-[17px] font-bold truncate ${task.completed ? 'line-through text-slate-400' : 'text-white'}`}>
                  {task.text}
                </span>
                <span className="mt-1 flex items-center gap-1 text-xs text-[#a78bfa]">
                  <Star className="w-3 h-3 fill-current" />
                  {task.completed ? (isAr ? 'تمّت' : 'Done') : isAr ? 'جديد' : 'New'}
                </span>
              </span>
              {hasTarget ? (
                <span className="text-end shrink-0">
                  <span className="flex items-center justify-end gap-1.5 text-xl font-extrabold text-[#a78bfa]" dir="ltr">
                    {timed ? (
                      <>
                        <span>{task.target}</span>
                        <Timer className="w-5 h-5" />
                      </>
                    ) : (
                      <span>
                        {prog}/{task.target}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {timed ? `${task.target} ${task.unit}` : task.unit}
                  </span>
                </span>
              ) : null}
            </button>
            <button
              onClick={() => onDelete(task.id)}
              aria-label="Delete task"
              className="w-9 h-9 me-2 rounded-full text-slate-500 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      })}

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 rounded-[22px] px-3 py-2"
        style={{ border: '1.5px dashed rgba(124,92,255,.4)', background: 'rgba(23,20,43,.5)' }}
      >
        <button
          type="submit"
          aria-label="Add task"
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white active:scale-90 transition-transform"
          style={{ background: 'linear-gradient(135deg, #9061f9, #7c5cff)', boxShadow: '0 0 16px rgba(124,92,255,.5)' }}
        >
          <Plus className="w-5 h-5" />
        </button>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isAr ? 'أضف مهمة... مثال: شرب الماء 5 أكواب' : 'Add a task... e.g. Reading 20 pages'}
          className="flex-1 bg-transparent px-1 text-sm text-white placeholder:text-slate-500 outline-none"
        />
      </form>

      {tasks.length === 0 && (
        <p className="text-center text-xs text-slate-500">{isAr ? 'لا مهام بعد، أضف أول مهمة ليومك' : 'No tasks yet'}</p>
      )}
    </section>
  );
}
