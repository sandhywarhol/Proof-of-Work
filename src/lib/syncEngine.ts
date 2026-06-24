import { supabase } from './supabase';
import { usePlayerStore } from '@/store/playerStore';

let syncTimer: NodeJS.Timeout | null = null;
const SYNC_DEBOUNCE_MS = 2000;

// Serialize the full playerStore state as JSON and save to Supabase
export const syncStateToCloud = async (userId: string) => {
  if (!userId) return;

  const state = usePlayerStore.getState();

  try {
    // Build a compact save payload — omit functions, keep only serializable state
    const savePayload = {
      day: state.day,
      language: state.language,
      hasSeenOnboarding: state.hasSeenOnboarding,
      hasBuilderPass: state.hasBuilderPass,
      identity: state.identity,
      lifeConditions: state.lifeConditions,
      background: state.background,
      stats: state.stats,
      skills: state.skills,
      relationships: state.relationships,
      eventHistory: state.eventHistory,
      opportunities: state.opportunities,
      activeJobs: state.activeJobs,
      portfolio: state.portfolio,
      marketPrices: state.marketPrices,
      priceHistory: state.priceHistory,
      lastSaved: Date.now(),
    };

    await supabase.from('players').upsert({
      id: userId,
      username: state.identity.name,
      avatar_url: state.identity.avatarUrl,
      money: state.stats.money,
      energy: state.stats.energy,
      day: state.day,
      save_data: JSON.stringify(savePayload), // full state blob
      updated_at: new Date().toISOString()
    });

    // Sync stats to separate table
    await supabase.from('player_stats').upsert({
      player_id: userId,
      health: state.stats.health,
      happiness: state.stats.happiness,
      mental_health: state.stats.mentalHealth,
      stress: state.stats.stress,
      focus: state.stats.focus,
      reputation: state.stats.reputation
    });

    console.log('[SyncEngine] Synced to Supabase for user:', userId);
  } catch (error) {
    console.error('[SyncEngine] Sync failed:', error);
  }
};

// Fetch state from Supabase and hydrate all stores
export const loadStateFromCloud = async (userId: string): Promise<boolean> => {
  if (!userId) return false;

  try {
    const { data: player, error } = await supabase
      .from('players')
      .select('*, player_stats(*)')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    if (!player) return false; // New user — no saved data

    // Try to restore from full save blob first
    if (player.save_data) {
      try {
        const saved = JSON.parse(player.save_data);
        usePlayerStore.setState({
          ...saved,
          activeEvent: null, // never restore a mid-event state
        });
        console.log('[SyncEngine] Restored full save from cloud for user:', userId);
        return true;
      } catch {
        console.warn('[SyncEngine] save_data parse failed, falling back to column restore');
      }
    }

    // Fallback: hydrate individual columns only
    const stats = player.player_stats?.[0];
    usePlayerStore.setState((current) => ({
      day: player.day ?? current.day,
      stats: {
        ...current.stats,
        money: player.money ?? current.stats.money,
        energy: player.energy ?? current.stats.energy,
        health: stats?.health ?? current.stats.health,
        happiness: stats?.happiness ?? current.stats.happiness,
        mentalHealth: stats?.mental_health ?? current.stats.mentalHealth,
        stress: stats?.stress ?? current.stats.stress,
        focus: stats?.focus ?? current.stats.focus,
        reputation: stats?.reputation ?? current.stats.reputation,
      },
      identity: {
        ...current.identity,
        name: player.username ?? current.identity.name,
        avatarUrl: player.avatar_url ?? current.identity.avatarUrl,
      }
    }));

    console.log('[SyncEngine] Restored partial save from cloud for user:', userId);
    return true;
  } catch (error) {
    console.error('[SyncEngine] Load failed:', error);
    return false;
  }
};

// Initialize debounced auto-sync on every playerStore change
export const initSyncEngine = (getUserId: () => string | undefined) => {
  usePlayerStore.subscribe(() => {
    const userId = getUserId();
    if (!userId) return;

    if (syncTimer) clearTimeout(syncTimer);

    syncTimer = setTimeout(() => {
      syncStateToCloud(userId);
    }, SYNC_DEBOUNCE_MS);
  });
};
