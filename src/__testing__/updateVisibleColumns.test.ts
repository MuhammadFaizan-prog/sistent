/**
 * @jest-environment node
 */
import {
  ColView,
  updateVisibleColumns
} from '../custom/Helpers/ResponsiveColumns/responsive-columns/responsive-column';

const colViews: ColView[] = [
  ['id', 'na'],
  ['name', 'xs'],
  ['email', 's'],
  ['role', 'm'],
  ['team', 'l'],
  ['joined', 'xl']
];

const allVisible = {
  id: false,
  name: true,
  email: true,
  role: true,
  team: true,
  joined: true
};

describe('updateVisibleColumns', () => {
  it('shows every column (except "na") before the viewport width is known', () => {
    // useWindowDimensions starts at 0x0 until its mount effect runs, and the
    // tables seed their column visibility from that first render. A width of
    // 0 means "not measured yet", not "phone-sized screen", so desktop users
    // must not be left with only the "xs" columns.
    expect(updateVisibleColumns(colViews, 0)).toEqual(allVisible);
  });

  it('shows every column (except "na") at exactly 1140px', () => {
    expect(updateVisibleColumns(colViews, 1140)).toEqual(allVisible);
  });

  it('shows every column (except "na") on wide screens', () => {
    expect(updateVisibleColumns(colViews, 1920)).toEqual(allVisible);
  });

  it('keeps hiding wider columns on small screens', () => {
    expect(updateVisibleColumns(colViews, 400)).toEqual({
      id: false,
      name: true,
      email: false,
      role: false,
      team: false,
      joined: false
    });
    expect(updateVisibleColumns(colViews, 800)).toEqual({
      id: false,
      name: true,
      email: true,
      role: true,
      team: true,
      joined: false
    });
  });

  it('returns a boolean for every column at every width', () => {
    [1, 584, 585, 689, 690, 774, 775, 914, 915, 1139, 1140, 1141].forEach((width) => {
      const result = updateVisibleColumns(colViews, width);
      colViews.forEach((col) => {
        expect(typeof result[col[0]]).toBe('boolean');
      });
    });
  });
});
