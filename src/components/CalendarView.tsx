import React, { useState } from "react";
import { motion } from "motion/react";
import { 
  Calendar, Clock, Sparkles, AlertTriangle, ArrowRight, 
  MapPin, CheckCircle2 
} from "lucide-react";
import { Task, Habit, Goal } from "../types";

interface CalendarViewProps {
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
}

export default function CalendarView({ tasks, habits, goals }: CalendarViewProps) {
  // Generate next 7 days
  const daysOfWeek = Array.from({ length: 7 }).map((_, index) => {
    const d = new Date();
    d.setDate(d.getDate() + index);
    return {
      dateString: d.toISOString().split("T")[0],
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      fullDate: d,
    };
  });

  const [selectedDayStr, setSelectedDayStr] = useState(daysOfWeek[0].dateString);

  // Filter tasks due or suggested for the selected day
  const dailyItems = tasks.filter(t => {
    // Check if suggested start time includes the date, or if the deadline is on this date
    const isDue = t.deadline === selectedDayStr;
    const isScheduledToday = t.suggestedStartTime && t.suggestedStartTime.includes(selectedDayStr);
    return isDue || isScheduledToday;
  });

  // Sort daily items: prioritize by suggested start time, then by urgency (High -> Low)
  const sortedDailyItems = [...dailyItems].sort((a, b) => {
    if (a.suggestedStartTime && b.suggestedStartTime) {
      return a.suggestedStartTime.localeCompare(b.suggestedStartTime);
    }
    if (a.suggestedStartTime) return -1;
    if (b.suggestedStartTime) return 1;
    
    // Sort by priority
    const priorityWeight = { High: 3, Medium: 2, Low: 1 };
    return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
  });

  const selectedDayLabel = new Date(selectedDayStr).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="bg-white/5 backdrop-blur-2xl p-6 rounded-3xl border border-white/10 shadow-xl space-y-6" id="calendar-view-root">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-400" />
            Companion Calendar Agenda
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Optimized schedule & smart focus-block distribution</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-xl font-bold">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
          <span>AI Time-boxing Active</span>
        </div>
      </div>

      {/* 7-DAY HORIZONTAL STRIP */}
      <div className="grid grid-cols-7 gap-2">
        {daysOfWeek.map((day) => {
          const isSelected = day.dateString === selectedDayStr;
          // Count items on this day
          const dayCount = tasks.filter(t => t.deadline === day.dateString || (t.suggestedStartTime && t.suggestedStartTime.includes(day.dateString))).length;

          return (
            <button
              key={day.dateString}
              onClick={() => setSelectedDayStr(day.dateString)}
              className={`flex flex-col items-center py-3 rounded-2xl border transition-all ${
                isSelected 
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30" 
                  : "bg-white/5 hover:bg-white/10 border-white/5 text-slate-300"
              }`}
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? "text-slate-200" : "text-slate-400"}`}>
                {day.dayName}
              </span>
              <span className="text-base font-extrabold mt-1">{day.dayNum}</span>
              {dayCount > 0 && (
                <span className={`h-1.5 w-1.5 rounded-full mt-1.5 ${isSelected ? "bg-amber-300" : "bg-indigo-400"}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* SELECTED DAY AGENDA TIMELINE */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
          {selectedDayLabel} Focus Agenda
        </h3>

        {sortedDailyItems.length === 0 ? (
          <div className="text-center py-12 bg-white/2 border border-dashed border-white/5 rounded-2xl">
            <CheckCircle2 className="h-8 w-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-300">No events scheduled for this day</p>
            <p className="text-xs text-slate-500 mt-1">Run the "AI Schedule Optimizer" or add a task with this deadline.</p>
          </div>
        ) : (
          <div className="relative pl-4 border-l border-white/10 space-y-5 py-2">
            {sortedDailyItems.map((item, index) => {
              const hasAITime = !!item.suggestedStartTime;
              const timeDisplay = hasAITime 
                ? item.suggestedStartTime!.split(" ").pop() // Takes HH:MM
                : "No Set Time";

              return (
                <div key={item.id} className="relative group">
                  {/* Left Marker Dot */}
                  <div className={`absolute -left-[21px] top-1.5 h-3 w-3 rounded-full border-2 bg-slate-950 transition-colors ${
                    item.completed ? "border-slate-500 bg-slate-800" : "border-indigo-400"
                  }`} />

                  {/* Agenda card */}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-4 rounded-2xl border transition-all ${
                      item.completed 
                        ? "bg-white/2 border-white/5 opacity-50" 
                        : "bg-white/5 border-white/10 hover:border-white/20 hover:bg-white/8 shadow-md"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 min-w-0">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <span className="text-[10px] font-extrabold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0 border border-indigo-500/20">
                            <Clock className="h-3 w-3 text-indigo-400" />
                            {timeDisplay}
                          </span>
                          <h4 className={`text-sm font-bold text-white break-words min-w-0 flex-1 ${item.completed ? "line-through text-slate-500" : ""}`}>
                            {item.title}
                          </h4>
                          <span className={`px-1.5 py-0.5 text-[9px] font-extrabold rounded-md border shrink-0 ${
                            item.priority === "High" ? "bg-rose-500/15 text-rose-300 border-rose-500/20" : "bg-white/5 text-slate-300 border-white/5"
                          }`}>
                            {item.priority}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-slate-300 max-w-lg leading-relaxed break-words">{item.description}</p>
                        )}
                      </div>

                      {/* AI Optimization reasoning embedded */}
                      {item.aiReasoning && (
                        <div className="text-[11px] bg-indigo-500/5 text-indigo-300 px-3 py-1.5 rounded-xl border border-indigo-500/10 flex items-start gap-1.5 sm:max-w-xs mt-2 sm:mt-0 leading-relaxed shrink-0 min-w-0">
                          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0 mt-0.5 animate-pulse" />
                          <span className="line-clamp-2 break-words">{item.aiReasoning}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Proactive Scheduling Advice panel */}
      <div className="p-4 bg-gradient-to-r from-indigo-950/20 to-purple-950/20 backdrop-blur-xl border border-white/10 rounded-2xl flex items-start gap-3">
        <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-white">Dynamic AI Calendar Advice</h4>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Your Productivity Companion continuously optimizes your active focus allocations. Setting precise focus durations (e.g. 30, 60 or 90 mins) for your tasks helps the optimizer allocate logical slots and prevent burnout.
          </p>
        </div>
      </div>
    </div>
  );
}
