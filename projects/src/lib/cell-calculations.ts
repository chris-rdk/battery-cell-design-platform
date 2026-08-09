import {
  type CellDesign,
  type CellPerformance,
  type ChemistryType,
  CHEMISTRY_OPTIONS,
} from './types';

export function calculatePerformance(cell: CellDesign): CellPerformance {
  const chem = CHEMISTRY_OPTIONS[cell.chemistry];
  const energy = cell.nominalCapacity * cell.nominalVoltage;

  let weight: number;
  let volume: number;

  if (cell.formFactor === 'cylindrical') {
    const r = cell.dimensions.diameter / 2 / 10;
    const h = cell.dimensions.height / 10;
    volume = Math.PI * r * r * h * 1000;
    weight = volume * 0.0026 * (1 + cell.nominalCapacity * 0.015);
  } else if (cell.formFactor === 'prismatic') {
    volume =
      (cell.dimensions.width * cell.dimensions.length * cell.dimensions.thickness) / 1000;
    weight = volume * 0.0028 * (1 + cell.nominalCapacity * 0.012);
  } else {
    volume =
      (cell.dimensions.width * cell.dimensions.length * cell.dimensions.thickness) / 1000;
    weight = volume * 0.0022 * (1 + cell.nominalCapacity * 0.01);
  }

  const energyDensity = energy / (weight / 1000);
  const volumetricDensity = energy / (volume / 1000);

  const cycleBase = chem.cycleLifeRange;
  const cycleFactor = cell.maxDischargeRate > 2 ? 0.7 : cell.maxDischargeRate > 1 ? 0.85 : 1;
  const cycleLife = Math.round(
    ((cycleBase[0] + cycleBase[1]) / 2) * cycleFactor * (cell.electrodeLayers / 20)
  );

  return {
    energyWh: Math.round(energy * 100) / 100,
    energyDensityWhKg: Math.round(energyDensity),
    volumetricDensityWhL: Math.round(volumetricDensity),
    cycleLife,
    weight: Math.round(weight),
    volume: Math.round(volume * 10) / 10,
    maxChargeRate: cell.maxChargeRate,
    maxDischargeRate: cell.maxDischargeRate,
    minVoltage: chem.minVoltage,
    maxVoltage: chem.maxVoltage,
  };
}

export function generateDischargeCurve(cell: CellDesign, points = 50) {
  const chem = CHEMISTRY_OPTIONS[cell.chemistry];
  const data = [];
  for (let i = 0; i <= points; i++) {
    const dod = i / points;
    let voltage: number;
    const ocv = chem.nominalVoltage;
    const range = chem.maxVoltage - chem.minVoltage;

    switch (cell.chemistry) {
      case 'LFP':
        if (dod < 0.05) voltage = chem.maxVoltage - dod * 0.4;
        else if (dod < 0.9) voltage = 3.28 - dod * 0.12 + Math.sin(dod * 8) * 0.01;
        else voltage = chem.minVoltage + (0.9 - dod) * 0.8;
        break;
      case 'NMC':
      case 'NCA':
        voltage = chem.maxVoltage - dod * range * (0.8 + 0.4 * dod);
        break;
      case 'LCO':
        voltage = chem.maxVoltage - dod * range * (0.7 + 0.5 * dod);
        break;
      case 'LTO':
        if (dod < 0.1) voltage = chem.maxVoltage - dod * 0.5;
        else if (dod < 0.85) voltage = 2.42 - dod * 0.08;
        else voltage = chem.minVoltage + (0.85 - dod) * 1.2;
        break;
      default:
        voltage = ocv - dod * range * 0.9;
    }
    voltage = Math.max(chem.minVoltage, Math.min(chem.maxVoltage, voltage));
    data.push({
      dod: Math.round(dod * 100),
      voltage: Math.round(voltage * 1000) / 1000,
      capacity: Math.round(cell.nominalCapacity * dod * 100) / 100,
    });
  }
  return data;
}

export function generateCycleLifeData(cell: CellDesign, points = 30) {
  const perf = calculatePerformance(cell);
  const data = [];
  for (let i = 0; i <= points; i++) {
    const cycles = Math.round((perf.cycleLife * i) / points);
    const degradation = 1 - Math.pow(i / points, 1.5) * 0.2;
    data.push({
      cycles,
      capacity: Math.round(degradation * 1000) / 10,
      resistance: Math.round((1 + Math.pow(i / points, 2) * 0.3) * 100) / 100,
    });
  }
  return data;
}

export function generateRateCapabilityData(cell: CellDesign) {
  const rates = [0.2, 0.5, 1, 2, 3, 5, 8, 10];
  return rates
    .filter((r) => r <= Math.max(cell.maxDischargeRate * 1.5, 5))
    .map((rate) => {
      const capacityRetention = Math.max(
        50,
        100 - rate * rate * 2.5 - (cell.chemistry === 'LFP' ? 2 : cell.chemistry === 'LTO' ? -3 : 0)
      );
      return {
        rate: `${rate}C`,
        capacity: Math.round(capacityRetention * 10) / 10,
        voltage: Math.round(
          (CHEMISTRY_OPTIONS[cell.chemistry].nominalVoltage - rate * 0.05) * 100
        ) / 100,
      };
    });
}

export function getChemistryColor(chemistry: ChemistryType): string {
  return CHEMISTRY_OPTIONS[chemistry].color;
}
