/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react';
import React from 'react';
import { ContainerFormatter } from '../custom/ResourceDetailFormatters/Formatter';
import { SistentThemeProvider } from '../theme';

// Formatter pulls in CustomTooltip -> Markdown -> react-markdown, BBChart ->
// billboard.js and ResponsiveDataTable -> @sistent/mui-datatables -> react-dnd,
// which publish ESM-only code that jest does not transform, so those modules
// are stubbed. Mirrors ConnectionChip.test.tsx and ResponsiveDataTable.test.tsx.
jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));

jest.mock('remark-gfm', () => ({
  __esModule: true,
  default: () => {}
}));

jest.mock('rehype-raw', () => ({
  __esModule: true,
  default: () => {}
}));

jest.mock('billboard.js', () => ({
  bb: { generate: jest.fn() }
}));

jest.mock('@sistent/mui-datatables', () => ({
  __esModule: true,
  default: () => null
}));

const renderContainer = (containerStatus: Record<string, unknown>) =>
  render(
    <SistentThemeProvider>
      <ContainerFormatter
        containerSpec={{ image: 'nginx', imagePullPolicy: '' }}
        containerStatus={containerStatus as any}
      />
    </SistentThemeProvider>
  );

describe('ContainerFormatter', () => {
  it('shows a restart count of zero', () => {
    renderContainer({ name: 'app', restartCount: 0, state: { running: {} } });

    expect(screen.getByText('Total Restarts')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
  });

  it('hides the restart count when the status has none', () => {
    renderContainer({ name: 'app', state: { waiting: {} } });

    expect(screen.queryByText('Total Restarts')).toBeNull();
  });

  it('hides a section whose value is an empty string', () => {
    renderContainer({ name: 'app', restartCount: 2, state: { running: {} } });

    expect(screen.queryByText('Image Pull Policy')).toBeNull();
  });
});
