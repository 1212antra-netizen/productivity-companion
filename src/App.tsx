import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, ListTodo, Target, Calendar, MessageSquare, Mic, MicOff,
  Volume2, VolumeX, ShieldAlert, ArrowRight, BrainCircuit, RefreshCw,
  Send, Trash2, CheckCircle2, Award, Zap, HelpCircle
} from "lucide-react";

import { Task, Goal, Habit, Message, Priority } from "./types";
import TaskBoard from "./components/TaskBoard";
import GoalPlanner from "./components/GoalPlanner";
import CalendarView from "./components/CalendarView";

const INITIAL_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Complete Q3 Budget Forecast",
    description: "Analyze departmental expenses, prepare profit margin forecasts, and compile the final spreadsheet.",
    priority: "High",
    deadline: new Date().toISOString().split("T")[0],
    completed: false,
    suggestedStartTime: `${new Date().toISOString().split("T")[0]} 14:00`,
    suggestedDurationMinutes: 90,
    aiReasoning: "Crucial deadline today. Scheduled for 2:00 PM when focus is typically high, immediately following lunch."
  },
  {
    id: "task-2",
    title: "Review Marketing Creative Assets",
    description: "Provide strategic feedback on visual directions, ad copies, and media assets for the upcoming launch.",
    priority: "Medium",
    deadline: new Date().toISOString().split("T")[0],
    completed: false,
    suggestedStartTime: `${new Date().toISOString().split("T")[0]} 16:30`,
    suggestedDurationMinutes: 45,
    aiReasoning: "Strategic creative work. Post-budget block to balance logical complexity with aesthetic review."
  }
];

const INITIAL_GOALS: Goal[] = [
  {
    id: "goal-1",
    title: "Launch Senior Project Website",
    description: "Complete full production build, verify API keys, write documentation, and deploy to Cloud Run.",
    deadline: new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0],
    completed: false
  }
];

const INITIAL_HABITS: Habit[] = [
  {
    id: "habit-1",
    title: "Code 1 Hour Daily",
    frequency: "Daily",
    streak: 5,
    lastCompletedDate: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    history: [new Date(Date.now() - 86400000).toISOString().split("T")[0]]
  },
  {
    id: "habit-2",
    title: "Mindfulness Meditation",
    frequency: "Daily",
    streak: 3,
    lastCompletedDate: new Date(Date.now() - 86400000).toISOString().split("T")[0],
    history: [new Date(Date.now() - 86400000).toISOString().split("T")[0]]
  }
];

