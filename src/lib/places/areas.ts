// Fixed list of areas for local work, tests, and dev until the Google key is there (KAN-306).
// Positions are approximate.
interface Area {
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  kind?: 'building';
}

const area = (
  name: string,
  [city, state]: readonly [string, string],
  pincode: string,
  latitude: number,
  longitude: number,
  kind?: 'building'
): Area => ({ area: name, city, state, pincode, latitude, longitude, kind });

const BENGALURU = ['Bengaluru', 'Karnataka'] as const;
const PUNE = ['Pune', 'Maharashtra'] as const;
const ISLANDS = 'Lakshadweep';
const LUCKNOW = ['Lucknow', 'Uttar Pradesh'] as const;

export const AREAS: readonly Area[] = [
  area('Indiranagar', BENGALURU, '560038', 12.9719, 77.6412),
  area('Indiranagar Metro Station', BENGALURU, '560038', 12.9783, 77.6386, 'building'),
  area('Ulsoor', BENGALURU, '560008', 12.9817, 77.6284),
  area('Koramangala', BENGALURU, '560034', 12.9352, 77.6245),
  area('HSR Layout', BENGALURU, '560102', 12.9116, 77.6389),
  area('Jayanagar', BENGALURU, '560041', 12.9308, 77.5838),
  area('MG Road', BENGALURU, '560001', 12.9756, 77.6068),
  area('Whitefield', BENGALURU, '560066', 12.9698, 77.75),
  area('Devanahalli', ['Bengaluru Rural', 'Karnataka'], '562110', 13.2473, 77.7085),
  area('Baner', PUNE, '411045', 18.559, 73.7868),
  area('Hinjewadi', PUNE, '411057', 18.5913, 73.7389),
  area('Kothrud', PUNE, '411038', 18.5074, 73.8077),
  area('Shivajinagar', PUNE, '411005', 18.5308, 73.8475),
  area('Viman Nagar', PUNE, '411014', 18.5679, 73.9143),
  area('Devaraja Mohalla', ['Mysuru', 'Karnataka'], '570001', 12.3086, 76.6531),
  area('Indira Nagar', LUCKNOW, '226016', 26.88, 80.99),
  area('Gomti Nagar', LUCKNOW, '226010', 26.8496, 81.0073),
  // The dev end-to-end test has its store on Minicoy, far from any real one (e2e-dev/location.spec.ts).
  area('Minicoy', ['Minicoy', ISLANDS], '682559', 8.2741, 73.0496),
  area('Androth', ['Androth', ISLANDS], '682551', 10.8132, 73.6809)
];
