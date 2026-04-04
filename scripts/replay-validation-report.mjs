#!/usr/bin/env node

import { readdir, stat } from 'node:fs/promises';
import process from 'node:process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const VALIDATION_SECTION_LABELS = {
    runtimeUnsupported: 'Runtime unsupported',
    runtimeNotes: 'Runtime notes',
    importFidelity: 'Import fidelity',
    checkpointContinuity: 'Checkpoint continuity',
    originalParity: 'Original parity',
    emulatedDivergence: 'Emulated divergence',
    pumpEnactment: 'Pump enactment',
};

// Keep the CLI section order aligned with the in-app report shape so humans and
// tests inspect the same grouped warning buckets.
const VALIDATION_SECTION_ORDER = [
    'runtimeUnsupported',
    'runtimeNotes',
    'importFidelity',
    'checkpointContinuity',
    'originalParity',
    'emulatedDivergence',
    'pumpEnactment',
];

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..');
const USAGE = 'Usage: node scripts/replay-validation-report.mjs [--json] [--override-start <ms|iso> --override-profile <json>] <fixture-path>';

async function resolveViteNodePath() {
    const pnpmDir = join(REPO_ROOT, 'node_modules', '.pnpm');
    const entries = await readdir(pnpmDir, { withFileTypes: true });
    const match = entries
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('vite-node@'))
        .map((entry) => join(pnpmDir, entry.name, 'node_modules', 'vite-node', 'vite-node.mjs'))
        .sort()[0];

    if (!match) {
        throw new Error('Could not locate vite-node runtime in node_modules/.pnpm');
    }

    return match;
}

function parseArgs(argv) {
    const args = [...argv];
    let json = false;
    let fixturePath;
    let overrideStart;
    let overrideProfile;

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];

        if (arg === '--json') {
            json = true;
            continue;
        }

        if (arg === '--override-start') {
            overrideStart = args[index + 1];
            if (!overrideStart) {
                throw new Error('--override-start requires a value');
            }
            index += 1;
            continue;
        }

        if (arg === '--override-profile') {
            overrideProfile = args[index + 1];
            if (!overrideProfile) {
                throw new Error('--override-profile requires a value');
            }
            index += 1;
            continue;
        }

        if (fixturePath) {
            throw new Error(`Unexpected argument: ${arg}`);
        }

        fixturePath = arg;
    }

    if (!fixturePath) {
        throw new Error(USAGE);
    }

    if ((overrideStart && !overrideProfile) || (!overrideStart && overrideProfile)) {
        throw new Error('--override-start and --override-profile must be provided together');
    }

    return { fixturePath, json, overrideStart, overrideProfile };
}

function round(value) {
    return Number(value.toFixed(3));
}

function buildWarningSectionCounts(sections) {
    return Object.fromEntries(
        VALIDATION_SECTION_ORDER.map((sectionKey) => [sectionKey, sections?.[sectionKey]?.length ?? 0]),
    );
}

function formatMaybeNumber(value) {
    return typeof value === 'number' ? String(round(value)) : 'n/a';
}

function formatRecentTreatment(treatment) {
    if (!treatment) {
        return 'none';
    }

    if (treatment.type === 'temp_basal') {
        return `temp_basal @ ${new Date(treatment.timestamp).toISOString()} (${formatMaybeNumber(treatment.rate)}U/h for ${formatMaybeNumber(treatment.duration)}m)`;
    }

    return `bolus @ ${new Date(treatment.timestamp).toISOString()} (${formatMaybeNumber(treatment.amount)}U)`;
}

function formatActiveTemp(branch) {
    const activeTemp = branch?.context?.activeTemp;
    if (!activeTemp) {
        return 'n/a';
    }

    return `${formatMaybeNumber(activeTemp.rate)}U/h for ${formatMaybeNumber(activeTemp.duration)}m`;
}

function formatBranchSnapshot(label, branch) {
    if (!branch) {
        return `- ${label}: n/a`;
    }

    return `- ${label}: currentBasal ${formatMaybeNumber(branch.values.currentBasal)}, IOB ${formatMaybeNumber(branch.values.iob)}, active temp ${formatActiveTemp(branch)}, latest treatment ${formatRecentTreatment(branch.context?.recentTreatments?.latestTreatment)}`;
}

function formatInspectionStatus(status) {
    return String(status).replaceAll('_', ' ');
}

function formatGradeBand(band) {
    return String(band).replaceAll('_', ' ');
}

function formatDeltaSummary(deltas) {
    if (!deltas || deltas.length === 0) {
        return 'none';
    }

    return deltas.map((delta) => `${delta.field} ${formatMaybeNumber(delta.delta)}`).join(', ');
}

