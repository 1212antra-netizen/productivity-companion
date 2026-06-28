import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Target, Award, Sparkles, Plus, Check, Clock, Play, Trash2, CalendarCheck,
  ChevronRight, BrainCircuit, RotateCcw
} from "lucide-react";
import { Goal, Habit } from "../types";

interface GoalPlannerProps {
  goals: Goal[];
  habits: Habit[];
  onAddGoal: (goal: Omit<Goal, "id" | "completed">) => void;
  onAddHabit: (habit: Omit<Habit, "id" | "streak" | "history">) => void;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onCompleteHabit: (id: string) => void;
  onResetHabit: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  onInjectSubtasks: (goalId: string, subtasks: Array<{ title: string; description?: string; durationMinutes: number; difficulty: string }>) => void;
}

export default function GoalPlanner({
  goals,
  habits,
  onAddGoal,
  onAddHabit,
  onToggleGoal,
  onDeleteGoal,
  onCompleteHabit,
  onResetHabit,
  onDeleteHabit,
  onInjectSubtasks,
}: GoalPlannerProps) {
  // Goal State
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDesc, setGoalDesc] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  // Habit State
  const [habitTitle, setHabitTitle] = useState("");
  const [habitFreq, setHabitFreq] = useState<"Daily" | "Weekly">("Daily");
  const [isAddingHabit, setIsAddingHabit] = useState(false);

  // AI Breakdown states
  const [breakingGoalId, setBreakingGoalId] = useState<string | null>(null);
  const [breakdownResults, setBreakdownResults] = useState<{
    [goalId: string]: {
      subtasks: Array<{ title: string; description?: string; durationMinutes: number; difficulty: string; order: number }>;
      proactiveAdvice: string;
    };
  }>({});

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    onAddGoal({
      title: goalTitle,
      description: goalDesc,
      deadline: goalDeadline || undefined,
    });
    setGoalTitle("");
    setGoalDesc("");
    setGoalDeadline("");
    setIsAddingGoal(false);
  };

  const handleHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    onAddHabit({
      title: habitTitle,
      frequency: habitFreq,
    });
    setHabitTitle("");
    setIsAddingHabit(false);
  };

  const handleTriggerBreakdown = async (goal: Goal) => {
    setBreakingGoalId(goal.id);
    try {
      const response = await fetch("/api/assistant/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goalTitle: goal.title,
          goalDescription: goal.description,
          deadline: goal.deadline,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to breakdown goal");
      }

      const data = await response.json();
      setBreakdownResults(prev => ({
        ...prev,
        [goal.id]: data,
      }));
    } catch (err) {
      console.error("AI Goal breakdown error:", err);
    } finally {
      setBreakingGoalId(null);
    }
  };

  const handleInject = (goalId: string) => {
    const data = breakdownResults[goalId];
    if (!data) return;
    onInjectSubtasks(goalId, data.subtasks);
    // Clear the result once injected
    setBreakdownResults(prev => {
      const updated = { ...prev };
      delete updated[goalId];
      return updated;
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="goal-planner-root">
      
      {/* 1. GOALS PANEL */}
      <div className="space-y-6">
        <div className="flex items-center justify-between bg-white/5 backdrop-blur-2xl p-4 rounded-2xl border border-white/10 shadow-xl">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Target className="h-5 w-5 text-violet-400" />
              Strategic Goals
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Define high-impact objectives & split into tasks</p>
          </div>
          <button
            onClick={() => setIsAddingGoal(!isAddingGoal)}
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-xl transition-all"
            id="toggle-add-goal-btn"
          >
            <Plus className={`h-4 w-4 transition-transform ${isAddingGoal ? "rotate-45" : ""}`} />
          </button>
        </div>

        {/* Add Goal Form */}
        <AnimatePresence>
          {isAddingGoal && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleGoalSubmit}
              className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-4 overflow-hidden shadow-xl"
              id="add-goal-form"
            >
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Goal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Deliver Senior Project, Run 10K"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Description</label>
                  <input
                    type="text"
                    placeholder="Short summary of target outcome"
                    value={goalDesc}
                    onChange={(e) => setGoalDesc(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Target Date</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingGoal(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white rounded-xl shadow-md shadow-violet-600/20 transition-all"
                >
                  Create Goal
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Goals List */}
        <div className="space-y-4">
          {goals.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-2xl border border-white/5 text-slate-400 shadow-xl">
              <Target className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-300">No active goals</p>
              <p className="text-xs text-slate-500 mt-1">Structure major objectives and use autonomous breakdown features.</p>
            </div>
          ) : (
            goals.map(goal => (
              <motion.div
                key={goal.id}
                className={`p-5 rounded-2xl border transition-all space-y-4 ${
                  goal.completed 
                    ? "border-white/5 bg-white/2 opacity-50" 
                    : "bg-white/5 backdrop-blur-xl border-white/10 hover:border-white/25 hover:bg-white/8 shadow-md"
                }`}
              >
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      onClick={() => onToggleGoal(goal.id)}
                      className={`h-5 w-5 rounded-lg border flex items-center justify-center mt-0.5 transition-all shrink-0 ${
                        goal.completed 
                          ? "bg-violet-500 border-violet-500 text-white" 
                          : "border-white/30 hover:border-violet-400 hover:bg-violet-500/10"
                      }`}
                    >
                      {goal.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <h3 className={`text-sm font-bold text-white break-words ${goal.completed ? "line-through text-slate-500" : ""}`}>
                        {goal.title}
                      </h3>
                      {goal.description && <p className="text-xs text-slate-300 mt-0.5 leading-relaxed break-words">{goal.description}</p>}
                      {goal.deadline && (
                        <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1 font-medium">
                          <Clock className="h-3 w-3 text-slate-500 shrink-0" /> Target Date: {goal.deadline}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteGoal(goal.id)}
                    className="p-1 text-slate-400 hover:text-rose-400 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Autonomous task planning: breakdown trigger button */}
                {!goal.completed && (
                  <div className="pt-2.5 border-t border-white/5">
                    {breakingGoalId === goal.id ? (
                      <div className="flex items-center gap-2.5 text-xs text-violet-400 font-bold py-1">
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-violet-400 border-t-transparent" />
                        <span>Planning tasks & analyzing dependency graphs...</span>
                      </div>
                    ) : breakdownResults[goal.id] ? (
                      <div className="bg-white/2 p-4 rounded-xl border border-white/15 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-violet-300 flex items-center gap-1">
                            <BrainCircuit className="h-4 w-4 text-violet-400 animate-pulse" />
                            Autonomous Plan Generated ({breakdownResults[goal.id].subtasks.length} steps)
                          </span>
                          <button
                            onClick={() => handleInject(goal.id)}
                            className="text-[10px] font-bold bg-violet-600 hover:bg-violet-500 text-white px-3 py-1 rounded-lg transition-all flex items-center gap-1 shadow-md shadow-violet-600/20"
                          >
                            <span>Add To Focus Board</span>
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-xs italic text-slate-300 bg-white/5 px-2.5 py-2 rounded-lg border border-white/5">
                          &ldquo;{breakdownResults[goal.id].proactiveAdvice}&rdquo;
                        </p>
                        <div className="space-y-1.5">
                          {breakdownResults[goal.id].subtasks.map((st, i) => (
                            <div key={i} className="flex items-center justify-between text-xs text-slate-200 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 min-w-0 gap-2">
                              <span className="font-semibold truncate flex-1 min-w-0" title={st.title}>{st.order}. {st.title}</span>
                              <span className="text-[10px] bg-white/5 border border-white/5 px-2 py-0.5 rounded-md text-slate-300 shrink-0">
                                {st.durationMinutes}m • {st.difficulty}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleTriggerBreakdown(goal)}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 rounded-xl transition-all"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        Autonomous Plan: Breakdown goal into steps
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* 2. HABITS PANEL */}
      <div className="space-y-6">
        <div className="flex items-center justify-between bg-white/5 backdrop-blur-2xl p-4 rounded-2xl border border-white/10 shadow-xl">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400 animate-bounce" style={{ animationDuration: "3s" }} />
              Habit Tracker
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Build daily consistency, compound scores, & track streaks</p>
          </div>
          <button
            onClick={() => setIsAddingHabit(!isAddingHabit)}
            className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-xl transition-all"
            id="toggle-add-habit-btn"
          >
            <Plus className={`h-4 w-4 transition-transform ${isAddingHabit ? "rotate-45" : ""}`} />
          </button>
        </div>

        {/* Add Habit Form */}
        <AnimatePresence>
          {isAddingHabit && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleHabitSubmit}
              className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-4 overflow-hidden shadow-xl"
              id="add-habit-form"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Habit Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Morning Meditate, Code 1h"
                    value={habitTitle}
                    onChange={(e) => setHabitTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Frequency</label>
                  <select
                    value={habitFreq}
                    onChange={(e) => setHabitFreq(e.target.value as "Daily" | "Weekly")}
                    className="w-full px-3 py-2 text-xs bg-white/5 border border-white/10 text-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  >
                    <option value="Daily" className="bg-slate-900 text-white">Daily</option>
                    <option value="Weekly" className="bg-slate-900 text-white">Weekly</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingHabit(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md shadow-amber-600/20 transition-all"
                >
                  Track Habit
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Habits List */}
        <div className="space-y-4">
          {habits.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-2xl border border-white/5 text-slate-400 shadow-xl">
              <Award className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-300">No habits configured</p>
              <p className="text-xs text-slate-500 mt-1">Setup regular routines and compile solid streaks.</p>
            </div>
          ) : (
            habits.map(habit => {
              const todayStr = new Date().toISOString().split("T")[0];
              const completedToday = habit.history?.includes(todayStr) || habit.lastCompletedDate === todayStr;

              return (
                <motion.div
                  key={habit.id}
                  className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between gap-4 hover:border-white/20 transition-all shadow-md min-w-0"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      onClick={() => onCompleteHabit(habit.id)}
                      className={`h-9 w-9 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                        completedToday 
                          ? "bg-amber-500 border-amber-500 text-white shadow-[0_0_12px_rgba(245,158,11,0.3)]" 
                          : "border-white/25 hover:border-amber-400 hover:bg-amber-500/10"
                      }`}
                    >
                      <Check className={`h-5 w-5 ${completedToday ? "stroke-[3.5] text-white" : "text-slate-500"}`} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-white break-words">{habit.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[10px] bg-amber-500/10 text-amber-300 px-1.5 py-0.5 rounded-sm font-bold border border-amber-500/20 shrink-0">
                          {habit.frequency}
                        </span>
                        <span className="text-[11px] text-amber-200 flex items-center gap-1 font-semibold animate-pulse shrink-0">
                          🔥 {habit.streak} day streak
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onResetHabit(habit.id)}
                      className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-white/5 rounded-lg transition-colors"
                      title="Reset Streak"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-white/5 rounded-lg transition-colors"
                      title="Delete Habit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
