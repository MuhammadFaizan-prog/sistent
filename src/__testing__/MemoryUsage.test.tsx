import { render } from '@testing-library/react';
import React from 'react';
import { MemoryUsage } from '../custom/ResourceDetailFormatters/Formatter';
import { parseQuantity } from '../custom/ResourceDetailFormatters/utils';
import { SistentThemeProvider } from '../theme';

// Each gauge is drawn by BBChart; the stub records the value it is given so the
// percentage can be read without loading billboard.js.
jest.mock('../custom/BBChart', () => ({
  BBChart: ({ options }: { options: { data: { columns: [string, number][] } } }) => {
    const [type, value] = options.data.columns[0];
    return <span data-testid="gauge">{`${type}=${value}`}</span>;
  }
}));

// Formatter.tsx also imports ResponsiveDataTable, whose datatable dependency is ESM-only and
// cannot be loaded by jest. MemoryUsage does not use it, so it is stubbed.
jest.mock('../custom/ResponsiveDataTable', () => ({
  __esModule: true,
  default: () => null
}));

type Quantities = React.ComponentProps<typeof MemoryUsage>['capacity'];

const gauges = (capacity: Quantities, allocatable: Quantities) => {
  const { queryAllByTestId } = render(
    <SistentThemeProvider initialMode="light">
      <MemoryUsage capacity={capacity} allocatable={allocatable} />
    </SistentThemeProvider>
  );
  return queryAllByTestId('gauge').map((gauge) => gauge.textContent);
};

describe('parseQuantity', () => {
  it.each([
    ['16Gi', 16 * 1024 ** 3],
    ['15360Mi', 15360 * 1024 ** 2],
    ['8000000Ki', 8000000 * 1024],
    ['100G', 100e9],
    ['107374182400', 107374182400],
    ['500m', 0.5],
    ['1.5', 1.5],
    ['1e3', 1000],
    ['2E6', 2e6]
  ])('parses %s', (quantity, expected) => {
    expect(parseQuantity(quantity)).toBeCloseTo(expected);
  });

  it.each([undefined, '', 'abc', '10Xi', '1.2.3'])('returns NaN for %p', (quantity) => {
    expect(parseQuantity(quantity)).toBeNaN();
  });
});

describe('MemoryUsage', () => {
  it('compares memory quantities that use different suffixes', () => {
    expect(
      gauges(
        { cpu: '4', memory: '16Gi', 'ephemeral-storage': '100Gi' },
        { cpu: '3800m', memory: '15360Mi', 'ephemeral-storage': '90Gi' }
      )
    ).toEqual(['CPU=5', 'Memory=6.25', 'Disk=10']);
  });

  it('reads ephemeral storage given in bytes', () => {
    expect(
      gauges(
        { cpu: '2', memory: '8000000Ki', 'ephemeral-storage': '1000000Ki' },
        { cpu: '2', memory: '7000000Ki', 'ephemeral-storage': '921600000' }
      )
    ).toEqual(['CPU=0', 'Memory=12.5', 'Disk=10']);
  });

  it('hides the disk gauge when ephemeral-storage is missing', () => {
    expect(gauges({ cpu: '4', memory: '16Gi' }, { cpu: '4', memory: '12Gi' })).toEqual([
      'CPU=0',
      'Memory=25'
    ]);
  });

  it('hides a gauge whose values cannot be compared', () => {
    expect(
      gauges(
        { cpu: '4', memory: 'unknown', 'ephemeral-storage': '10Gi' },
        { cpu: '5', memory: '1Gi', 'ephemeral-storage': '5Gi' }
      )
    ).toEqual(['Disk=50']);
  });

  it('renders nothing when no gauge can be shown', () => {
    expect(gauges({}, {})).toEqual([]);
  });
});
