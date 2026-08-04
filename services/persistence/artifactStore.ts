import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Artifact, Session } from '../../types';
import { MAX_SAVED_SESSIONS, STORAGE_KEY } from '../../constants/index';
import { sanitizeProjectMemory } from '../memory/projectMemory';

export interface PersistedArtifactState {
    sessions: Session[];
    currentSessionIndex: number;
}

export interface ArtifactStore {
    load(): Promise<PersistedArtifactState>;
    save(state: PersistedArtifactState): Promise<void>;
    delete(sessionId: string): Promise<void>;
    clear(): Promise<void>;
    migrateLegacy(): Promise<boolean>;
}

interface GemuiDb extends DBSchema {
    sessions: { key: string; value: Session };
    metadata: { key: string; value: { id: string; sessionIds: string[]; currentSessionId: string | null } };
}

const sanitizeArtifact = (artifact: Artifact): Artifact => ({
    id: String(artifact.id),
    styleName: String(artifact.styleName),
    html: String(artifact.html),
    status: artifact.status,
    ...(artifact.error ? { error: String(artifact.error) } : {}),
    ...(artifact.phase ? { phase: artifact.phase } : {}),
    ...(artifact.direction ? { direction: structuredClone(artifact.direction) } : {}),
    ...(artifact.modelId ? { modelId: artifact.modelId } : {}),
    ...(artifact.startedAt ? { startedAt: Number(artifact.startedAt) } : {}),
    ...(artifact.finishedAt ? { finishedAt: Number(artifact.finishedAt) } : {}),
    ...(artifact.attempts ? { attempts: Number(artifact.attempts) } : {}),
    ...(artifact.viewportId ? { viewportId: artifact.viewportId } : {}),
    ...(Array.isArray(artifact.comments) ? { comments: structuredClone(artifact.comments) } : {}),
});

const sanitizeSession = (session: Session): Session => ({
    id: String(session.id),
    prompt: String(session.prompt),
    timestamp: Number(session.timestamp) || 0,
    artifacts: Array.isArray(session.artifacts) ? session.artifacts.map(sanitizeArtifact) : [],
    ...(Array.isArray(session.favoriteArtifactIds) ? { favoriteArtifactIds: session.favoriteArtifactIds.map(String) } : {}),
    memory: sanitizeProjectMemory(session.memory),
});

const boundedSessions = (sessions: Session[]): Session[] => {
    if (sessions.length <= MAX_SAVED_SESSIONS) return sessions;
    const active = sessions.filter((session) => session.artifacts.some((artifact) => artifact.status === 'streaming'));
    const completed = sessions.filter((session) => !active.includes(session)).slice().sort((a, b) => b.timestamp - a.timestamp);
    const keep = new Set([...active, ...completed.slice(0, Math.max(0, MAX_SAVED_SESSIONS - active.length))].map((session) => session.id));
    return sessions.filter((session) => keep.has(session.id));
};

export const createArtifactStore = (options: { dbName?: string; legacyKey?: string; storage?: Storage } = {}): ArtifactStore => {
    const dbName = options.dbName || 'gemui';
    const legacyKey = options.legacyKey || STORAGE_KEY;
    const storage = options.storage || localStorage;
    let database: Promise<IDBPDatabase<GemuiDb>> | null = null;
    const db = () => {
        database ||= openDB<GemuiDb>(dbName, 1, {
            upgrade(upgradeDb) {
                if (!upgradeDb.objectStoreNames.contains('sessions')) upgradeDb.createObjectStore('sessions', { keyPath: 'id' });
                if (!upgradeDb.objectStoreNames.contains('metadata')) upgradeDb.createObjectStore('metadata', { keyPath: 'id' });
            },
        });
        return database;
    };

    const load = async (): Promise<PersistedArtifactState> => {
        const databaseInstance = await db();
        const transaction = databaseInstance.transaction(['sessions', 'metadata'], 'readonly');
        const [allSessions, metadata] = await Promise.all([
            transaction.objectStore('sessions').getAll(),
            transaction.objectStore('metadata').get('state'),
        ]);
        await transaction.done;
        const byId = new Map(allSessions.map((session) => [session.id, sanitizeSession(session)]));
        const ordered = (metadata?.sessionIds || []).flatMap((id) => byId.get(id) ? [byId.get(id) as Session] : []);
        for (const session of allSessions) if (!ordered.some((candidate) => candidate.id === session.id)) ordered.push(sanitizeSession(session));
        const currentSessionIndex = metadata?.currentSessionId
            ? ordered.findIndex((session) => session.id === metadata.currentSessionId)
            : -1;
        return { sessions: ordered, currentSessionIndex };
    };

    const save = async (state: PersistedArtifactState) => {
        const sanitized = boundedSessions(state.sessions.map(sanitizeSession));
        const selectedId = state.sessions[state.currentSessionIndex]?.id || null;
        const databaseInstance = await db();
        const transaction = databaseInstance.transaction(['sessions', 'metadata'], 'readwrite');
        await transaction.objectStore('sessions').clear();
        await Promise.all(sanitized.map((session) => transaction.objectStore('sessions').put(session)));
        await transaction.objectStore('metadata').put({
            id: 'state',
            sessionIds: sanitized.map((session) => session.id),
            currentSessionId: sanitized.some((session) => session.id === selectedId) ? selectedId : sanitized.at(-1)?.id || null,
        });
        await transaction.done;
    };

    return {
        load,
        save,
        async delete(sessionId) {
            const state = await load();
            const selected = state.sessions[state.currentSessionIndex]?.id;
            const sessions = state.sessions.filter((session) => session.id !== sessionId);
            const currentSessionIndex = selected === sessionId
                ? Math.min(state.currentSessionIndex, sessions.length - 1)
                : sessions.findIndex((session) => session.id === selected);
            await save({ sessions, currentSessionIndex });
        },
        async clear() {
            const databaseInstance = await db();
            const transaction = databaseInstance.transaction(['sessions', 'metadata'], 'readwrite');
            await Promise.all([transaction.objectStore('sessions').clear(), transaction.objectStore('metadata').clear()]);
            await transaction.done;
        },
        async migrateLegacy() {
            const raw = storage.getItem(legacyKey);
            if (!raw) return false;
            try {
                const parsed = JSON.parse(raw) as PersistedArtifactState;
                if (!Array.isArray(parsed.sessions)) return false;
                const candidate = {
                    sessions: parsed.sessions.map(sanitizeSession),
                    currentSessionIndex: Number.isInteger(parsed.currentSessionIndex) ? parsed.currentSessionIndex : parsed.sessions.length - 1,
                };
                await save(candidate);
                const verified = await load();
                if (JSON.stringify(verified.sessions) !== JSON.stringify(boundedSessions(candidate.sessions))) return false;
                storage.removeItem(legacyKey);
                return true;
            } catch {
                return false;
            }
        },
    };
};

export const artifactStore = createArtifactStore();
