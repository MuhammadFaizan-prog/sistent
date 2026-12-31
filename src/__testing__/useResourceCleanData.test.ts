/* eslint-disable @typescript-eslint/no-explicit-any */
import { useResourceCleanData } from '../custom/ResourceDetailFormatters/useResourceCleanData';

// useResourceCleanData holds no React state, so its functions can be called
// without rendering a component.
const { getResourceCleanData, getStatus } = useResourceCleanData();

const cleanDataFor = (spec: Record<string, unknown>) =>
  getResourceCleanData({
    resource: { spec: { attribute: JSON.stringify(spec) } } as any
  });

const cleanDataForStatus = (status: Record<string, unknown>) =>
  getResourceCleanData({
    resource: { status: { attribute: JSON.stringify(status) } } as any
  });

const nodeStatus = (ready: string) => ({
  conditions: [
    { type: 'MemoryPressure', status: 'False', reason: 'KubeletHasSufficientMemory' },
    { type: 'DiskPressure', status: 'True', reason: 'KubeletHasDiskPressure' },
    { type: 'Ready', status: ready, reason: 'KubeletNotReady' }
  ]
});

describe('getResourceCleanData nodeSelector', () => {
  it('reads the node selector of a Pod from spec.nodeSelector', () => {
    const data = cleanDataFor({ nodeSelector: { disktype: 'ssd' } });

    expect(data.nodeSelector).toEqual(['disktype=ssd']);
  });

  it('reads the node selector of a workload from its pod template', () => {
    const data = cleanDataFor({
      template: { spec: { nodeSelector: { disktype: 'ssd', zone: 'a' } } }
    });

    expect(data.nodeSelector).toEqual(['disktype=ssd', 'zone=a']);
  });

  it('prefers spec.nodeSelector over the pod template', () => {
    const data = cleanDataFor({
      nodeSelector: { disktype: 'ssd' },
      template: { spec: { nodeSelector: { zone: 'a' } } }
    });

    expect(data.nodeSelector).toEqual(['disktype=ssd']);
  });

  it('returns an empty list when no node selector is set', () => {
    expect(cleanDataFor({}).nodeSelector).toEqual([]);
  });
});

describe('getStatus', () => {
  it('reports Ready for a Ready=True condition', () => {
    expect(getStatus(nodeStatus('True'))).toBe('Ready');
  });

  it('reports NotReady for a Ready=False condition', () => {
    expect(getStatus(nodeStatus('False'))).toBe('NotReady');
  });

  it('reports Unknown for a Ready=Unknown condition', () => {
    expect(getStatus(nodeStatus('Unknown'))).toBe('Unknown');
  });

  it('prefers phase when it is set', () => {
    expect(getStatus({ phase: 'Running', conditions: [{ type: 'Ready', status: 'False' }] })).toBe(
      'Running'
    );
  });

  it('returns false when there is no Ready condition', () => {
    expect(getStatus({ conditions: [{ type: 'Available', status: 'True' }] })).toBe(false);
  });
});

describe('getResourceCleanData conditions', () => {
  it('keeps the status of each condition', () => {
    const data = cleanDataForStatus(nodeStatus('False'));

    expect(Object.values(data.conditions)).toEqual([
      'MemoryPressure: False',
      'DiskPressure: True',
      'Ready: False'
    ]);
  });
});
