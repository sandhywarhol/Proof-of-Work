"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { usePlayerStore } from "@/store/playerStore";
import Step1Identity from "@/components/character-creation/Step1Identity";
import Step2Life from "@/components/character-creation/Step2Life";
import Step3Background from "@/components/character-creation/Step3Background";
import Step4Dream from "@/components/character-creation/Step4Dream";

export default function NewGamePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const router = useRouter();
  
  // Handlers
  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));
  
  const finishCreation = () => {
    // In the future, we could trigger an API call here to save to Supabase
    router.push("/dashboard");
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <Step1Identity onNext={nextStep} />;
      case 2:
        return <Step2Life onNext={nextStep} onPrev={prevStep} />;
      case 3:
        return <Step3Background onNext={nextStep} onPrev={prevStep} />;
      case 4:
        return <Step4Dream onFinish={finishCreation} onPrev={prevStep} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      {/* Progress Bar */}
      <div className="w-full max-w-2xl mb-12">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-zinc-400">Step {currentStep} of 4</span>
          <span className="text-sm font-medium text-zinc-400">
            {["Identity", "Life Conditions", "Background", "The Dream"][currentStep - 1]}
          </span>
        </div>
        <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-white"
            initial={{ width: 0 }}
            animate={{ width: `${(currentStep / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Form Container */}
      <div className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {renderStep()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
