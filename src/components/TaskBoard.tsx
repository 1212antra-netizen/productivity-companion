import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Check, Trash2, Calendar, Clock, Sparkles, AlertCircle, 
  ArrowUpRight, ListTodo, ShieldAlert, BadgeInfo 
} from "lucide-react";
import { Task, Priority } from "../types";

interface TaskBoardProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, "id" | "completed">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOptimizeTasks: () => void;
  isOptimizing: boolean;
  warnings: string[];
  recommendations: string[];
  onBreakdownTask: (id: string) => void;
  breakingTaskId: string | null;
}

export default function TaskBoard({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onOptimizeTasks,
  isOptimizing,
  warnings,
  recommendations,
  onBreakdownTask,
  breakingTaskId,
}: TaskBoardProps) {
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("Medium");
  const [newDeadline, setNewDeadline] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState<"All" | "Pending" | "Completed" | "AtRisk">("All");

  // Analyze active tasks for proactive deadline alerts and long horizons (scope suggestion)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const proactiveAlerts = tasks
    .filter(t => !t.completed && t.deadline)
    .map(t => {
      const dl = new Date(t.deadline);
      dl.setHours(0, 0, 0, 0);
      const diffTime = dl.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return { task: t, diffDays };
    });

  const exactAlerts = proactiveAlerts.filter(item => item.diffDays === 7 || item.diffDays === 3 || item.diffDays === 1);
  const longHorizonTasks = proactiveAlerts.filter(item => item.diffDays > 3);

  const handleInjectDemoTasksForAlerts = () => {
    // Helper to get formatted date string YYYY-MM-DD
    const formatDateOffset = (days: number) => {
      const d = new Date();
      d.setDate(today.getDate() + days);
      return d.toISOString().split("T")[0];
    };

    // 1 Week Task
    onAddTask({
      title: "Launch Beta Presentation Prep",
      description: "Analyze market feedback, compile visual slides, and practice speech. This task has a 1-week deadline to track alert status.",
      priority: "Medium",
      deadline: formatDateOffset(7)
    });

    // 3 Days Task
    onAddTask({
      title: "Draft Strategic Q3 Budget Spreadsheet",
      description: "Process departmental expense files, review margin targets, and compile financial models. 3 days remaining before submission.",
      priority: "High",
      deadline: formatDateOffset(3)
    });

    // 1 Day Task
    onAddTask({
      title: "Deploy Urgent Production Security Patch",
      description: "Apply security firmware updates and test database routing in stage environment. Due tomorrow!",
      priority: "High",
      deadline: formatDateOffset(1)
    });

    // Long scope (>3 days) Task
    onAddTask({
      title: "Comprehensive Core Architecture Refactoring",
      description: "Refactor backend API endpoints, migrate routing libraries, and optimize query indexes. 10 days until target deadline.",
      priority: "Low",
      deadline: formatDateOffset(10)
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({
      title: newTitle,
      description: newDesc,
      priority: newPriority,
      deadline: newDeadline || new Date(Date.now() + 86400000).toISOString().split("T")[0],
    });
    setNewTitle("");
    setNewDesc("");
    setNewPriority("Medium");
    setNewDeadline("");
    setIsAdding(false);
  };

  const getPriorityColor = (p: Priority) => {
    switch (p) {
      case "High": return "bg-rose-500/10 text-rose-300 border-rose-500/20";
      case "Medium": return "bg-amber-500/10 text-amber-300 border-amber-500/20";
      case "Low": return "bg-slate-500/10 text-slate-300 border-slate-500/20";
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === "Pending") return !t.completed;
    if (filter === "Completed") return t.completed;
    if (filter === "AtRisk") {
      if (t.completed) return false;
      const hoursLeft = (new Date(t.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
      return hoursLeft > 0 && hoursLeft < 24; // Less than 24 hours left
    }
    return true;
  });

  return (
    <div className="space-y-6" id="task-board-root">
      
      {/* ACTION HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white/5 backdrop-blur-2xl p-5 rounded-2xl border border-white/10 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2 tracking-tight">
            <ListTodo className="h-5 w-5 text-indigo-400" />
            Priority Tasks
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Proactively manage tasks & activate the scheduling model</p>
        </div>
        
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-semibold rounded-xl transition-all"
            id="toggle-add-task-btn"
          >
            <Plus className={`h-4 w-4 transition-transform ${isAdding ? "rotate-45" : ""}`} />
            {isAdding ? "Close" : "New Task"}
          </button>
          
          <button
            onClick={onOptimizeTasks}
            disabled={tasks.length === 0 || isOptimizing}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all relative overflow-hidden"
            id="optimize-tasks-btn"
          >
            {isOptimizing ? (
              <>
                <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                <span>Optimizing Schedule...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
                <span>Optimize Schedule</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* WARNINGS & RECOMMENDATIONS SYSTEM */}
      {(warnings.length > 0 || recommendations.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {warnings.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-rose-950/20 backdrop-blur-xl border border-rose-500/20 p-4 rounded-2xl flex gap-3"
            >
              <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-rose-300">Urgent Deadlines</h4>
                <ul className="text-xs text-rose-200 mt-1 space-y-1 list-disc list-inside">
                  {warnings.slice(0, 3).map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}

          {recommendations.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-indigo-950/20 backdrop-blur-xl border border-indigo-500/20 p-4 rounded-2xl flex gap-3"
            >
              <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <h4 className="text-sm font-bold text-indigo-300">Proactive Insights</h4>
                <ul className="text-xs text-indigo-200 mt-1 space-y-1 list-disc list-inside">
                  {recommendations.slice(0, 3).map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* PROACTIVE DEADLINE ALERT & SCOPE ANALYZER WIDGET */}
      <div className="bg-slate-950/20 backdrop-blur-3xl p-5 rounded-2xl border border-white/10 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/25">
              <ShieldAlert className="h-5 w-5 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex flex-wrap items-center gap-1.5">
                Proactive Scope & Deadline Analyzer
                <span className="text-[10px] px-1.5 py-0.5 bg-indigo-500/10 text-indigo-300 rounded border border-indigo-500/20 font-bold uppercase tracking-wider shrink-0">
                  Eara Proactive
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Continuous background analysis of your active timelines</p>
            </div>
          </div>

          <button
            onClick={handleInjectDemoTasksForAlerts}
            className="text-[10px] font-bold bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 shrink-0 self-start sm:sm:self-auto cursor-pointer"
            title="Inject tasks at 7-day, 3-day, 1-day, and 10-day offsets to instantly validate the alert system."
            id="inject-validation-tasks-btn"
            type="button"
          >
            <Sparkles className="h-3 w-3 text-amber-300 animate-pulse" />
            <span>Generate Validation Tasks</span>
          </button>
        </div>

        {/* ALERTS SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* 1. DEADLINE CHECKPOINT ALERTS */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              Active Milestone Alerts
            </h4>
            
            {exactAlerts.length === 0 ? (
              <div className="text-center py-6 bg-white/2 border border-dashed border-white/5 rounded-xl text-slate-500 text-xs">
                No active deadline checkpoint warnings. Try generating validation tasks!
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {exactAlerts.map(({ task, diffDays }) => {
                  let badgeColor = "";
                  let borderStyle = "";
                  let alertLabel = "";
                  
                  if (diffDays === 1) {
                    badgeColor = "bg-rose-500/15 text-rose-300 border-rose-500/30";
                    borderStyle = "border-rose-500/25 bg-rose-950/10";
                    alertLabel = "🚨 1 Day Alert";
                  } else if (diffDays === 3) {
                    badgeColor = "bg-amber-500/15 text-amber-300 border-amber-500/30";
                    borderStyle = "border-amber-500/25 bg-amber-950/10";
                    alertLabel = "⚠️ 3 Days Alert";
                  } else {
                    badgeColor = "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
                    borderStyle = "border-indigo-500/25 bg-indigo-950/10";
                    alertLabel = "📅 1 Week Alert";
                  }

                  return (
                    <div key={task.id} className={`p-3 rounded-xl border flex items-center justify-between gap-3 min-w-0 ${borderStyle}`}>
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                          <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border uppercase shrink-0 ${badgeColor}`}>
                            {alertLabel}
                          </span>
                          <span className="text-xs font-bold text-white truncate min-w-0 flex-1" title={task.title}>{task.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          {diffDays === 1 
                            ? "This objective is due tomorrow. Complete pending actions immediately."
                            : diffDays === 3
                              ? "3 days left. A high-focus sprint is advised to maintain momentum."
                              : "Exactly 1 week remains. Map out prerequisites to avoid a last-minute rush."}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. PROACTIVE SCOPE & BREAKDOWN SUGGESTIONS */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Proactive Scope Suggestions
            </h4>

            {longHorizonTasks.length === 0 ? (
              <div className="text-center py-6 bg-white/2 border border-dashed border-white/5 rounded-xl text-slate-500 text-xs">
                All long-term tasks are fully organized.
              </div>
            ) : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {longHorizonTasks.map(({ task, diffDays }) => (
                  <div key={task.id} className="p-3 bg-violet-950/10 border border-violet-500/20 rounded-xl flex flex-col gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-xs font-bold text-white truncate min-w-0 flex-1" title={task.title}>{task.title}</span>
                        <span className="text-[10px] text-violet-300 font-bold bg-violet-500/15 border border-violet-500/25 px-1.5 py-0.5 rounded shrink-0">
                          {diffDays} days left
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                        This task has a longer timeline. We recommend breaking its scope into daily actionable sub-tasks.
                      </p>
                    </div>

                    <button
                      onClick={() => onBreakdownTask(task.id)}
                      disabled={breakingTaskId === task.id}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[10px] font-bold bg-violet-600/30 hover:bg-violet-600 text-violet-200 hover:text-white border border-violet-500/35 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                      type="button"
                    >
                      {breakingTaskId === task.id ? (
                        <>
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                          <span>AI Planning Scope...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3 text-amber-300 animate-pulse" />
                          <span>⚡ Auto-Breakdown into Sub-Tasks</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ADD TASK TRANSITIONAL FORM */}
      <AnimatePresence>
        {isAdding && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-4 overflow-hidden shadow-2xl"
            id="add-task-form"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Finalize project report"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Deadline Date</label>
                <input
                  type="date"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Description / Sub-objectives</label>
              <textarea
                placeholder="Details, resources or subtasks to accomplish..."
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-400">Priority Level:</span>
                <div className="flex items-center gap-1.5">
                  {(["High", "Medium", "Low"] as Priority[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewPriority(p)}
                      className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all ${
                        newPriority === p 
                          ? p === "High" ? "bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.1)]" 
                            : p === "Medium" ? "bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.1)]"
                            : "bg-slate-500/20 text-slate-300 border-slate-500/40"
                          : "bg-white/5 text-slate-400 border-white/5 hover:bg-white/10"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md shadow-indigo-600/20 transition-all"
                >
                  Create Task
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* FILTER BUTTONS ROW */}
      <div className="flex items-center gap-1.5 border-b border-white/10 pb-2 overflow-x-auto">
        {(["All", "Pending", "Completed", "AtRisk"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 text-xs font-bold rounded-full transition-all whitespace-nowrap ${
              filter === tab
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            {tab === "AtRisk" ? "⚠️ Urgent (24h)" : tab}
            <span className="ml-1.5 px-1.5 py-0.5 bg-white/5 text-slate-300 rounded-full text-[10px] border border-white/5">
              {tab === "All" && tasks.length}
              {tab === "Pending" && tasks.filter(t => !t.completed).length}
              {tab === "Completed" && tasks.filter(t => t.completed).length}
              {tab === "AtRisk" && tasks.filter(t => {
                if (t.completed) return false;
                const hoursLeft = (new Date(t.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
                return hoursLeft > 0 && hoursLeft < 24;
              }).length}
            </span>
          </button>
        ))}
      </div>

      {/* TASKS TIMELINE CONTAINER */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {filteredTasks.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-12 bg-white/5 rounded-2xl border border-white/5 shadow-xl"
            >
              <ListTodo className="h-8 w-8 text-slate-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-300">No matching tasks</p>
              <p className="text-xs text-slate-500 mt-1">Ready to create or breakdown some goals?</p>
            </motion.div>
          ) : (
            filteredTasks.map((task) => (
              <motion.div
                key={task.id}
                layoutId={`task-card-${task.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -50 }}
                className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  task.completed 
                    ? "border-white/5 bg-white/2 backdrop-blur-md opacity-50" 
                    : "bg-white/5 backdrop-blur-xl border-white/10 hover:border-white/20 hover:bg-white/8 shadow-md"
                }`}
              >
                {/* Task Left Detail */}
                <div className="flex items-start gap-3.5 flex-1">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className={`h-5 w-5 rounded-full border flex items-center justify-center mt-1 transition-all shrink-0 ${
                      task.completed 
                        ? "bg-indigo-500 border-indigo-500 text-white" 
                        : "border-white/30 hover:border-indigo-400 hover:bg-indigo-500/10"
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm font-semibold text-white break-words ${task.completed ? "line-through text-slate-500" : ""}`}>
                        {task.title}
                      </h3>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                      {(() => {
                        if (task.completed || !task.deadline) return null;
                        const dl = new Date(task.deadline);
                        dl.setHours(0, 0, 0, 0);
                        const diffTime = dl.getTime() - today.getTime();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        if (diffDays === 1) {
                          return (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md border bg-rose-500/10 text-rose-300 border-rose-500/30 animate-pulse flex items-center gap-1">
                              <ShieldAlert className="h-2.5 w-2.5 text-rose-400" />
                              🚨 1 Day Alert
                            </span>
                          );
                        }
                        if (diffDays === 3) {
                          return (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md border bg-amber-500/10 text-amber-300 border-amber-500/30 flex items-center gap-1">
                              <ShieldAlert className="h-2.5 w-2.5 text-amber-400" />
                              ⚠️ 3 Days Alert
                            </span>
                          );
                        }
                        if (diffDays === 7) {
                          return (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md border bg-indigo-500/10 text-indigo-300 border-indigo-500/30 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 text-indigo-400" />
                              📅 1 Week Alert
                            </span>
                          );
                        }
                        return null;
                      })()}
                      {task.suggestedStartTime && (
                        <span className="flex items-center gap-1 text-[10px] font-bold bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/20">
                          <Sparkles className="h-2.5 w-2.5 text-amber-300 animate-pulse" />
                          AI Focus Slot: {task.suggestedStartTime}
                        </span>
                      )}
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-300 max-w-xl leading-relaxed">{task.description}</p>
                    )}
                    
                    {/* Time Context Meta */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-slate-500" />
                        Deadline: {task.deadline}
                      </span>
                      {task.suggestedDurationMinutes && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-500" />
                          Focus Window: {task.suggestedDurationMinutes} mins
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI Reasoning Panel / Delete block */}
                <div className="flex items-start md:items-center justify-between md:justify-end gap-3 shrink-0 pt-3 md:pt-0 border-t border-white/5 md:border-t-0">
                  {task.aiReasoning && (
                    <div className="group relative">
                      <span className="flex items-center gap-1 text-xs text-slate-300 bg-white/5 hover:bg-indigo-500/10 hover:text-indigo-300 px-2.5 py-1 rounded-lg border border-white/10 transition-all cursor-help">
                        <BadgeInfo className="h-3.5 w-3.5 text-indigo-400" />
                        AI Focus Strategy
                      </span>
                      <div className="absolute right-0 bottom-full mb-2 w-72 bg-slate-900/95 backdrop-blur-2xl text-white p-3.5 rounded-xl text-xs border border-white/10 shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 z-30">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-300 mb-1.5 uppercase tracking-wider">
                          <Sparkles className="h-3 w-3 text-amber-300 animate-pulse" />
                          Companion Prioritization Strategy
                        </div>
                        <p className="leading-relaxed text-slate-200">{task.aiReasoning}</p>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                    title="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
