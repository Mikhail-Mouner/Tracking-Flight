export interface MockRoute {
  outbound: string;
  inbound: string;
  from: string;
  to: string;
  outDepart: string;
  outDuration: number;
  inDepart: string;
  inDuration: number;
  aircraft: string;
}

const A380 = 'Airbus A380-800';
const B77W = 'Boeing 777-300ER';
const B77L = 'Boeing 777-200LR';
const A359 = 'Airbus A350-900';

export const MOCK_ROUTES: MockRoute[] = [
  { outbound: 'EK1', inbound: 'EK2', from: 'DXB', to: 'LHR', outDepart: '07:45', outDuration: 470, inDepart: '13:40', inDuration: 415, aircraft: A380 },
  { outbound: 'EK3', inbound: 'EK4', from: 'DXB', to: 'LHR', outDepart: '14:30', outDuration: 475, inDepart: '20:15', inDuration: 410, aircraft: A380 },
  { outbound: 'EK5', inbound: 'EK6', from: 'DXB', to: 'LHR', outDepart: '16:00', outDuration: 470, inDepart: '22:15', inDuration: 410, aircraft: B77W },
  { outbound: 'EK17', inbound: 'EK18', from: 'DXB', to: 'MAN', outDepart: '03:20', outDuration: 460, inDepart: '21:25', inDuration: 425, aircraft: A380 },
  { outbound: 'EK39', inbound: 'EK40', from: 'DXB', to: 'BHX', outDepart: '03:05', outDuration: 455, inDepart: '21:10', inDuration: 420, aircraft: B77W },
  { outbound: 'EK27', inbound: 'EK28', from: 'DXB', to: 'GLA', outDepart: '03:15', outDuration: 475, inDepart: '21:15', inDuration: 440, aircraft: B77W },
  { outbound: 'EK73', inbound: 'EK74', from: 'DXB', to: 'CDG', outDepart: '14:20', outDuration: 435, inDepart: '21:40', inDuration: 395, aircraft: A380 },
  { outbound: 'EK45', inbound: 'EK46', from: 'DXB', to: 'FRA', outDepart: '03:20', outDuration: 415, inDepart: '21:35', inDuration: 385, aircraft: B77W },
  { outbound: 'EK51', inbound: 'EK52', from: 'DXB', to: 'MUC', outDepart: '03:30', outDuration: 400, inDepart: '22:05', inDuration: 375, aircraft: A359 },
  { outbound: 'EK55', inbound: 'EK56', from: 'DXB', to: 'DUS', outDepart: '03:25', outDuration: 415, inDepart: '21:45', inDuration: 385, aircraft: B77W },
  { outbound: 'EK57', inbound: 'EK58', from: 'DXB', to: 'HAM', outDepart: '03:00', outDuration: 420, inDepart: '21:30', inDuration: 390, aircraft: B77W },
  { outbound: 'EK147', inbound: 'EK148', from: 'DXB', to: 'AMS', outDepart: '04:10', outDuration: 440, inDepart: '22:30', inDuration: 405, aircraft: A380 },
  { outbound: 'EK183', inbound: 'EK184', from: 'DXB', to: 'BRU', outDepart: '03:15', outDuration: 440, inDepart: '21:40', inDuration: 405, aircraft: B77W },
  { outbound: 'EK87', inbound: 'EK88', from: 'DXB', to: 'ZRH', outDepart: '08:45', outDuration: 420, inDepart: '22:15', inDuration: 390, aircraft: B77W },
  { outbound: 'EK85', inbound: 'EK86', from: 'DXB', to: 'GVA', outDepart: '14:05', outDuration: 430, inDepart: '21:55', inDuration: 395, aircraft: B77W },
  { outbound: 'EK185', inbound: 'EK186', from: 'DXB', to: 'VIE', outDepart: '08:55', outDuration: 380, inDepart: '22:10', inDuration: 360, aircraft: B77W },
  { outbound: 'EK141', inbound: 'EK142', from: 'DXB', to: 'MAD', outDepart: '14:35', outDuration: 490, inDepart: '22:55', inDuration: 450, aircraft: A380 },
  { outbound: 'EK191', inbound: 'EK192', from: 'DXB', to: 'LIS', outDepart: '07:30', outDuration: 490, inDepart: '21:15', inDuration: 455, aircraft: B77W },
  { outbound: 'EK97', inbound: 'EK98', from: 'DXB', to: 'FCO', outDepart: '09:25', outDuration: 400, inDepart: '22:10', inDuration: 370, aircraft: B77W },
  { outbound: 'EK93', inbound: 'EK94', from: 'DXB', to: 'MXP', outDepart: '15:25', outDuration: 415, inDepart: '22:50', inDuration: 380, aircraft: A359 },
  { outbound: 'EK79', inbound: 'EK80', from: 'DXB', to: 'NCE', outDepart: '08:40', outDuration: 435, inDepart: '21:55', inDuration: 400, aircraft: B77W },
  { outbound: 'EK187', inbound: 'EK188', from: 'DXB', to: 'ATH', outDepart: '10:20', outDuration: 300, inDepart: '20:50', inDuration: 285, aircraft: B77W },
  { outbound: 'EK121', inbound: 'EK122', from: 'DXB', to: 'IST', outDepart: '10:30', outDuration: 300, inDepart: '20:10', inDuration: 285, aircraft: B77W },
  { outbound: 'EK129', inbound: 'EK130', from: 'DXB', to: 'SVO', outDepart: '09:10', outDuration: 330, inDepart: '23:35', inDuration: 315, aircraft: B77W },
  { outbound: 'EK131', inbound: 'EK132', from: 'DXB', to: 'LED', outDepart: '09:30', outDuration: 330, inDepart: '23:50', inDuration: 315, aircraft: B77W },
  { outbound: 'EK151', inbound: 'EK152', from: 'DXB', to: 'CPH', outDepart: '08:20', outDuration: 425, inDepart: '22:20', inDuration: 395, aircraft: B77W },
  { outbound: 'EK157', inbound: 'EK158', from: 'DXB', to: 'ARN', outDepart: '03:25', outDuration: 420, inDepart: '22:10', inDuration: 390, aircraft: B77W },
  { outbound: 'EK159', inbound: 'EK160', from: 'DXB', to: 'OSL', outDepart: '03:00', outDuration: 435, inDepart: '21:50', inDuration: 400, aircraft: B77W },
  { outbound: 'EK201', inbound: 'EK202', from: 'DXB', to: 'JFK', outDepart: '08:30', outDuration: 835, inDepart: '22:30', inDuration: 770, aircraft: A380 },
  { outbound: 'EK203', inbound: 'EK204', from: 'DXB', to: 'JFK', outDepart: '02:50', outDuration: 840, inDepart: '16:10', inDuration: 780, aircraft: B77W },
  { outbound: 'EK209', inbound: 'EK210', from: 'DXB', to: 'EWR', outDepart: '02:35', outDuration: 855, inDepart: '22:30', inDuration: 820, aircraft: B77W },
  { outbound: 'EK211', inbound: 'EK212', from: 'DXB', to: 'BOS', outDepart: '02:45', outDuration: 835, inDepart: '22:20', inDuration: 800, aircraft: B77W },
  { outbound: 'EK235', inbound: 'EK236', from: 'DXB', to: 'ORD', outDepart: '02:50', outDuration: 880, inDepart: '20:15', inDuration: 855, aircraft: B77W },
  { outbound: 'EK221', inbound: 'EK222', from: 'DXB', to: 'DFW', outDepart: '02:25', outDuration: 920, inDepart: '19:30', inDuration: 890, aircraft: B77W },
  { outbound: 'EK215', inbound: 'EK216', from: 'DXB', to: 'LAX', outDepart: '08:30', outDuration: 990, inDepart: '16:30', inDuration: 940, aircraft: A380 },
  { outbound: 'EK225', inbound: 'EK226', from: 'DXB', to: 'SFO', outDepart: '03:20', outDuration: 965, inDepart: '16:50', inDuration: 930, aircraft: B77W },
  { outbound: 'EK241', inbound: 'EK242', from: 'DXB', to: 'YYZ', outDepart: '03:10', outDuration: 850, inDepart: '21:15', inDuration: 825, aircraft: A380 },
  { outbound: 'EK261', inbound: 'EK262', from: 'DXB', to: 'GRU', outDepart: '09:05', outDuration: 900, inDepart: '01:25', inDuration: 870, aircraft: B77W },
  { outbound: 'EK247', inbound: 'EK248', from: 'DXB', to: 'EZE', outDepart: '10:30', outDuration: 1020, inDepart: '02:10', inDuration: 990, aircraft: B77W },
  { outbound: 'EK412', inbound: 'EK413', from: 'DXB', to: 'SYD', outDepart: '02:30', outDuration: 825, inDepart: '21:10', inDuration: 855, aircraft: A380 },
  { outbound: 'EK414', inbound: 'EK415', from: 'DXB', to: 'SYD', outDepart: '10:15', outDuration: 820, inDepart: '06:00', inDuration: 860, aircraft: A380 },
  { outbound: 'EK404', inbound: 'EK405', from: 'DXB', to: 'MEL', outDepart: '03:05', outDuration: 800, inDepart: '21:15', inDuration: 835, aircraft: A380 },
  { outbound: 'EK432', inbound: 'EK433', from: 'DXB', to: 'BNE', outDepart: '02:35', outDuration: 835, inDepart: '21:00', inDuration: 860, aircraft: B77W },
  { outbound: 'EK420', inbound: 'EK421', from: 'DXB', to: 'PER', outDepart: '02:55', outDuration: 660, inDepart: '22:20', inDuration: 675, aircraft: B77W },
  { outbound: 'EK448', inbound: 'EK449', from: 'DXB', to: 'AKL', outDepart: '10:05', outDuration: 950, inDepart: '20:30', inDuration: 965, aircraft: A380 },
  { outbound: 'EK500', inbound: 'EK501', from: 'DXB', to: 'BOM', outDepart: '21:45', outDuration: 195, inDepart: '03:30', inDuration: 190, aircraft: B77W },
  { outbound: 'EK512', inbound: 'EK513', from: 'DXB', to: 'DEL', outDepart: '21:50', outDuration: 220, inDepart: '04:30', inDuration: 215, aircraft: B77W },
  { outbound: 'EK524', inbound: 'EK525', from: 'DXB', to: 'HYD', outDepart: '21:30', outDuration: 245, inDepart: '04:10', inDuration: 250, aircraft: B77W },
  { outbound: 'EK532', inbound: 'EK533', from: 'DXB', to: 'BLR', outDepart: '21:55', outDuration: 250, inDepart: '04:45', inDuration: 255, aircraft: B77W },
  { outbound: 'EK544', inbound: 'EK545', from: 'DXB', to: 'MAA', outDepart: '21:40', outDuration: 265, inDepart: '04:35', inDuration: 270, aircraft: B77W },
  { outbound: 'EK584', inbound: 'EK585', from: 'DXB', to: 'DAC', outDepart: '22:05', outDuration: 280, inDepart: '05:20', inDuration: 285, aircraft: B77W },
  { outbound: 'EK600', inbound: 'EK601', from: 'DXB', to: 'KHI', outDepart: '22:20', outDuration: 135, inDepart: '03:00', inDuration: 140, aircraft: B77W },
  { outbound: 'EK622', inbound: 'EK623', from: 'DXB', to: 'ISB', outDepart: '21:35', outDuration: 210, inDepart: '04:00', inDuration: 215, aircraft: B77W },
  { outbound: 'EK354', inbound: 'EK355', from: 'DXB', to: 'SIN', outDepart: '02:55', outDuration: 445, inDepart: '20:15', inDuration: 450, aircraft: A380 },
  { outbound: 'EK342', inbound: 'EK343', from: 'DXB', to: 'KUL', outDepart: '03:10', outDuration: 430, inDepart: '20:35', inDuration: 445, aircraft: B77W },
  { outbound: 'EK372', inbound: 'EK373', from: 'DXB', to: 'BKK', outDepart: '03:00', outDuration: 380, inDepart: '20:00', inDuration: 395, aircraft: A380 },
  { outbound: 'EK380', inbound: 'EK381', from: 'DXB', to: 'HKG', outDepart: '03:20', outDuration: 455, inDepart: '21:20', inDuration: 470, aircraft: B77W },
  { outbound: 'EK302', inbound: 'EK303', from: 'DXB', to: 'PVG', outDepart: '02:50', outDuration: 500, inDepart: '23:00', inDuration: 525, aircraft: B77W },
  { outbound: 'EK306', inbound: 'EK307', from: 'DXB', to: 'PEK', outDepart: '03:20', outDuration: 470, inDepart: '23:10', inDuration: 490, aircraft: B77W },
  { outbound: 'EK318', inbound: 'EK319', from: 'DXB', to: 'NRT', outDepart: '02:40', outDuration: 555, inDepart: '22:30', inDuration: 585, aircraft: B77W },
  { outbound: 'EK322', inbound: 'EK323', from: 'DXB', to: 'ICN', outDepart: '03:05', outDuration: 540, inDepart: '23:55', inDuration: 570, aircraft: B77W },
  { outbound: 'EK334', inbound: 'EK335', from: 'DXB', to: 'MNL', outDepart: '03:15', outDuration: 510, inDepart: '23:45', inDuration: 535, aircraft: B77W },
  { outbound: 'EK356', inbound: 'EK357', from: 'DXB', to: 'CGK', outDepart: '03:25', outDuration: 500, inDepart: '00:15', inDuration: 520, aircraft: B77W },
  { outbound: 'EK763', inbound: 'EK764', from: 'DXB', to: 'JNB', outDepart: '03:55', outDuration: 490, inDepart: '22:20', inDuration: 505, aircraft: B77W },
  { outbound: 'EK770', inbound: 'EK771', from: 'DXB', to: 'CPT', outDepart: '02:50', outDuration: 585, inDepart: '18:55', inDuration: 570, aircraft: B77W },
  { outbound: 'EK719', inbound: 'EK720', from: 'DXB', to: 'NBO', outDepart: '10:20', outDuration: 300, inDepart: '21:40', inDuration: 310, aircraft: B77W },
  { outbound: 'EK703', inbound: 'EK704', from: 'DXB', to: 'MRU', outDepart: '03:30', outDuration: 390, inDepart: '23:00', inDuration: 400, aircraft: B77W },
  { outbound: 'EK660', inbound: 'EK661', from: 'DXB', to: 'MLE', outDepart: '09:40', outDuration: 255, inDepart: '20:35', inDuration: 260, aircraft: B77W },
  { outbound: 'EK927', inbound: 'EK928', from: 'DXB', to: 'RUH', outDepart: '21:15', outDuration: 120, inDepart: '02:45', inDuration: 125, aircraft: B77W },
  { outbound: 'EK803', inbound: 'EK804', from: 'DXB', to: 'JED', outDepart: '21:40', outDuration: 150, inDepart: '03:50', inDuration: 155, aircraft: B77W },
  { outbound: 'EK811', inbound: 'EK812', from: 'DXB', to: 'KWI', outDepart: '22:15', outDuration: 105, inDepart: '03:05', inDuration: 110, aircraft: B77W },
  { outbound: 'EK835', inbound: 'EK836', from: 'DXB', to: 'BAH', outDepart: '21:50', outDuration: 75, inDepart: '01:00', inDuration: 80, aircraft: B77W },
  { outbound: 'EK841', inbound: 'EK842', from: 'DXB', to: 'DOH', outDepart: '21:25', outDuration: 65, inDepart: '00:30', inDuration: 70, aircraft: B77W },
  { outbound: 'EK861', inbound: 'EK862', from: 'DXB', to: 'MCT', outDepart: '22:30', outDuration: 65, inDepart: '02:10', inDuration: 70, aircraft: B77W },
  { outbound: 'EK903', inbound: 'EK904', from: 'DXB', to: 'AMM', outDepart: '21:30', outDuration: 180, inDepart: '04:20', inDuration: 185, aircraft: B77W },
  { outbound: 'EK953', inbound: 'EK954', from: 'DXB', to: 'BEY', outDepart: '21:45', outDuration: 230, inDepart: '04:35', inDuration: 235, aircraft: B77W },
  { outbound: 'EK905', inbound: 'EK906', from: 'DXB', to: 'CAI', outDepart: '10:15', outDuration: 240, inDepart: '20:30', inDuration: 250, aircraft: B77W },
];

export interface RouteHit {
  route: MockRoute;
  direction: 'outbound' | 'inbound';
}

const routeIndex = new Map<string, RouteHit>();
for (const route of MOCK_ROUTES) {
  routeIndex.set(route.outbound, { route, direction: 'outbound' });
  routeIndex.set(route.inbound, { route, direction: 'inbound' });
}

export function findRoute(number: string): RouteHit | undefined {
  return routeIndex.get(number);
}

export const AIRCRAFT_POOL = [A380, B77W, B77L, A359];
