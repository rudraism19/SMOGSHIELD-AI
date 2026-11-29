import {
  DEMO_COMMUNITY_CHALLENGES,
  DEMO_COMMUNITY_LOGS,
  type CommunityActionLog,
  type CommunityChallenge,
} from '@smogshield/shared';
import { env, hasSupabaseConfig } from '../config/env.js';
import { logger } from '../utils/logger.js';

const sessionCommunityLogs: CommunityActionLog[] = [];

export async function getCommunityOverview(): Promise<{
  challenges: CommunityChallenge[];
  recentLogs: CommunityActionLog[];
  persistenceMode: 'supabase' | 'demo_local';
}> {
  if (hasSupabaseConfig()) {
    try {
      const url = new URL(`${env.supabaseUrl}/rest/v1/community_actions`);
      url.searchParams.set('select', '*');
      url.searchParams.set('order', 'created_at.desc');
      url.searchParams.set('limit', '20');

      const res = await fetch(url.toString(), {
        headers: {
          apikey: env.supabaseAnonKey,
          Authorization: `Bearer ${env.supabaseAnonKey}`,
        },
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        const rows = (await res.json()) as Array<{
          id: string;
          household_name: string;
          action_type: string;
          category: CommunityActionLog['category'];
          co2_min_kg: number;
          co2_max_kg: number;
          note: string;
          created_at: string;
        }>;
        const logs: CommunityActionLog[] = rows.map((r) => ({
          id: r.id,
          householdName: r.household_name,
          actionType: r.action_type,
          category: r.category,
          estimatedCo2KgRange: [r.co2_min_kg, r.co2_max_kg],
          note: r.note ?? '',
          createdAt: r.created_at,
          isDemoData: false,
        }));
        return {
          challenges: DEMO_COMMUNITY_CHALLENGES,
          recentLogs: logs.length > 0 ? logs : DEMO_COMMUNITY_LOGS,
          persistenceMode: 'supabase',
        };
      }
    } catch (err) {
      logger.warn('Supabase community read failed; falling back to local demo hub', {
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  return {
    challenges: DEMO_COMMUNITY_CHALLENGES,
    recentLogs: [...sessionCommunityLogs, ...DEMO_COMMUNITY_LOGS].slice(0, 25),
    persistenceMode: 'demo_local',
  };
}

export async function recordCommunityAction(input: {
  householdName: string;
  actionType: string;
  category: CommunityActionLog['category'];
  estimatedCo2KgMin: number;
  estimatedCo2KgMax: number;
  note?: string;
  accessToken?: string;
}): Promise<{ log: CommunityActionLog; persistedTo: 'supabase' | 'session_memory' }> {
  const newLog: CommunityActionLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    householdName: input.householdName,
    actionType: input.actionType,
    category: input.category,
    estimatedCo2KgRange: [
      Math.min(input.estimatedCo2KgMin, input.estimatedCo2KgMax),
      Math.max(input.estimatedCo2KgMin, input.estimatedCo2KgMax),
    ],
    note: input.note ?? '',
    createdAt: new Date().toISOString(),
    isDemoData: false,
  };

  if (hasSupabaseConfig()) {
    const authHeader = input.accessToken
      ? `Bearer ${input.accessToken}`
      : `Bearer ${env.supabaseServiceRoleKey || env.supabaseAnonKey}`;
    try {
      const res = await fetch(`${env.supabaseUrl}/rest/v1/community_actions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: env.supabaseAnonKey,
          Authorization: authHeader,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          id: newLog.id,
          household_name: newLog.householdName,
          action_type: newLog.actionType,
          category: newLog.category,
          co2_min_kg: newLog.estimatedCo2KgRange[0],
          co2_max_kg: newLog.estimatedCo2KgRange[1],
          note: newLog.note,
          created_at: newLog.createdAt,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        return { log: newLog, persistedTo: 'supabase' };
      }
    } catch (err) {
      logger.warn('Supabase community write failed; recording in session memory', {
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  sessionCommunityLogs.unshift(newLog);
  if (sessionCommunityLogs.length > 50) sessionCommunityLogs.pop();
  return { log: newLog, persistedTo: 'session_memory' };
}
