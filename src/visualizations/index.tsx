/** Maps registry IDs to the browser component that demonstrates them. */
import type { ComponentType } from 'react';
import { Vis001, Vis002, Vis003, Vis004, Vis005, Vis006, Vis007, Vis008, Vis009, Vis010 } from './demosA';
import { Vis011, Vis012, Vis013, Vis014, Vis015, Vis016, Vis017, Vis018, Vis019, Vis020, Vis021 } from './demosB';
import { Vis022, Vis023, Vis024, Vis025, Vis026, Vis027, Vis028, Vis029, Vis030, Vis031 } from './demosC';
import {
  AutomationBeforeAfter, BaristaMatrix, CoffeeFeud, InventoryWaterfall, MeetingIndex, MeetingsTrend, PendingTimeline,
  RefillCost, WaitHistogram,
} from './scenarioCharts';

type Demo = ComponentType<Record<string, never>>;
const demo = (component: ComponentType<any>) => component as Demo;  // eslint-disable-line @typescript-eslint/no-explicit-any

export const DEMOS: Record<string, Demo> = {
  'VIS-001': demo(Vis001), 'VIS-002': demo(Vis002), 'VIS-003': demo(Vis003), 'VIS-004': demo(Vis004), 'VIS-005': demo(Vis005),
  'VIS-006': demo(Vis006), 'VIS-007': demo(Vis007), 'VIS-008': demo(Vis008), 'VIS-009': demo(Vis009), 'VIS-010': demo(Vis010),
  'VIS-011': demo(Vis011), 'VIS-012': demo(Vis012), 'VIS-013': demo(Vis013), 'VIS-014': demo(Vis014), 'VIS-015': demo(Vis015),
  'VIS-016': demo(Vis016), 'VIS-017': demo(Vis017), 'VIS-018': demo(Vis018), 'VIS-019': demo(Vis019), 'VIS-020': demo(Vis020),
  'VIS-021': demo(Vis021), 'VIS-022': demo(Vis022), 'VIS-023': demo(Vis023), 'VIS-024': demo(Vis024), 'VIS-025': demo(Vis025),
  'VIS-026': demo(Vis026), 'VIS-027': demo(Vis027), 'VIS-028': demo(Vis028), 'VIS-029': demo(Vis029), 'VIS-030': demo(Vis030),
  'VIS-031': demo(Vis031),
};

/** scenario.chart in registry/scenarios.json → component. */
export const SCENARIO_CHARTS: Record<string, Demo> = {
  'coffee-feud': demo(CoffeeFeud),
  likert: demo(Vis003),
  heatmap: demo(Vis005),
  matrix: demo(BaristaMatrix),
  'cost-breakdown': demo(RefillCost),
  drilldown: demo(Vis027),
  histogram: demo(WaitHistogram),
  timeline: demo(PendingTimeline),
  waterfall: demo(InventoryWaterfall),
  'stacked-area': demo(Vis026),
  forecast: demo(Vis017),
  multivariate: demo(Vis001),
  'meeting-index': demo(MeetingIndex),
  meetings: demo(MeetingsTrend),
  'before-after': demo(AutomationBeforeAfter),
  pendulum: demo(Vis016),
  loyalty: demo(Vis007),
  workflow: demo(Vis011),
  navigator: demo(Vis018),
  watermark: demo(Vis031),
};

/** Foundational charts and the scenario that shows each one. */
export const FOUNDATION_DEMOS: Record<string, { component: Demo; scenario: string }> = {
  'foundation-bar': { component: demo(CoffeeFeud), scenario: 'coffee-feud' },
  'foundation-line': { component: demo(MeetingsTrend), scenario: 'meeting-to-reduce-meetings' },
  'foundation-scatter': { component: demo(MeetingIndex), scenario: 'unnecessary-meeting-index' },
  'foundation-histogram': { component: demo(WaitHistogram), scenario: 'customer-service-black-hole' },
  'foundation-box': { component: demo(WaitHistogram), scenario: 'customer-service-black-hole' },
  'foundation-waterfall': { component: demo(InventoryWaterfall), scenario: 'invisible-inventory' },
};