function appendInspectionSummary(lines, summary) {
    lines.push(`${summary.label}: ${formatInspectionStatus(summary.status)}`);

    if (summary.timeIso) {
        lines.push(`- time: ${summary.timeIso}`);
    }

    if (summary.reasons.length > 0) {
        lines.push(`- reasons: ${summary.reasons.join('; ')}`);
    }

    lines.push(`- deltas: ${formatDeltaSummary(summary.deltas)}`);

    if (summary.explanation) {
        lines.push(formatBranchSnapshot('logged', summary.explanation.branches.logged));
        lines.push(formatBranchSnapshot('original', summary.explanation.branches.original));
        lines.push(formatBranchSnapshot('emulated', summary.explanation.branches.emulated));
    }
}

function toJsonReport(report, fixturePath, fixtureKind) {
    return {
        fixturePath,
        fixture: {
            path: fixturePath,
            kind: fixtureKind,
        },
        grading: report.grading,
        fidelity: report.fidelity,
        runtime: report.runtime,
        sections: report.sections,
        missingEventClasses: report.missingEventClasses,
        tolerances: report.tolerances,
        inspection: report.inspection,
        summary: {
            ...report.summary,
            meanAbsBgDelta: round(report.summary.meanAbsBgDelta),
            meanAbsEventualBgDelta: round(report.summary.meanAbsEventualBgDelta),
            maxAbsEventualBgDelta: round(report.summary.maxAbsEventualBgDelta),
            maxAbsRateDelta: round(report.summary.maxAbsRateDelta),
            maxAbsDurationDelta: round(report.summary.maxAbsDurationDelta),
            maxAbsUnitsDelta: round(report.summary.maxAbsUnitsDelta),
            maxAbsVariableSensDelta: round(report.summary.maxAbsVariableSensDelta),
            unsupportedReasonCodes: report.runtime.unsupportedReasons.map((reason) => reason.code),
            warningSectionCounts: buildWarningSectionCounts(report.sections),
            firstOriginalDriftTimeIso: report.summary.firstOriginalDriftTime !== undefined
                ? new Date(report.summary.firstOriginalDriftTime).toISOString()
                : undefined,
            firstEmulatedDivergenceTimeIso: report.summary.firstEmulatedDivergenceTime !== undefined
                ? new Date(report.summary.firstEmulatedDivergenceTime).toISOString()
                : undefined,
        },
        frames: report.frames.map((frame) => ({
            time: frame.time,
            timeIso: new Date(frame.time).toISOString(),
            originalVsLogged: frame.originalVsLogged,
            emulatedVsOriginal: frame.emulatedVsOriginal,
            counterfactualStop: frame.counterfactualStop,
        })),
    };
}

