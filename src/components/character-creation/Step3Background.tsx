import { usePlayerStore, BackgroundSkill } from "@/store/playerStore";
import { ChevronLeft, ChevronRight, Briefcase, Paintbrush, Monitor, X } from "lucide-react";

export default function Step3Background({ onNext, onPrev }: { onNext: () => void, onPrev: () => void }) {
  const { background, setBackground } = usePlayerStore();

  const skills: { id: BackgroundSkill; label: string; desc: string; icon: any; color: string }[] = [
    { id: "Corporate", label: "Corporate Slave", desc: "High discipline, stable income, high stress.", icon: Briefcase, color: "text-amber-500" },
    { id: "Technology", label: "Tech Nerd", desc: "High focus, logical thinking, poor social skills.", icon: Monitor, color: "text-emerald-500" },
    { id: "Creative", label: "Creative Artist", desc: "High creativity, erratic income, emotional.", icon: Paintbrush, color: "text-purple-500" },
    { id: "None", label: "Blank Slate", desc: "Start with nothing. Average in everything.", icon: X, color: "text-zinc-500" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center mb-2">
        <h2 className="text-3xl font-bold mb-2">Starting Background</h2>
        <p className="text-zinc-400">What did you do before this?</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {skills.map((skill) => {
          const Icon = skill.icon;
          const isActive = background.startingSkill === skill.id;
          return (
            <button
              key={skill.id}
              onClick={() => setBackground({ startingSkill: skill.id })}
              className={`p-6 rounded-2xl border text-left transition-all flex items-center gap-6 ${
                isActive
                  ? "bg-zinc-800 border-white ring-1 ring-white"
                  : "bg-zinc-900 border-zinc-800 hover:border-zinc-600"
              }`}
            >
              <div className={`p-4 rounded-full bg-zinc-950/50 ${isActive ? skill.color : "text-zinc-500"}`}>
                <Icon size={32} />
              </div>
              <div>
                <div className="text-xl font-bold text-white mb-1">{skill.label}</div>
                <div className="text-zinc-400 leading-relaxed">{skill.desc}</div>
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex justify-between">
        <button
          onClick={onPrev}
          className="flex items-center gap-2 text-zinc-400 px-4 py-3 rounded-full hover:bg-zinc-900 transition-colors"
        >
          <ChevronLeft size={20} /> Back
        </button>
        <button
          onClick={onNext}
          className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-semibold hover:bg-zinc-200 transition-colors"
        >
          Next Step <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
