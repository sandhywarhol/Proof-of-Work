"use client";

import { usePlayerStore } from "@/store/playerStore";
import { useEconomyStore } from "@/store/economyStore";
import { useProjectStore } from "@/store/projectStore";
import { useState, useEffect } from "react";
import { Building, X, ArrowDownCircle, ArrowUpCircle, DollarSign, Wallet, Lock, Clock, Landmark, Info } from "lucide-react";

interface BankModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BankModal({ isOpen, onClose }: BankModalProps) {
  const { identity, stats, modifyMoney } = usePlayerStore();
  const { savings, timeDeposits, deposit, withdraw, addTimeDeposit, debts, payDebt, takeDebt } = useEconomyStore();
  const { activeProjects } = useProjectStore();
  
  const [phase, setPhase] = useState<'greeting_talk' | 'greeting_choices' | 'menu'>('greeting_talk');
  
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [loanAmount, setLoanAmount] = useState<string>('');
  const [tdAmount, setTdAmount] = useState<string>('');
  const [tdDays, setTdDays] = useState<string>('30');
  const [selectedCollateral, setSelectedCollateral] = useState<string>('');

  // Calculate Credit Limit
  const totalTimeDeposits = timeDeposits.reduce((sum, td) => sum + td.amount, 0);
  const defaultCreditLimit = 5000 + (stats.reputation * 200) + (savings * 0.5) + (totalTimeDeposits * 0.8);
  
  const selectedProject = activeProjects.find(p => p.id === selectedCollateral);
  const collateralValue = selectedProject ? (selectedProject.revenue || 0) * 100 : 0;
  
  const creditLimit = defaultCreditLimit + collateralValue;
  const totalDebt = debts.reduce((sum, d) => sum + d.remainingAmount, 0);
  const availableCredit = Math.max(0, creditLimit - totalDebt);