function printTextReport(report, fixturePath, fixtureKind) {
    const formatValidationTime = (time) => time === undefined ? undefined : new Date(time).toISOString();
    const lines = [
        'Replay Validation Report',
        `Fixture: ${fixturePath}`,
        `Fixture kind: ${fixtureKind}`,
        `Fidelity: ${report.fidelity.level}`,
        `Runtime: ${report.runtime.mode}`,
        `Grade: ${formatGradeBand(report.grading.overall.band)} (parity ${formatGradeBand(report.grading.parity.band)}, emulation ${formatGradeBand(report.grading.emulation.band)})`,
        `Grade source: ${report.grading.source}`,
        `Frame localization: ${report.inspection.support.label} — ${report.inspection.support.summary}`,
    ];

    if (report.fidelity.reasons.length > 0) {
        lines.push(`Reasons: ${report.fidelity.reasons.join('; ')}`);
    }

    if (report.inspection.support.reasons.length > 0) {
        lines.push(`Localization notes: ${report.inspection.support.reasons.join('; ')}`);
    }

    lines.push(`Missing event classes: ${report.missingEventClasses.length > 0 ? report.missingEventClasses.join(', ') : 'none'}`);
    lines.push('Aggregate metrics:');
    lines.push(`- logged frames within tolerance: ${report.summary.originalWithinToleranceCount}/${report.summary.loggedFrameCount}`);
    lines.push(`- original parity: ${report.summary.parityStatus}`);
    lines.push(`- mean eventual BG drift: ${round(report.summary.meanAbsEventualBgDelta)}`);
    lines.push(`- max eventual BG drift: ${round(report.summary.maxAbsEventualBgDelta)}`);
    lines.push(`- max rate drift: ${round(report.summary.maxAbsRateDelta)}`);
    lines.push(`- emulation status: ${report.summary.emulationStatus}`);
    lines.push(`- emulated divergence frames: ${report.summary.emulatedDivergenceFrameCount}`);

    if (report.summary.counterfactualStop) {
        lines.push(`- counterfactual stop: ${report.summary.counterfactualStop.timeIso}`);
        lines.push(`- stop reason: ${report.summary.counterfactualStop.message}`);
    }

    if (report.summary.firstOriginalDriftTime !== undefined) {
        lines.push(`- first original drift: ${formatValidationTime(report.summary.firstOriginalDriftTime)}`);
    }

    if (report.summary.firstEmulatedDivergenceTime !== undefined) {
        lines.push(`- first emulated divergence: ${formatValidationTime(report.summary.firstEmulatedDivergenceTime)}`);
    }

    lines.push('First-drift inspection:');
    appendInspectionSummary(lines, report.inspection.firstOriginalDrift);
    appendInspectionSummary(lines, report.inspection.firstEmulatedDivergence);

    for (const sectionKey of VALIDATION_SECTION_ORDER) {
        const sectionWarnings = report.sections?.[sectionKey] ?? [];
        if (sectionWarnings.length === 0) {
            continue;
        }

        lines.push(`${VALIDATION_SECTION_LABELS[sectionKey]}:`);
        for (const warning of sectionWarnings) {
            lines.push(`- [${warning.code}] ${warning.message}`);
        }
    }

    lines.push('Per-frame drift:');
    for (const frame of report.frames) {
        const time = formatValidationTime(frame.time);
        const original = frame.originalVsLogged;
        const emulated = frame.emulatedVsOriginal;
        const originalText = original?.hasReference
            ? (original.matched ? 'original ok' : `original drift ${JSON.stringify(original.deltas)}`)
            : 'original n/a';
        const emulatedText = frame.counterfactualStop
            ? `emulated stopped (${frame.counterfactualStop.message})`
            : emulated
                ? (emulated.matched ? 'emulated aligned' : `emulated diverged ${JSON.stringify(emulated.deltas)}`)
                : 'emulated n/a';
        lines.push(`- ${time}: ${originalText}; ${emulatedText}`);
    }

    console.log(lines.join('\n'));
}

async function runWorker(fixturePath, json, overrideStart, overrideProfile) {
    const viteNodePath = await resolveViteNodePath();
    const workerPath = join(SCRIPT_DIR, 'replay-validation-worker.ts');
    const workerArgs = [viteNodePath, '--script', workerPath, fixturePath, json ? '--json' : '--text'];

    if (overrideStart && overrideProfile) {
        workerArgs.push('--override-start', overrideStart, '--override-profile', overrideProfile);
    }

    return await new Promise((resolvePromise, rejectPromise) => {
        const child = spawn(process.execPath, workerArgs, {
            cwd: REPO_ROOT,
            stdio: ['ignore', 'pipe', 'pipe'],
        });

        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (chunk) => {
            stdout += chunk;
        });
        child.stderr.on('data', (chunk) => {
            stderr += chunk;
        });
        child.on('error', rejectPromise);
        child.on('close', (code) => {
            if (code !== 0) {
                rejectPromise(new Error(stderr.trim() || `vite-node exited with code ${code}`));
                return;
            }
            resolvePromise(stdout);
        });
    });
}

async function assertFixturePathExists(fixturePath) {
    let fixtureStat;

    try {
        fixtureStat = await stat(fixturePath);
    } catch (error) {
        if (error?.code === 'ENOENT') {
            throw new Error(`Fixture path does not exist: ${fixturePath}`);
        }
        throw error;
    }

    if (fixtureStat.isFile()) {
        return 'file';
    }

    if (fixtureStat.isDirectory()) {
        return 'directory';
    }

    throw new Error(`Fixture path must be a file or directory: ${fixturePath}`);
}

async function main() {
    const { fixturePath, json, overrideStart, overrideProfile } = parseArgs(process.argv.slice(2));
    const resolvedFixturePath = resolve(fixturePath);

    // Validate the entry path before spawning the worker so missing-path errors
    // stay short and obvious instead of being wrapped in vite-node noise.
    const fixtureKind = await assertFixturePathExists(resolvedFixturePath);

    const output = await runWorker(resolvedFixturePath, json, overrideStart, overrideProfile);
    const report = JSON.parse(output);

    if (json) {
        console.log(JSON.stringify(toJsonReport(report, resolvedFixturePath, fixtureKind), null, 2));
    } else {
        printTextReport(report, resolvedFixturePath, fixtureKind);
    }
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
