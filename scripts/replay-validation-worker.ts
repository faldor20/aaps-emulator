import { readFile } from 'node:fs/promises';
import process from 'node:process';

type OverrideProfile = Partial<{
    target_bg: number;
    bgAccel_ISF_weight: number;
    bgBrake_ISF_weight: number;
    pp_ISF_weight: number;
    lower_ISFrange_weight: number;
    higher_ISFrange_weight: number;
    dura_ISF_weight: number;
    smb_delivery_ratio: number;
    smb_delivery_ratio_min: number;
    smb_delivery_ratio_max: number;
    smb_delivery_ratio_bg_range: number;
    smb_max_range_extension: number;
    autoISF_max: number;
    autoISF_min: number;
    iob_threshold_percent: number;
    sens: number;
}>;

const DEFAULT_INSULIN_CONFIG = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

function parseOverrideStart(value: string): number {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
        return numeric;
    }

    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
        throw new Error(`Invalid override start time: ${value}`);
    }

    return timestamp;
}

function parseArgs(argv: string[]): {
    fixturePath: string;
    overrideStartTime?: number;
    overrideProfile?: OverrideProfile;
} {
    const args = argv.slice(2);
    let fixturePath: string | undefined;

    let overrideStartTime: number | undefined;
    let overrideProfile: OverrideProfile | undefined;

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];

        if (arg === '--override-start') {
            const value = args[index + 1];
            if (!value) {
                throw new Error('--override-start requires a value');
            }
            overrideStartTime = parseOverrideStart(value);
            index += 1;
            continue;
        }

        if (arg === '--override-profile') {
            const value = args[index + 1];
            if (!value) {
                throw new Error('--override-profile requires a value');
            }
            const parsed = JSON.parse(value);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                throw new Error('--override-profile must be a JSON object');
            }
            overrideProfile = parsed as OverrideProfile;
            index += 1;
            continue;
        }

        if (arg === '--json' || arg === '--text') {
            continue;
        }

        if (fixturePath) {
            throw new Error(`Unexpected argument: ${arg}`);
        }

        fixturePath = arg;
    }

    if (!fixturePath) {
        throw new Error('Fixture path is required');
    }

    if ((overrideStartTime === undefined) !== (overrideProfile === undefined)) {
        throw new Error('--override-start and --override-profile must be provided together');
    }

    return { fixturePath, overrideStartTime, overrideProfile };
}

async function main() {
    const { fixturePath, overrideStartTime, overrideProfile } = parseArgs(process.argv);

    console.log = () => {};
    console.warn = () => {};

    const [{ runReplayEmulation }, { buildReplayValidationReport }, { parseLog }] = await Promise.all([
        import('../src/lib/replay/branch'),
        import('../src/lib/replay/validation'),
        import('../src/lib/readaapslog'),
    ]);

    const logText = await readFile(fixturePath, 'utf8');
    const parsed = parseLog(logText);
    const results = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, overrideStartTime, overrideProfile);
    const report = buildReplayValidationReport(parsed, results);
    process.stdout.write(JSON.stringify(report));
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
});