  // Reset phase when reopened
  useEffect(() => {
    if (isOpen) {
      setPhase('greeting_talk');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDeposit = () => {
    const amount = parseFloat(depositAmount);
    if (!isNaN(amount) && amount > 0 && amount <= stats.money) {
      modifyMoney(-amount);
      deposit(amount);
      setDepositAmount('');
    }
  };

  const handleWithdraw = () => {
    const amount = parseFloat(withdrawAmount);
    if (!isNaN(amount) && amount > 0 && amount <= savings) {
      withdraw(amount);
      modifyMoney(amount);
      setWithdrawAmount('');
    }
  };

  const handleTakeLoan = () => {
    const amount = parseFloat(loanAmount);
    if (!isNaN(amount) && amount > 0 && amount <= availableCredit) {
      takeDebt({
        id: `loan_${Date.now()}`,
        lenderName: "Central Bank",
        principal: amount,
        remainingAmount: amount,
        interestRate: 0.10, // 10% APR
        minimumMonthlyPayment: amount * 0.05, // 5% minimum
        collateralProjectId: selectedCollateral || undefined
      });
      modifyMoney(amount);
      setLoanAmount('');
      setSelectedCollateral('');
    }
  };

  const handlePayDebt = (debtId: string, amount: number) => {
    if (stats.money >= amount) {
      modifyMoney(-amount);
      payDebt(debtId, amount);
    }
  };

  const handleCreateTimeDeposit = () => {
    const amount = parseFloat(tdAmount);
    const days = parseInt(tdDays);
    if (!isNaN(amount) && !isNaN(days) && amount > 0 && amount <= stats.money && days > 0) {
      // e.g. 7% APY -> calculate total interest for N days
      const apy = 0.07;
      const totalInterestRate = (apy / 365) * days;
      
      modifyMoney(-amount);
      addTimeDeposit({
        id: `td_${Date.now()}`,
        amount,
        daysRemaining: days,
        interestRate: totalInterestRate
      });
      setTdAmount('');
    }
  };

  if (phase === 'greeting_talk' || phase === 'greeting_choices') {
    const STICKER_FILTER = "drop-shadow(2px 0 0 white) drop-shadow(-2px 0 0 white) drop-shadow(0 2px 0 white) drop-shadow(0 -2px 0 white) drop-shadow(0 15px 25px rgba(0,0,0,0.6))";
    
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none pb-[12vh]">
        {/* Invisible backdrop for clicking outside if needed, or just let it pass through */}
        <div className="absolute inset-0 pointer-events-auto transition-opacity" onClick={onClose} />
        <img
          src="/images/NPC Bank/Teller Bank.svg"
          alt="Bank Teller"
          className="absolute object-contain object-bottom z-0"
          style={{
            bottom: "-65%",
            left: "60%",
            height: "150%",
            opacity: 1,
            transform: "translateX(-50%)",
            pointerEvents: "auto",
            filter: STICKER_FILTER,
          }}
          draggable={false}
        />

        {phase === 'greeting_talk' && (
          <div
            className="absolute pointer-events-auto cursor-pointer z-10 flex justify-center"
            style={{ bottom: "75px", left: "140px", right: "370px" }}
            onClick={() => setPhase('greeting_choices')}
          >
            <div
              className="relative rounded-[40px] px-10 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.5)] border-4 border-[#e5dec9] w-full max-w-[850px]"
              style={{ background: "#f0ead8", minHeight: "150px" }}
            >
              <div className="absolute -top-4 left-8">
                <span className="bg-[#18180f] text-[#f0ead8] text-[13px] font-black px-4 py-1.5 rounded-full tracking-wide shadow">
                  Bank Teller
                </span>
              </div>
              <p className="text-[#18180f] text-[22px] leading-relaxed font-bold whitespace-pre-line" style={{ minHeight: "64px" }}>
                "Welcome to the Central Bank, {identity?.name || 'Customer'}. How can we assist you with your financial needs today?"
              </p>
              <div className="flex justify-end mt-4">
                <button
                  onClick={e => { e.stopPropagation(); setPhase('greeting_choices'); }}
                  className="flex items-center gap-2.5 bg-[#18180f] hover:bg-emerald-500 text-[#f0ead8] hover:text-[#18180f] font-black text-[13px] tracking-[0.15em] uppercase px-6 py-3 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_4px_20px_rgba(16,185,129,0.3)] transition-all scale-100 hover:scale-105 active:scale-95 cursor-pointer group"
                >
                  <span>Answer</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-1">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'greeting_choices' && (
          <div
            className="absolute pointer-events-auto z-10 flex justify-center"
            style={{ bottom: "80px", left: "140px", right: "370px" }}
          >
            <div className="w-full max-w-[850px]">
              <div className="mb-1.5 ml-1">
                <span className="bg-white/20 backdrop-blur-sm text-white text-[13px] font-black px-3.5 py-1 rounded-full tracking-wide shadow">
                  {identity?.name || 'Customer'}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setPhase('menu')}
                  className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
                  style={{ background: "#f0ead8" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#18180f] font-bold text-[16px] leading-snug">I need banking services</span>
                    <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
                  </div>
                </button>
                <button
                  onClick={onClose}
                  className="group w-full text-left rounded-[20px] px-6 py-4.5 shadow-[0_6px_24px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0 border-2 border-transparent hover:border-[#e5dec9]"
                  style={{ background: "#f0ead8" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#18180f] font-bold text-[16px] leading-snug">Just looking around (Leave)</span>
                    <span className="shrink-0 text-[#18180f]/35 group-hover:text-[#18180f]/70 text-xl group-hover:translate-x-0.5 transition-transform">›</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const QuickAmounts = ({ total, onSelect }: { total: number, onSelect: (val: string) => void }) => (
    <div className="flex gap-1 mt-2">
      {[0.2, 0.5, 0.7, 1].map(pct => (
        <button 
          key={pct} 
          onClick={() => onSelect(Math.floor(total * pct).toString())} 
          className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] font-bold text-zinc-400 hover:text-white py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          {pct === 1 ? 'MAX' : `${pct * 100}%`}
        </button>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-8 mt-16 pointer-events-none">
      <div className="w-full max-w-[1000px] h-[80vh] flex flex-col bg-black/80 backdrop-blur-3xl border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)] rounded-3xl overflow-hidden font-sans relative pointer-events-auto">
        {/* Header */}
        <div className="flex justify-between items-center px-8 py-5 border-b border-white/10 bg-white/5 shrink-0">
          <div className="flex items-center gap-4">
            <Landmark size={24} className="text-white" />
            <h1 className="text-xl font-black text-white uppercase tracking-widest">Central Bank</h1>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white bg-white/5 p-2 rounded-full border border-white/10 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] p-8 flex flex-col gap-6">
          {/* Top Row: Cash & Savings */}
          <div className="grid grid-cols-[1fr_2fr] gap-6">
            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 flex flex-col justify-center items-center text-center">
              <DollarSign size={32} className="text-zinc-400 mb-2 opacity-50" />
              <div className="text-xs text-zinc-500 font-bold tracking-widest uppercase mb-1">Cash on Hand</div>
              <div className="text-4xl font-black text-white">${stats.money.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
            </div>
            
            <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2 text-white font-bold uppercase tracking-widest text-sm">
                  <Wallet size={16} className="text-zinc-400" /> Savings Account (5% APY)
                </div>
                <div className="text-3xl font-black text-white">${savings.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs text-zinc-500 uppercase font-bold">Deposit</label>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input type="number" placeholder="Amount" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/30 transition-colors" />
                      <button onClick={handleDeposit} disabled={!depositAmount || parseFloat(depositAmount) > stats.money || parseFloat(depositAmount) <= 0} className="bg-white text-black font-black px-4 py-2 rounded-xl hover:bg-zinc-200 disabled:opacity-30 cursor-pointer transition-colors">
                        <ArrowUpCircle size={20} />
                      </button>
                    </div>
                    <QuickAmounts total={stats.money} onSelect={setDepositAmount} />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs text-zinc-500 uppercase font-bold">Withdraw</label>
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input type="number" placeholder="Amount" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/30 transition-colors" />
                      <button onClick={handleWithdraw} disabled={!withdrawAmount || parseFloat(withdrawAmount) > savings || parseFloat(withdrawAmount) <= 0} className="bg-white/10 text-white font-black px-4 py-2 rounded-xl hover:bg-white/20 disabled:opacity-30 cursor-pointer transition-colors border border-white/10">
                        <ArrowDownCircle size={20} />
                      </button>
                    </div>
                    <QuickAmounts total={savings} onSelect={setWithdrawAmount} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Middle Row: Time Deposits (Deposito) */}
          <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-6 text-white font-bold uppercase tracking-widest text-sm">
              <Lock size={16} className="text-zinc-400" /> Time Deposits (7% APY)
            </div>
            
            <div className="grid grid-cols-[1fr_1fr] gap-8">
              <div>
                <label className="text-xs text-zinc-500 uppercase font-bold mb-3 block">Create New Deposit</label>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <input type="number" placeholder="Amount to lock" value={tdAmount} onChange={(e) => setTdAmount(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    <QuickAmounts total={stats.money} onSelect={setTdAmount} />
                  </div>
                  <select value={tdDays} onChange={(e) => setTdDays(e.target.value)} className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/30 transition-colors">
                    <option value="30">30 Days</option>
                    <option value="90">90 Days</option>
                    <option value="180">180 Days</option>
                    <option value="365">1 Year (365 Days)</option>
                  </select>
                  <button onClick={handleCreateTimeDeposit} disabled={!tdAmount || parseFloat(tdAmount) <= 0 || parseFloat(tdAmount) > stats.money} className="w-full bg-white text-black font-bold py-3 rounded-xl hover:bg-zinc-200 disabled:opacity-30 cursor-pointer mt-1 transition-colors">
                    Lock Funds
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-500 uppercase font-bold mb-3 block">Active Deposits</label>
                {timeDeposits.length > 0 ? (
                  <div className="flex flex-col gap-2 overflow-y-auto max-h-[160px] pr-2">
                    {timeDeposits.map(td => (
                      <div key={td.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center">
                        <div>
                          <div className="text-white font-bold">${td.amount.toLocaleString(undefined, {maximumFractionDigits: 2})}</div>
                          <div className="text-[10px] text-zinc-400">Yield: +{(td.interestRate * 100).toFixed(2)}%</div>
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/10 border border-white/10 text-white px-3 py-1.5 rounded-lg">
                          <Clock size={12} className="text-zinc-400" /> <span className="text-xs font-bold">{td.daysRemaining}d</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-zinc-500 text-sm font-bold border-2 border-dashed border-white/10 rounded-xl">
                    No active time deposits
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-6 text-white font-bold uppercase tracking-widest text-sm">
              <Building size={16} className="text-zinc-400" /> Loans & Debts
            </div>
            
            <div className="grid grid-cols-[1fr_1fr] gap-8">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs text-zinc-500 uppercase font-bold block">Request a Loan</label>
                  <span className="text-xs font-black text-white">Available: ${availableCredit.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                </div>
                
                {/* Collateral Selection */}
                <div className="mb-3">
                  <select 
                    value={selectedCollateral} 
                    onChange={(e) => setSelectedCollateral(e.target.value)} 
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-300 focus:outline-none focus:border-white/30 transition-colors"
                  >
                    <option value="">No Collateral (Default Limit)</option>
                    {activeProjects.filter(p => !debts.some(d => d.collateralProjectId === p.id)).map(p => (
                      <option key={p.id} value={p.id}>
                        {p.customName || p.templateId} (Value: ${(p.revenue * 100).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  {/* Limit Breakdown */}
                  <div className="flex justify-between items-center text-[10px] text-zinc-500 mb-1 px-1">
                    <span>Default Limit: ${(defaultCreditLimit).toLocaleString()}</span>
                    {selectedCollateral && <span>+ Collateral: ${(collateralValue).toLocaleString()}</span>}
                  </div>

                  <div className="flex flex-col gap-1">
                    <input type="number" placeholder="Amount" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-white/30 transition-colors" />
                    <QuickAmounts total={availableCredit} onSelect={setLoanAmount} />
                  </div>
                  
                  {/* Calculator Display */}
                  {parseFloat(loanAmount) > 0 && (
                    <div className="text-xs text-blue-300 font-bold px-1 flex justify-between items-center">
                      <span>Est. Daily Payment:</span>
                      <span>${(parseFloat(loanAmount) * 0.05).toLocaleString(undefined, {maximumFractionDigits: 2})}</span>
                    </div>
                  )}

                  <button onClick={handleTakeLoan} disabled={!loanAmount || parseFloat(loanAmount) <= 0 || parseFloat(loanAmount) > availableCredit} className="w-full bg-white text-black font-bold px-6 py-3 rounded-xl hover:bg-zinc-200 disabled:opacity-30 cursor-pointer transition-colors mt-2">
                    Borrow
                  </button>
                </div>
                <div className="mt-3 flex items-start gap-2 bg-white/5 rounded-lg p-3 border border-white/10 text-zinc-300 text-[10px] leading-relaxed">
                  <Info size={14} className="shrink-0 mt-0.5 text-zinc-400" />
                  <p>
                    Loans require a daily minimum payment. <b>Warning:</b> If your cash is negative for 3 days, the Bank will <b>seize your collateral project</b> and personal assets.
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-500 uppercase font-bold mb-3 block">Active Loans</label>
                {debts.length > 0 ? (
                  <div className="flex flex-col gap-2 overflow-y-auto max-h-[140px] pr-2">
                    {debts.map(debt => {
                      const collateralProj = debt.collateralProjectId ? activeProjects.find(p => p.id === debt.collateralProjectId) : null;
                      return (
                        <div key={debt.id} className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center">
                          <div>
                            <div className="text-white font-bold text-sm">{debt.lenderName}</div>
                            <div className="text-white font-black">${debt.remainingAmount.toLocaleString(undefined, {maximumFractionDigits: 2})}</div>
                            {collateralProj && (
                              <div className="text-[10px] text-orange-400 mt-1 font-bold">
                                Collateral: {collateralProj.customName || collateralProj.templateId}
                              </div>
                            )}
                          </div>
                          <button onClick={() => handlePayDebt(debt.id, Math.min(debt.remainingAmount, stats.money))} disabled={stats.money <= 0} className="bg-white/10 border border-white/10 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-white/20 disabled:opacity-50 cursor-pointer transition-colors">
                            Pay Max
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-center text-zinc-500 text-sm font-bold border-2 border-dashed border-white/10 rounded-xl py-6">
                    No active loans. Keep it up!
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
