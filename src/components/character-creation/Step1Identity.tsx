import { useState } from "react";
import { usePlayerStore, Gender } from "@/store/playerStore";
import { User, ChevronRight } from "lucide-react";

export default function Step1Identity({ onNext }: { onNext: () => void }) {
  const { identity, setIdentity } = usePlayerStore();
  const [nameError, setNameError] = useState("");

  const handleNext = () => {
    if (!identity.name || identity.name.trim().length < 2) {
      setNameError("Name must be at least 2 characters.");
      return;
    }
    setNameError("");
    onNext();
  };

  const ages = [18, 22, 25, 30, 35, 40];
  const genders: Gender[] = ["Male", "Female", "Non-binary", "Other"];

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center mb-4">
        <h2 className="text-3xl font-bold mb-2">Who are you?</h2>
        <p className="text-zinc-400">Establish your core identity in this world.</p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-zinc-300">Full Name</label>
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
          <input
            type="text"
            value={identity.name}
            onChange={(e) => setIdentity({ name: e.target.value })}
            placeholder="John Doe"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-white transition-colors"
          />
        </div>
        {nameError && <p className="text-red-500 text-sm mt-1">{nameError}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-zinc-300">Starting Age</label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {ages.map((age) => (
            <button
              key={age}
              onClick={() => setIdentity({ age })}
              className={`py-3 rounded-xl border font-medium transition-all ${
                identity.age === age
                  ? "bg-white text-black border-white"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600"
              }`}
            >
              {age}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-semibold text-zinc-300">Gender</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {genders.map((g) => (
            <button
              key={g}
              onClick={() => setIdentity({ gender: g })}
              className={`py-3 rounded-xl border font-medium transition-all ${
                identity.gender === g
                  ? "bg-white text-black border-white"
                  : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <button
          onClick={handleNext}
          className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-semibold hover:bg-zinc-200 transition-colors"
        >
          Next Step <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
