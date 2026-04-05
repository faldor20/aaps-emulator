import { joinImportedAnalysisSources } from './analysisImport';
import { rehydrateParsedLog } from './readaapslog';
import type { ImportedAnalysisSource, ParsedAnalysisLog } from './types';

type LogEntry = {
    name: string;
    content: string;
    rawContent?: string;
    sources?: ImportedAnalysisSource[];
}

type LogMetadata = {
    name: string;
}

type LoadedLog = {
    name: string;
    content: string;
    rawContent?: string;
    sources: ImportedAnalysisSource[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/**
 * Cached parsed logs can survive app upgrades, so reload only trusts snapshots
 * that still look like a full parsed replay payload before rehydrating runtime
 * support. Everything else is treated as a stale cache that must be re-imported.
 */
export function rehydrateSavedLogContent(content: string): ParsedAnalysisLog {
    let parsed: unknown;

    try {
        parsed = JSON.parse(content);
    } catch (error) {
        throw new Error('Saved log payload is malformed. Re-import the original analysis.log.');
    }

    if (!isRecord(parsed)
        || parsed.schemaVersion !== 3
        || !Array.isArray(parsed.frames)
        || !Array.isArray(parsed.steps)
        || !Array.isArray(parsed.bolusData)
        || !Array.isArray(parsed.logicalRanges)
        || !Array.isArray(parsed.supportedRanges)
        || !Array.isArray(parsed.canonicalEvents)
        || !Array.isArray(parsed.loopEvents)
        || !Array.isArray(parsed.fixedEvents)
        || !Array.isArray(parsed.glucoseEvents)
        || !Array.isArray(parsed.pumpEnactEvents)
        || !Array.isArray(parsed.diagnostics)
        || !isRecord(parsed.fidelitySummary)
    ) {
        throw new Error('Saved log cache is stale. Re-import the original analysis.log.');
    }

    return rehydrateParsedLog(parsed as ParsedAnalysisLog);
}

function normalizeLogEntry(log: LogEntry): LogEntry {
    const sources = log.sources?.length
        ? log.sources.toSorted((left, right) => left.order - right.order)
        : log.rawContent !== undefined
            ? [{ name: log.name, order: 0, content: log.rawContent }]
            : undefined;

    return {
        ...log,
        sources,
        rawContent: log.rawContent ?? (sources ? joinImportedAnalysisSources(sources) : undefined),
    };
}

export function normalizeSavedLogEntry(log: LogEntry): LogEntry {
    return normalizeLogEntry(log);
}

class LogDatabase {
    private db: IDBDatabase | null = null;
    private dbName = 'logsDB';
    private storeName = 'logs';
    private version = 3;
    private maxLogs = 20;

    async initialize(): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = (event) => {
                console.error("IndexedDB error:", event);
                reject(event);
            };

            request.onupgradeneeded = (event) => {
                this.db = (event.target as IDBOpenDBRequest).result;
                if (!this.db.objectStoreNames.contains(this.storeName)) {
                    this.db.createObjectStore(this.storeName, { keyPath: 'name' });
                } else if (event.oldVersion < 2) {
                    // Version 2 adds rawContent field, no schema change needed for indexedDB but good to note
                } else if (event.oldVersion < 3) {
                    // Version 3 adds structured sources, no object store migration required
                }
            };

            request.onsuccess = (event) => {
                this.db = (event.target as IDBOpenDBRequest).result;
                resolve();
            };
        });
    }

    async getAllLogNames(): Promise<LogMetadata[]> {
        if (!this.db) throw new Error('Database not initialized');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.getAllKeys();

            request.onsuccess = () => {
                const names = request.result.map(name => ({ name: name as string }));
                resolve(names);
            };
            request.onerror = () => reject({ error: request.error, msg: "Error getting all log names" });
        });
    }

    async getLog(name: string): Promise<LogEntry> {
        if (!this.db) throw new Error('Database not initialized');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([this.storeName], 'readonly');
            const store = transaction.objectStore(this.storeName);
            const request = store.get(name);

            request.onsuccess = () => {
                if (request.result) {
                    resolve(normalizeLogEntry(request.result as LogEntry));
                } else {
                    reject(new Error('Log not found'));
                }
            };
            request.onerror = () => reject({ error: request.error, msg: "Error getting log" });
        });
    }

    async getLogContent(name: string): Promise<string> {
        const log = await this.getLog(name);
        return log.content;
    }

    async getLoadedLog(name: string): Promise<LoadedLog> {
        const log = normalizeLogEntry(await this.getLog(name));

        return {
            name: log.name,
            content: log.content,
            rawContent: log.rawContent,
            sources: log.sources ?? [],
        };
    }

    async addParsedLog(name: string, content: string, sources: ImportedAnalysisSource[]): Promise<void> {
        await this.addLog({
            name,
            content,
            rawContent: joinImportedAnalysisSources(sources),
            sources,
        });
    }

    async addLog(log: LogEntry): Promise<void> {
        if (!this.db) throw new Error('Database not initialized');

        const currentLogs = await this.getAllLogNames();

        if (currentLogs.length >= this.maxLogs) {
            // Remove oldest logs to maintain max limit
            const logsToRemove = currentLogs.slice(0, currentLogs.length - this.maxLogs + 1);
            await this.deleteLogs(logsToRemove.map(log => log.name));
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);
            store.put(normalizeLogEntry(log));

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject({ error: transaction.error, msg: "Error adding log" });
        });
    }

    async deleteLogs(names: string[]): Promise<void> {
        if (!this.db) throw new Error('Database not initialized');

        return new Promise((resolve, reject) => {
            const transaction = this.db!.transaction([this.storeName], 'readwrite');
            const store = transaction.objectStore(this.storeName);

            names.forEach(name => {
                store.delete(name);
            });

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject({ error: transaction.error, msg: "Error deleting logs" });
        });
    }

    async keepOnlyLatest(count: number = 5): Promise<void> {
        const logs = await this.getAllLogNames();
        if (logs.length <= count) return;

        const logsToRemove = logs.slice(0, -count);
        await this.deleteLogs(logsToRemove.map(log => log.name));
    }
}

export const logDB = new LogDatabase();
export type { LoadedLog, LogEntry, LogMetadata };
