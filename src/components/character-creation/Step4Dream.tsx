import { usePlayerStore, DreamType } from "@/store/playerStore";
import { ChevronLeft, Target, Rocket, DollarSign, Star, Heart, Users, LineChart, X } from "lucide-react";

export default function Step4Dream({ onFinish, onPrev }: { onFinish: () => void, onPrev: () => void }) {
  const { background, setBackground, identity } = usePlayerStore();

  const dreams: { id: DreamType; label: string; icon: any }[] = [
    { id: "Become Founder", label: "Build a Startup", icon: Rocket },
    { id: "Become Rich", label: "Get Filthy Rich", icon: DollarSign },
    { id: "Become Famous", label: "Achieve Fame", icon: Star },
    { id: "Help Family", label: "Help My Family", icon: Heart },
    { id: "Build Community", label: "Lead a Movement", icon: Users },
    { id: "Financial Freedom", label: "Passive Income", icon: LineChart },
    { id: "None", label: "Just Survive", icon: X },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center mb-2">
        <h2 className="text-3xl font-bold mb-2">The Dream</h2>
        <p className="text-zinc-400">What drives {identity.name || "you"} forward?</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {dreams.map((dream) => {
          const Icon = dream.icon;
          const isActive = background.dream === dream.id;
          return (
            <button
              key={dream.id}
              onClick={() => setBackground({ dream: dream.id })}
              className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-3 text-center transition-all min-h-[120px] ${
                isActive
                  ? "bg-indigo-500/10 border-indigo-500 ring-1 ring-indigo-500"
                  : "bg-zinc-900 border-zinc-800 hover:border-zinc-600"
              }`}
            >
              <Icon size={28} className={isActive ? "text-indigo-400" : "text-zinc-500"} />
              <span className={`font-semibold ${isActive ? "text-indigo-300" : "text-zinc-300"}`}>
                {dream.label}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-zinc-800 flex justify-between items-center">
        <button
          onClick={onPrev}
          className="flex items-center gap-2 text-zinc-400 px-4 py-3 rounded-full hover:bg-zinc-900 transition-colors"
        >
          <ChevronLeft size={20} /> Back
        </button>
        <button
          onClick={onFinish}
          className="flex items-center gap-2 bg-indigo-500 text-white px-8 py-3 rounded-full font-bold hover:bg-indigo-400 transition-colors shadow-lg shadow-indigo-500/20"
        >
          <Target size={20} /> Finish & Start Life
        </button>
      </div>
    </div>
  );
}
