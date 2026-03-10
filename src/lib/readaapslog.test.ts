import { describe, expect, it } from 'vitest';

import { parseLog } from './readaapslog';

import sampleAnalysisLog from './fixtures/analysis-log.sample.jsonl?raw';

describe('parseLog', () => {
    it('parses analysis JSONL determine-basal and bolus records', () => {
        const parsed = parseLog(sampleAnalysisLog);

        expect(parsed.steps).toHaveLength(1);
        expect(parsed.bolusData).toHaveLength(1);

        const [step] = parsed.steps;
        expect(step.glucoseStatus.short_avgdelta).toBe(3.5);
        expect(step.currentTemp.temp).toBe('absolute');
        expect(step.iobData[0].time).toBe(1710000000000);
        expect(step.iobData[0].iobWithZeroTemp?.iob).toBe(0.8);
        expect(step.profile.remainingCarbsFraction).toBe(1);
        expect(step.profile.noisyCGMTargetMultiplier).toBe(1.1);

        expect(parsed.bolusData[0]).toEqual({
            id: 42,
            timestamp: 1710000060000,
            amount: 0.3,
            type: 'SMB',
            isBasalInsulin: false,
        });
    });

    it('rejects unsupported schema versions', () => {
        expect(() => parseLog('{"schemaVersion":2,"event":"treatment.bolus","timestamp":1,"bolus":{"id":1,"timestamp":1,"amount":1,"type":"NORMAL","isBasalInsulin":false}}')).toThrow(
            'Unsupported analysis log schema version: 2'
        );
    });
});
