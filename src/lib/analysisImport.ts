import { parseImportedLog } from './readaapslog';
import type { ImportedAnalysisSource, ParsedAnalysisLog } from './types';

export function joinImportedAnalysisSources(sources: readonly ImportedAnalysisSource[]): string {
    return sources
        .toSorted((left, right) => left.order - right.order)
        .map((source) => source.content)
        .join('\n');
}

export function createImportedAnalysisSources(files: ArrayLike<{ name: string; text(): Promise<string> }>): Promise<ImportedAnalysisSource[]> {
    const orderedFiles = Array.from(files).toSorted((left, right) => left.name.localeCompare(right.name));

    return Promise.all(
        orderedFiles.map(async (file, index) => ({
            name: file.name,
            order: index,
            content: await file.text(),
        })),
    );
}

export function parseAnalysisImport(sources: readonly ImportedAnalysisSource[]): ParsedAnalysisLog {
    return parseImportedLog(sources);
}
