import { usePlayerStore, RelationshipStatus, HousingType } from "@/store/playerStore";
import { ChevronLeft, ChevronRight, Home, Heart } from "lucide-react";

export default function Step2Life({ onNext, onPrev }: { onNext: () => void, onPrev: () => void }) {
  const { lifeConditions, setLifeConditions } = usePlayerStore();

  const relationships: { id: RelationshipStatus; label: string; desc: string }[] = [
    { id: "Single", label: "Single", desc: "No attachments, full freedom." },
    { id: "Dating", label: "Dating", desc: "Has a partner, takes time & money." },
    { id: "Married", label: "Married", desc: "Shared finances, deep commitment." },
    { id: "Divorced", label: "Divorced", desc: "Emotional baggage, possible alimony." },
  ];

  const housingOptions: { id: HousingType; label: string; desc: string; cost: string }[] = [
    { id: "Family Home", label: "Family Home", desc: "Living with parents.", cost: "Free/Low" },
    { id: "Rent Room", label: "Kost / Room", desc: "Standard living for singles.", cost: "Medium" },
    { id: "Apartment", label: "Apartment", desc: "Comfortable and private.", cost: "High" },
    { id: "Own House", label: "Own House", desc: "Requires mortgage payments.", cost: "Very High" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="text-center mb-2">
        <h2 className="text-3xl font-bold mb-2">Life Conditions</h2>
        <p className="text-zinc-400">Where are you right now?</p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-white">
          <Heart className="text-pink-500" size={24} />
          Relationship Status
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {relationships.map((rel) => (
            <button
              key={rel.id}
              onClick={() => setLifeConditions({ relationshipStatus: rel.id })}
              className={`p-4 rounded-xl border text-left transition-all ${
                lifeConditions.relationshipStatus === rel.id
                  ? "bg-zinc-800 border-pink-500 ring-1 ring-pink-500"
                  : "bg-zinc-900 border-zinc-800 hover:border-zinc-600"
              }`}
            >
              <div className="font-bold text-white mb-1">{rel.label}</div>
              <div className="text-sm text-zinc-400">{rel.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-white">
          <Home className="text-blue-500" size={24} />
          Housing Situation
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {housingOptions.map((house) => (
            <button
              key={house.id}
              onClick={() => setLifeConditions({ housing: house.id })}
              className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                lifeConditions.housing === house.id
                  ? "bg-zinc-800 border-blue-500 ring-1 ring-blue-500"
                  : "bg-zinc-900 border-zinc-800 hover:border-zinc-600"
              }`}
            >
              <div>
                <div className="font-bold text-white mb-1">{house.label}</div>
                <div className="text-sm text-zinc-400">{house.desc}</div>
              </div>
              <div className="text-xs font-medium text-blue-400 mt-3 bg-blue-500/10 inline-block px-2 py-1 rounded w-max">
                Cost: {house.cost}
              </div>
            </button>
          ))}
        </div>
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
