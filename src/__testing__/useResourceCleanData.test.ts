/* eslint-disable @typescript-eslint/no-explicit-any */
import { useResourceCleanData } from '../custom/ResourceDetailFormatters/useResourceCleanData';

// useResourceCleanData holds no React state, so its functions can be called
// without rendering a component.
const { getResourceCleanData } = useResourceCleanData();

const cleanDataFor = (spec: Record<string, unknown>) =>
  getResourceCleanData({
    resource: { spec: { attribute: JSON.stringify(spec) } } as any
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

const cleanDataForResource = (spec: Record<string, unknown>, status: Record<string, unknown>) =>
  getResourceCleanData({
    resource: {
      spec: { attribute: JSON.stringify(spec) },
      status: { attribute: JSON.stringify(status) }
    } as any
  });

describe('getResourceCleanData loadBalancer', () => {
  it('shows the hostname of a load balancer ingress that has no ip', () => {
    const data = cleanDataForResource(
      {},
      {
        loadBalancer: {
          ingress: [{ hostname: 'a1b2.elb.amazonaws.com' }, { ip: '203.0.113.10' }, {}]
        }
      }
    );

    expect(data.loadBalancer).toEqual(['a1b2.elb.amazonaws.com', '203.0.113.10']);
  });
});

describe('getResourceCleanData rules', () => {
  it('shows a rule without a host as a wildcard', () => {
    const data = cleanDataFor({ rules: [{ host: 'example.com' }, { http: { paths: [] } }] });

    expect(data.rules).toEqual(['example.com', '*']);
  });
});

describe('getResourceCleanData containers', () => {
  const containers = [{ name: 'app', image: 'nginx' }];
  const initContainers = [{ name: 'init', image: 'busybox' }];

  it('keeps the container specs of a pod that has no container statuses yet', () => {
    const data = cleanDataForResource({ containers, initContainers }, { phase: 'Pending' });

    expect(data.containers).toEqual({ spec: containers, status: [] });
    expect(data.initContainers).toEqual({ spec: initContainers, status: [] });
  });

  it('pairs container specs with their statuses when both exist', () => {
    const containerStatuses = [{ name: 'app', restartCount: 0 }];
    const data = cleanDataForResource({ containers }, { containerStatuses });

    expect(data.containers).toEqual({ spec: containers, status: containerStatuses });
  });

  it('leaves the container sections out when the spec has no containers', () => {
    const data = cleanDataForResource({}, { containerStatuses: [] });

    expect(data.containers).toBeFalsy();
    expect(data.initContainers).toBeFalsy();
  });
});
