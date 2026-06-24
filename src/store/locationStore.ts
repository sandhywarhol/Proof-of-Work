import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { WorldLocation } from '@/types/location';
import { useEncounterStore } from './encounterStore';
import { useDialogStore } from './dialogStore';

export interface LocationStore {
  unlockedLocations: string[];
  currentLocationId: string;

  // Static DB of all locations
  locations: WorldLocation[];

  // Actions
  unlockLocation: (locationId: string) => void;
  travelTo: (locationId: string) => boolean;
  resetLocation: () => void;
}

const initialLocations: WorldLocation[] = [
  {
    id: 'loc_home',
    name: { en: 'Home', id: 'Rumah' },
    description: { en: 'Your personal space.', id: 'Tempat tinggal pribadimu.' },
    category: 'Core',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/home.png',
    buffs: [{ type: 'EnergyRecovery', value: 1.2 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_bed',
    name: { en: 'Bed', id: 'Kasur' },
    description: { en: 'Where you rest and sleep.', id: 'Tempat beristirahat dan tidur.' },
    category: 'Core',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/bed.png', // Assuming bed.png exists
    buffs: [{ type: 'EnergyRecovery', value: 1.5 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_workspace',
    name: { en: 'Workspace', id: 'Ruang Kerja' },
    description: { en: 'Place to build projects and work.', id: 'Tempat membangun project dan bekerja.' },
    category: 'Core',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/workspace.png',
    buffs: [{ type: 'ProjectEfficiency', value: 1.1 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_web3_hub',
    name: { en: 'Web3 Hub', id: 'Web3 Hub' },
    description: { en: 'Center of Web3 activities.', id: 'Pusat aktivitas Web3.' },
    category: 'Career',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/web3 hub.png',
    buffs: [{ type: 'NetworkingGain', value: 1.5 }, { type: 'OpportunityDiscovery', value: 1.2 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_cafe',
    name: { en: 'Cafe', id: 'Kafe' },
    description: { en: 'Casual meeting place.', id: 'Tempat pertemuan kasual.' },
    category: 'Relationship',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/cafe.png',
    buffs: [{ type: 'RelationshipGrowth', value: 1.2 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_gym',
    name: { en: 'Gym', id: 'Gym' },
    description: { en: 'A fitness center to build stamina and relieve stress.', id: 'Kebugaran untuk menambah stamina dan meredakan stress.' },
    category: 'Health',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/gym.png',
    buffs: [{ type: 'FitnessGain', value: 1.3 }, { type: 'HealthGain', value: 1.1 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_market',
    name: { en: 'Stock Market', id: 'Pasar Saham' },
    description: { en: 'The commercial area to trade stocks and assets.', id: 'Area komersial untuk trading saham dan aset.' },
    category: 'Marketplace',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/Stock Market.png',
    buffs: [{ type: 'WealthGain', value: 1.15 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_park',
    name: { en: 'City Park', id: 'Taman Kota' },
    description: { en: 'A peaceful green area to unwind.', id: 'Area hijau yang damai untuk melepas penat.' },
    category: 'Relationship',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/park.png',
    buffs: [{ type: 'MentalRecovery', value: 1.25 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_crypto_exchange',
    name: { en: 'Marketing Agency', id: 'Agensi Pemasaran' },
    description: { en: 'Scale your brand and launch marketing campaigns.', id: 'Kembangkan merekmu dan jalankan kampanye pemasaran.' },
    category: 'Financial',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/marketing agency.png',
    buffs: [{ type: 'WealthGain', value: 1.3 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_coworking',
    name: { en: 'Conference Hall', id: 'Aula Konferensi' },
    description: { en: 'Attend tech panels and global summits.', id: 'Hadiri panel teknologi dan pertemuan global.' },
    category: 'Career',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/conference hall.png',
    buffs: [{ type: 'NetworkingGain', value: 1.25 }, { type: 'LearningSpeed', value: 1.2 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_food_street',
    name: { en: 'Family Restaurant', id: 'Restoran Keluarga' },
    description: { en: 'Enjoy a hearty meal with friends and family.', id: 'Nikmati hidangan lezat bersama teman dan keluarga.' },
    category: 'Relationship',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/restaurant.png',
    buffs: [{ type: 'EnergyRecovery', value: 1.15 }, { type: 'RelationshipGrowth', value: 1.1 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_game_center',
    name: { en: 'Bar', id: 'Bar' },
    description: { en: 'Grab a drink and chat with the regulars.', id: 'Pesan minuman dan ngobrol santai dengan para pengunjung.' },
    category: 'Relationship',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/bar.png',
    buffs: [{ type: 'MentalRecovery', value: 1.35 }],
    travelCost: { energy: 0, money: 0, time: 0 }
  },
  {
    id: 'loc_bank',
    name: { en: 'Bank', id: 'Bank' },
    description: { en: 'Manage your wealth, deposit savings, or take loans.', id: 'Kelola kekayaanmu, simpan tabungan, atau ambil pinjaman.' },
    category: 'Financial',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/Bank.png',
    buffs: [{ type: 'WealthGain', value: 1.1 }],
    travelCost: { energy: 5, money: 2, time: 1 }
  },
  {
    id: 'loc_electronics_store',
    name: { en: 'Electronics Store', id: 'Toko Elektronik' },
    description: { en: 'Buy gears to boost your digital productivity.', id: 'Beli peralatan untuk meningkatkan produktivitas digitalmu.' },
    category: 'Marketplace',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/electronic shop.png',
    buffs: [{ type: 'LearningSpeed', value: 1.1 }],
    travelCost: { energy: 5, money: 5, time: 1 }
  },
  {
    id: 'loc_home_depot',
    name: { en: 'Home Depot', id: 'Toko Perlengkapan' },
    description: { en: 'Buy furniture and vehicles to improve your life.', id: 'Beli perabotan dan kendaraan untuk meningkatkan hidupmu.' },
    category: 'Marketplace',
    isUnlockedDefault: true,
    backgroundImage: '/images/Background/home depot.png',
    buffs: [{ type: 'ProjectEfficiency', value: 1.1 }],
    travelCost: { energy: 10, money: 5, time: 2 }
  }
];

export const useLocationStore = create<LocationStore>()(
  persist(
    (set, get) => ({
      unlockedLocations: initialLocations.map(l => l.id),
      currentLocationId: 'loc_home',
      locations: initialLocations,

      unlockLocation: (locationId) => set((state) => {
        if (state.unlockedLocations.includes(locationId)) return state;
        return { unlockedLocations: [...state.unlockedLocations, locationId] };
      }),

      travelTo: (locationId) => {
        useEncounterStore.getState().closeEncounter();
        useDialogStore.setState({ activeDialog: null });
        set({ currentLocationId: locationId });
        return true;
      },

      resetLocation: () => set({
        unlockedLocations: initialLocations.map(l => l.id),
        currentLocationId: 'loc_home',
      }),
    }),
    { 
      name: 'location-storage',
      partialize: (state) => ({ 
        unlockedLocations: state.unlockedLocations,
        currentLocationId: state.currentLocationId
      }),
      merge: (persistedState: any, currentState) => ({
        ...currentState,
        ...persistedState,
        locations: currentState.locations // force keep the static locations from code
      })
    }
  )
);