const INITIAL_MESSAGES: Message[] = [
  {
    id: "welcome-msg",
    role: "assistant",
    content: "Greetings! I am your AI Productivity Companion. I have loaded your focus profile. Would you like me to analyze your deadlines for today and optimize your focus slots?",
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
];

export default function App() {
  // Load initial states from localStorage if available
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("companion_tasks");
    return saved ? JSON.parse(saved) : INITIAL_TASKS;
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem("companion_goals");
    return saved ? JSON.parse(saved) : INITIAL_GOALS;
  });

  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem("companion_habits");
    return saved ? JSON.parse(saved) : INITIAL_HABITS;
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem("companion_messages");
    return saved ? JSON.parse(saved) : INITIAL_MESSAGES;
  });

  // UI state
  const [activeTab, setActiveTab] = useState<"tasks" | "goals" | "calendar" | "chat">("tasks");
  const [chatInput, setChatInput] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isChatting, setIsChatting] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // AI advice states
  const [warnings, setWarnings] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [breakingTaskId, setBreakingTaskId] = useState<string | null>(null);
  const [activeRecommendation, setActiveRecommendation] = useState<{
    title: string;
    description: string;
    taskPayload?: Partial<Task>;
  } | null>({
    title: "Smart Rescheduling Recommendation",
    description: "I've detected a heavy concentration of deadlines today. I recommend running the 'AI Schedule Optimizer' to automatically distribute your focus blocks and reduce cognitive load."
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem("companion_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("companion_goals", JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem("companion_habits", JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem("companion_messages", JSON.stringify(messages));
  }, [messages]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Voice Speech synthesis
  const speakText = (text: string) => {
    if (!voiceEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.1;
    window.speechSynthesis.speak(utterance);
  };

  // Simulated Voice assistance
  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    setIsListening(true);
    speakText("Listening for instructions...");

    // Simulate speech-to-text after 3 seconds
    setTimeout(async () => {
      if (!isListening) return;
      setIsListening(false);
      
      const commands = [
        "Optimize my schedule for today",
        "Add a high priority task to review final code by tomorrow",
        "Create a daily habit to drink water"
      ];
      const randomCommand = commands[Math.floor(Math.random() * commands.length)];
      
      // Send to assistant
      await handleSendChatMessage(randomCommand);
    }, 4000);
  };

  // Optimize tasks through API
  const handleOptimizeTasks = async () => {
    setIsOptimizing(true);
    try {
      const response = await fetch("/api/assistant/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks,
          currentDate: new Date().toISOString(),
          preferences: "Maximize morning focus, limit blocks to 90 minutes max."
        })
      });

      if (!response.ok) {
        throw new Error("Optimization request failed.");
      }

      const data = await response.json();
      
      // Map AI optimization results back to current tasks
      const updatedTasks = tasks.map(task => {
        const recommendation = data.optimizedTasks?.find((rec: any) => rec.id === task.id);
        if (recommendation) {
          return {
            ...task,
            priority: recommendation.suggestedPriority || task.priority,
            suggestedStartTime: recommendation.suggestedStartTime || task.suggestedStartTime,
            suggestedDurationMinutes: recommendation.suggestedDurationMinutes || task.suggestedDurationMinutes,
            aiReasoning: recommendation.reasoning || task.aiReasoning
          };
        }
        return task;
      });

      setTasks(updatedTasks);
      if (data.proactiveWarnings) setWarnings(data.proactiveWarnings);
      if (data.generalRecommendations) setRecommendations(data.generalRecommendations);

      // Speak alert
      speakText("Schedule optimization completed successfully. Focus blocks have been distributed.");
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsOptimizing(false);
    }
  };

  // Goal subtask integration
  const handleInjectSubtasks = (goalId: string, subtasks: Array<{ title: string; description?: string; durationMinutes: number; difficulty: string }>) => {
    const today = new Date().toISOString().split("T")[0];
    const newTasksList: Task[] = subtasks.map((st, i) => ({
      id: `task-sub-${Date.now()}-${i}`,
      title: st.title,
      description: st.description || `Subtask from Goal. Difficulty: ${st.difficulty}`,
      priority: st.difficulty === "Hard" ? "High" : st.difficulty === "Medium" ? "Medium" : "Low",
      deadline: today,
      completed: false,
      suggestedDurationMinutes: st.durationMinutes,
      aiReasoning: "Autonomously planned and injected step to complete strategic goal."
    }));

    setTasks(prev => [...newTasksList, ...prev]);

    // Update subtask counts
    setGoals(prev => prev.map(g => {
      if (g.id === goalId) {
        return {
          ...g,
          subtasksCount: (g.subtasksCount || 0) + subtasks.length
        };
      }
      return g;
    }));

    speakText(`Injected ${subtasks.length} actionable items into your focus board.`);
  };

  const analyzeTaskDeadline = (title: string, deadlineStr: string) => {
    if (!deadlineStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dl = new Date(deadlineStr);
    dl.setHours(0, 0, 0, 0);
    const diffTime = dl.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 7) {
      return {
        type: "1week",
        message: `[1 Week Alert] Task "${title}" is due in exactly 1 week! Keep an eye on its milestones.`,
        speech: `Heads up! The task: "${title}" is due in exactly one week.`,
        isScopeWarning: false
      };
    } else if (diffDays === 3) {
      return {
        type: "3days",
        message: `[3 Days Alert] Task "${title}" is due in exactly 3 days. High-focus sprint is recommended.`,
        speech: `Alert! The task: "${title}" is due in three days. Consider focusing on it.`,
        isScopeWarning: false
      };
    } else if (diffDays === 1) {
      return {
        type: "1day",
        message: `[1 Day Alert] Task "${title}" is due tomorrow! Final review and submission required.`,
        speech: `Warning! The task: "${title}" is due tomorrow. Complete it soon.`,
        isScopeWarning: false
      };
    } else if (diffDays > 3) {
      return {
        type: "long_horizon",
        message: `[Scope Suggestion] Task "${title}" has a longer deadline (${diffDays} days away). We suggest breaking it down into smaller sub-tasks.`,
        speech: `Task added. Since its deadline is ${diffDays} days away, I suggest breaking it down into smaller sub-tasks to maintain momentum.`,
        isScopeWarning: true,
        diffDays
      };
    }
    return null;
  };

  const handleBreakdownTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setBreakingTaskId(taskId);
    speakText(`Analyzing scope and planning sub-tasks for ${task.title}...`);

    try {
      const response = await fetch("/api/assistant/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goalTitle: task.title,
          goalDescription: task.description || "Sub-task deadline analysis.",
          deadline: task.deadline,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to breakdown task scope");
      }

      const data = await response.json();
      
      const newTasksList: Task[] = data.subtasks.map((st: any, i: number) => ({
        id: `task-sub-${Date.now()}-${i}`,
        title: `${st.title} (Subtask of: ${task.title})`,
        description: st.description || `Autonomously planned. Difficulty: ${st.difficulty}`,
        priority: st.difficulty === "Hard" ? "High" : st.difficulty === "Medium" ? "Medium" : "Low",
        deadline: task.deadline,
        completed: false,
        suggestedDurationMinutes: st.durationMinutes,
        aiReasoning: `Step ${st.order} generated autonomously by Core Scope Planner. Advice: ${data.proactiveAdvice}`
      }));

      setTasks(prev => [...newTasksList, ...prev]);
      speakText(`Task broken down successfully! I've added ${data.subtasks.length} actionable sub-tasks to your focus board.`);
    } catch (err) {
      console.error(err);
      speakText("Sorry, I had trouble breaking down that task's scope.");
    } finally {
      setBreakingTaskId(null);
    }
  };

  // Add Task
  const handleAddTask = (taskInput: Omit<Task, "id" | "completed">) => {
    const newTask: Task = {
      ...taskInput,
      id: `task-${Date.now()}`,
      completed: false
    };
    setTasks(prev => [newTask, ...prev]);

    // Analyze deadline immediately
    const analysis = analyzeTaskDeadline(taskInput.title, taskInput.deadline);
    if (analysis) {
      speakText(analysis.speech);
      if (analysis.isScopeWarning) {
        setRecommendations(prev => [analysis.message, ...prev]);
      } else {
        setWarnings(prev => [analysis.message, ...prev]);
      }
    } else {
      speakText(`Created task: ${taskInput.title}`);
    }
  };

  const handleToggleTask = (id: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        if (nextState) speakText(`Completed: ${t.title}`);
        return { ...t, completed: nextState };
      }
      return t;
    }));
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  // Goals
  const handleAddGoal = (goalInput: Omit<Goal, "id" | "completed">) => {
    const newGoal: Goal = {
      ...goalInput,
      id: `goal-${Date.now()}`,
      completed: false
    };
    setGoals(prev => [newGoal, ...prev]);
    speakText(`New Strategic Goal: ${goalInput.title}`);
  };

  const handleToggleGoal = (id: string) => {
    setGoals(prev => prev.map(g => g.id === id ? { ...g, completed: !g.completed } : g));
  };

  const handleDeleteGoal = (id: string) => {
    setGoals(prev => prev.filter(g => g.id !== id));
  };

  // Habits
  const handleAddHabit = (habitInput: Omit<Habit, "id" | "streak" | "history">) => {
    const newHabit: Habit = {
      ...habitInput,
      id: `habit-${Date.now()}`,
      streak: 0,
      history: []
    };
    setHabits(prev => [newHabit, ...prev]);
    speakText(`Tracking habit: ${habitInput.title}`);
  };

  const handleCompleteHabit = (id: string) => {
    const todayStr = new Date().toISOString().split("T")[0];
    setHabits(prev => prev.map(h => {
      if (h.id === id) {
        if (h.history.includes(todayStr)) return h; // Already completed today
        const updatedHistory = [...h.history, todayStr];
        speakText(`Habit completed! Keep going!`);
        return {
          ...h,
          streak: h.streak + 1,
          lastCompletedDate: todayStr,
          history: updatedHistory
        };
      }
      return h;
    }));
  };

  const handleResetHabit = (id: string) => {
    setHabits(prev => prev.map(h => h.id === id ? { ...h, streak: 0, history: [] } : h));
    speakText("Streak reset.");
  };

  const handleDeleteHabit = (id: string) => {
    setHabits(prev => prev.filter(h => h.id !== id));
  };

  // AI Assistant chat interaction
  const handleSendChatMessage = async (textToSend?: string) => {
    const msgText = textToSend || chatInput;
    if (!msgText.trim()) return;

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: msgText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setChatInput("");
    setIsChatting(true);

    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMsg],
          context: {
            tasks,
            goals,
            habits,
            currentDate: new Date().toISOString()
          }
        })
      });

      if (!response.ok) {
        throw new Error("Chat assistant failed");
      }

      const data = await response.json();
      const assistantMsg: Message = {
        id: `msg-response-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        speechText: data.speechText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, assistantMsg]);

      // Speak text optimized for voice if speechText is present
      if (data.speechText) {
        speakText(data.speechText);
      } else {
        speakText(data.reply);
      }

      // Check for suggested actions
      if (data.suggestedActions && data.suggestedActions.length > 0) {
        data.suggestedActions.forEach((action: any) => {
          if (action.type === "CREATE_TASK" && action.payload?.title) {
            setActiveRecommendation({
              title: "AI Suggested Task Addition",
              description: `Based on our chat, let's schedule: "${action.payload.title}". Deadline: ${action.payload.deadline || "Tomorrow"}.`,
              taskPayload: {
                title: action.payload.title,
                description: action.payload.description || "Created from AI Chat context.",
                priority: (action.payload.priority as Priority) || "Medium",
                deadline: action.payload.deadline || new Date(Date.now() + 86400000).toISOString().split("T")[0]
              }
            });
          } else if (action.type === "ADVISE_BREAKDOWN") {
            setActiveRecommendation({
              title: "Autonomous Goal Advisory",
              description: `Let's break down your high-impact milestones into automated bite-sized subtasks.`
            });
          }
        });
      }

    } catch (err: any) {
      console.error(err);
    } finally {
      setIsChatting(false);
    }
  };

  // Apply recommendation shortcut
  const handleApplyRecommendation = () => {
    if (activeRecommendation?.taskPayload) {
      handleAddTask(activeRecommendation.taskPayload as Task);
    } else {
      handleOptimizeTasks();
    }
    setActiveRecommendation(null);
  };

  // Progress metrics calculation
  const totalTasks = tasks.length;
  const completedTasksCount = tasks.filter(t => t.completed).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  return (
    <div className="w-full min-h-screen bg-slate-950 flex flex-col md:flex-row overflow-hidden relative text-slate-100 font-sans antialiased" id="glass-app-container">
      
      {/* BACKGROUND MESH GLOWS */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600 rounded-full mix-blend-screen filter blur-[120px] opacity-25 pointer-events-none" />
      <div className="absolute top-1/2 -right-24 w-[500px] h-[500px] bg-purple-600 rounded-full mix-blend-screen filter blur-[150px] opacity-15 pointer-events-none" />
      <div className="absolute -bottom-48 left-1/4 w-[600px] h-[600px] bg-cyan-600 rounded-full mix-blend-screen filter blur-[180px] opacity-15 pointer-events-none" />

      {/* NAVIGATION RAIL (FROSTED BAR) */}
      <nav className="w-full md:w-24 bg-white/5 backdrop-blur-2xl border-b md:border-b-0 md:border-r border-white/10 flex md:flex-col items-center justify-between md:justify-start py-4 md:py-10 px-6 md:px-0 gap-6 md:gap-10 z-20">
        
        {/* LOGO ICON */}
        <div className="w-12 h-12 bg-gradient-to-tr from-indigo-500 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Zap className="w-6 h-6 text-white" />
        </div>

        {/* NAVIGATION ITEMS */}
        <div className="flex md:flex-col gap-3 md:gap-6">
          <button 
            onClick={() => setActiveTab("tasks")}
            className={`p-3 rounded-xl transition-all relative group ${
              activeTab === "tasks" ? "bg-white/10 text-indigo-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
            title="Focus Board"
          >
            <ListTodo className="w-5 h-5" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-slate-900 text-xs rounded-md opacity-0 group-hover:opacity-100 hidden md:block transition-all whitespace-nowrap z-30">Focus Board</span>
          </button>

          <button 
            onClick={() => setActiveTab("goals")}
            className={`p-3 rounded-xl transition-all relative group ${
              activeTab === "goals" ? "bg-white/10 text-violet-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
            title="Strategic Goals"
          >
            <Target className="w-5 h-5" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-slate-900 text-xs rounded-md opacity-0 group-hover:opacity-100 hidden md:block transition-all whitespace-nowrap z-30">Goals & Habits</span>
          </button>

          <button 
            onClick={() => setActiveTab("calendar")}
            className={`p-3 rounded-xl transition-all relative group ${
              activeTab === "calendar" ? "bg-white/10 text-indigo-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
            title="Agenda Calendar"
          >
            <Calendar className="w-5 h-5" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-slate-900 text-xs rounded-md opacity-0 group-hover:opacity-100 hidden md:block transition-all whitespace-nowrap z-30">Calendar View</span>
          </button>

          <button 
            onClick={() => setActiveTab("chat")}
            className={`p-3 rounded-xl transition-all relative group ${
              activeTab === "chat" ? "bg-white/10 text-cyan-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
            }`}
            title="AI Chat Companion"
          >
            <MessageSquare className="w-5 h-5" />
            <span className="absolute left-full ml-2 px-2 py-1 bg-slate-900 text-xs rounded-md opacity-0 group-hover:opacity-100 hidden md:block transition-all whitespace-nowrap z-30">AI Chat</span>
          </button>
        </div>

        {/* VOICE / PREFERENCE PREVIEW */}
        <div className="md:mt-auto flex items-center md:flex-col gap-4">
          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`p-2 rounded-lg border transition-all ${
              voiceEnabled ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "bg-white/5 border-white/10 text-slate-400"
            }`}
            title={voiceEnabled ? "Mute Voice Companion" : "Enable Voice Assistant"}
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          
          <div className="w-8 h-8 rounded-full border border-white/10 bg-slate-800 flex items-center justify-center text-xs font-bold text-indigo-300">
            UI
          </div>
        </div>
      </nav>

      {/* MAIN CONTAINER WORKSPACE */}
      <main className="flex-1 h-screen flex flex-col overflow-y-auto p-4 sm:p-8 md:p-10 gap-6 z-10">
        
        {/* HEADER BRANDING SECTION */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
              Productivity Companion
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 flex items-center gap-2">
              <span>Smart scheduling agenda</span>
              <span className="h-1 w-1 bg-slate-600 rounded-full"></span>
              <span>{new Date().toLocaleDateString("en-US", { weekday: 'long', month: 'short', day: 'numeric' })}</span>
            </p>
          </div>

          <div className="flex items-center gap-4 bg-white/5 backdrop-blur-xl border border-white/10 px-4 py-2.5 rounded-2xl self-start sm:self-auto">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse"></span>
              <span className="text-xs font-bold text-slate-200">Eara Core v1.2</span>
            </div>
            <div className="h-4 w-px bg-white/15"></div>
            <button 
              onClick={() => setActiveTab("chat")} 
              className="text-xs text-indigo-400 font-bold hover:text-indigo-300 transition-colors"
            >
              Consult Companion
            </button>
          </div>
        </header>

        {/* PROACTIVE INTELLIGENCE NOTIFICATION BOARD */}
        <AnimatePresence>
          {activeRecommendation && (
            <motion.section 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gradient-to-r from-indigo-950/40 to-purple-950/30 backdrop-blur-xl border border-white/10 rounded-3xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-5 h-5 text-indigo-400 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-white">{activeRecommendation.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                    {activeRecommendation.description}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                <button 
                  onClick={handleApplyRecommendation}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Apply Recommendation
                </button>
                <button 
                  onClick={() => setActiveRecommendation(null)}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-medium border border-white/10 text-slate-300"
                >
                  Dismiss
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* WORKSPACE AREA */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* Main workspace section */}
          <div className="xl:col-span-8 space-y-6">
            
            {/* TAB INTERFACES */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-2 sm:p-4 rounded-3xl">
              {activeTab === "tasks" && (
                <TaskBoard 
                  tasks={tasks}
                  onAddTask={handleAddTask}
                  onToggleTask={handleToggleTask}
                  onDeleteTask={handleDeleteTask}
                  onOptimizeTasks={handleOptimizeTasks}
                  isOptimizing={isOptimizing}
                  warnings={warnings}
                  recommendations={recommendations}
                  onBreakdownTask={handleBreakdownTask}
                  breakingTaskId={breakingTaskId}
                />
              )}

              {activeTab === "goals" && (
                <GoalPlanner 
                  goals={goals}
                  habits={habits}
                  onAddGoal={handleAddGoal}
                  onAddHabit={handleAddHabit}
                  onToggleGoal={handleToggleGoal}
                  onDeleteGoal={handleDeleteGoal}
                  onCompleteHabit={handleCompleteHabit}
                  onResetHabit={handleResetHabit}
                  onDeleteHabit={handleDeleteHabit}
                  onInjectSubtasks={handleInjectSubtasks}
                />
              )}

              {activeTab === "calendar" && (
                <CalendarView 
                  tasks={tasks}
                  habits={habits}
                  goals={goals}
                />
              )}

              {activeTab === "chat" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-cyan-400" />
                      Dynamic Context Chat
                    </h2>
                    <span className="text-[10px] text-slate-400 tracking-wider uppercase bg-white/5 px-2 py-0.5 rounded-md border border-white/5">
                      Server-side Gemini Core
                    </span>
                  </div>

                  {/* Chat logs */}
                  <div className="h-[350px] overflow-y-auto space-y-4 pr-1 scrollbar-thin scrollbar-thumb-white/10">
                    {messages.map((m) => (
                      <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 border text-xs leading-relaxed ${
                          m.role === "user" 
                            ? "bg-indigo-600/20 border-indigo-500/30 text-indigo-100" 
                            : "bg-white/5 border-white/10 text-slate-100"
                        }`}>
                          <p>{m.content}</p>
                          <span className="block text-[9px] text-slate-400 mt-1 text-right">{m.timestamp}</span>
                        </div>
                      </div>
                    ))}
                    {isChatting && (
                      <div className="flex justify-start">
                        <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5 flex items-center gap-2 text-xs text-slate-400">
                          <div className="animate-bounce h-1.5 w-1.5 bg-slate-400 rounded-full" />
                          <div className="animate-bounce h-1.5 w-1.5 bg-slate-400 rounded-full" style={{ animationDelay: "0.2s" }} />
                          <div className="animate-bounce h-1.5 w-1.5 bg-slate-400 rounded-full" style={{ animationDelay: "0.4s" }} />
                          <span>AI is drafting advice...</span>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input Box */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ask for feedback on tasks or request custom rescheduling rules..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendChatMessage()}
                      className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs placeholder-slate-400 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      onClick={() => handleSendChatMessage()}
                      disabled={isChatting || !chatInput.trim()}
                      className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl transition-all shadow-md shadow-indigo-600/20"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar stats & smart widgets */}
          <div className="xl:col-span-4 space-y-6">
            
            {/* METRIC CIRCULAR TRACKER */}
            <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col">
              <h2 className="font-bold text-base text-white flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-indigo-400" />
                Productivity Target
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Completion percentage of high-value tasks</p>
              
              <div className="flex flex-col items-center justify-center py-6">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90">
                    <circle cx="64" cy="64" r="54" fill="transparent" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="6" />
                    <circle 
                      cx="64" 
                      cy="64" 
                      r="54" 
                      fill="transparent" 
                      stroke="url(#indigoGrad)" 
                      strokeWidth="8" 
                      strokeDasharray="339.29" 
                      strokeDashoffset={339.29 - (339.29 * progressPercent) / 100}
                      className="transition-all duration-1000 ease-out"
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-3xl font-extrabold tracking-tight text-white">{progressPercent}%</span>
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Done</span>
                  </div>
                </div>

                <div className="mt-5 text-center px-4">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {progressPercent >= 100 
                      ? "Outstanding work! All target focus sessions completed." 
                      : progressPercent >= 50 
                        ? "Great velocity. You are past the tipping point." 
                        : totalTasks > 0 
                          ? "Select an action below or let AI schedule a focus block." 
                          : "No tasks active. Create high-priority tasks to initiate statistics."}
                  </p>
                </div>
              </div>
            </section>

            {/* QUICK AI RECOMMENDATIONS PANEL */}
            <section className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-5 space-y-4">
              <h2 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                Intelligent Recommendations
              </h2>
              
              <div className="space-y-3.5">
                <div className="flex gap-3 items-start">
                  <div className="w-2 h-2 rounded-full bg-cyan-400 mt-1.5 animate-ping"></div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-slate-200 font-medium">Hydration Reminder</p>
                    <p className="text-[11px] text-slate-400">You have been active for 90 minutes. Take a 5-minute deep breathing break.</p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-2 h-2 rounded-full bg-indigo-400 mt-1.5"></div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-slate-200 font-medium">Optimize Focus Window</p>
                    <p className="text-[11px] text-slate-400">Schedule deep developer work tomorrow between 9 AM and 11 AM when cognitive stamina is maxed.</p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-2 h-2 rounded-full bg-purple-400 mt-1.5 opacity-60"></div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-slate-400 font-medium">Consolidated Sync</p>
                    <p className="text-[11px] text-slate-500">Group your preparation tasks sequentially before starting final reviews.</p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* BOTTOM VOICE UI COMPONENT */}
        <footer className="h-16 flex flex-col items-center justify-center relative mt-auto border-t border-white/5 pt-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleListening}
              className={`p-3 rounded-full flex items-center justify-center transition-all ${
                isListening 
                  ? "bg-rose-500 text-white animate-pulse" 
                  : "bg-white/5 hover:bg-white/10 border border-white/10 text-indigo-400"
              }`}
              title="Voice Assisted Control"
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 animate-bounce" style={{ animationDuration: "2s" }} />}
            </button>

            {/* AUDIO EQUALIZER VISUALIZER WAVE */}
            <div className="flex items-center gap-1">
              <div className={`w-1 h-3 rounded-full bg-indigo-400/60 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.1s" }}></div>
              <div className={`w-1 h-5 rounded-full bg-indigo-400/80 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.3s" }}></div>
              <div className={`w-1 h-8 rounded-full bg-indigo-400 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.5s" }}></div>
              <div className={`w-1 h-10 rounded-full bg-indigo-400 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.2s" }}></div>
              <div className={`w-1 h-8 rounded-full bg-indigo-400 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.4s" }}></div>
              <div className={`w-1 h-5 rounded-full bg-indigo-400/80 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.1s" }}></div>
              <div className={`w-1 h-3 rounded-full bg-indigo-400/60 transition-all ${isListening ? "animate-bounce" : ""}`} style={{ animationDelay: "0.3s" }}></div>
            </div>
          </div>
          <span className="absolute bottom-0 text-[9px] uppercase tracking-[0.3em] font-bold text-indigo-400/60">
            {isListening ? "Listening for workspace orders..." : "Awaiting microphone action"}
          </span>
        </footer>
      </main>
    </div>
  );
}
