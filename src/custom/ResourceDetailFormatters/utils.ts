/* eslint-disable @typescript-eslint/no-explicit-any */
import _ from 'lodash';

interface TableData {
  name: string;
  [key: string]: string | number | undefined;
}

interface TableColumn {
  name: string;
  label: string;
  options: {
    sort: boolean;
  };
}

interface TableStructure {
  key: string;
  columns: TableColumn[];
  rows: TableData[];
}

export const splitCamelCaseString = (str: string): string => {
  const pluralPatternRegex = /(?<=\w)[A-Z]+s$/;
  const pluralMatches = str.match(pluralPatternRegex);

  if (!pluralMatches) {
    return _.startCase(str);
  }
  const reconstructedInput = str.replace(pluralPatternRegex, '');

  return _.startCase(reconstructedInput) + ' ' + pluralMatches[0];
};

export const extractPodVolumnTables = (data: TableData[] | null): TableStructure[] => {
  if (!data) {
    return [];
  }
  const uniqueKeys = _.uniq(
    _.flatMap(data, (item) => Object.keys(item).filter((key) => key !== 'name'))
  );

  return uniqueKeys.map((key) => {
    const rows = data
      .filter((item) => _.has(item, key))
      .map((item) => {
        const baseData: TableData = { name: item.name };
        const nestedData = _.get(item, key);

        if (_.isObject(nestedData)) {
          Object.entries(nestedData).forEach(([nestedKey, value]) => {
            baseData[nestedKey] =
              nestedKey === 'defaultMode'
                ? value?.toString()
                : nestedKey === 'sources' && _.isArray(value)
                  ? value?.length
                  : JSON.stringify(value);
          });
        } else {
          baseData[key] = JSON.stringify(nestedData);
        }

        return baseData;
      });

    const columns: TableColumn[] = rows.length
      ? Object.keys(rows[0]).map((columnKey) => ({
          name: columnKey,
          label: _.startCase(columnKey),
          options: {
            sort: false
          }
        }))
      : [];

    return { key, columns, rows };
  });
};

export function isEmptyAtAllDepths(input: any): boolean {
  if (_.isArray(input)) {
    // If the input is an array, check if all items are empty at all depths
    return input.every(isEmptyAtAllDepths);
  } else if (_.isObject(input)) {
    // If the input is an object, check if all properties are empty at all depths
    return _.every(input, isEmptyAtAllDepths);
  } else {
    // If the input is not an array or object, check if it's empty
    return _.isEmpty(input);
  }
}

export const convertToReadableUnit = (value: number): string => {
  if (!value) return '0';

  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
  let index = 0;

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }

  return `${value.toFixed(2)} ${units[index]}`;
};

const QUANTITY_MULTIPLIERS: Record<string, number> = {
  '': 1,
  n: 1e-9,
  u: 1e-6,
  m: 1e-3,
  k: 1e3,
  M: 1e6,
  G: 1e9,
  T: 1e12,
  P: 1e15,
  E: 1e18,
  Ki: 1024,
  Mi: 1024 ** 2,
  Gi: 1024 ** 3,
  Ti: 1024 ** 4,
  Pi: 1024 ** 5,
  Ei: 1024 ** 6
};

/**
 * Parses a Kubernetes resource quantity (e.g. "16Gi", "15360Mi", "500m", "1e3", "107374182400")
 * into a plain number in its base unit. Returns NaN when the value is missing or not a valid
 * quantity.
 */
export function parseQuantity(quantity?: string): number {
  if (typeof quantity !== 'string') return NaN;
  const parts = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:([eE][+-]?\d+)|([a-zA-Z]*))$/.exec(quantity.trim());
  if (!parts) return NaN;

  const [, number, exponent, suffix] = parts;
  if (exponent) return Number(number + exponent);
  const multiplier = QUANTITY_MULTIPLIERS[suffix];
  return multiplier === undefined ? NaN : Number(number) * multiplier;
}
