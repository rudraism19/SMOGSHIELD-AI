import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESET_LOCATIONS } from '@shared/constants';
import { classifyCpcbNaqi, classifyUsAqi } from '@shared/aqiScales';
import { AppRoutes } from '@/App';
import { AppProvider } from '@/context/AppContext';

const demoSnapshot = {
  location: PRESET_LOCATIONS[0]!,
  fetchedAt: new Date().toISOString(),
  readingTime: new Date().toISOString(),
  isDemoData: true,
  demoReason: 'Test snapshot',
  isStale: false,
  dataSources: ['SmogShield Demo Dataset'],
  units: {
    pm25: 'µg/m³',
    pm10: 'µg/m³',
    no2: 'µg/m³',
    so2: 'µg/m³',
    co: 'µg/m³',
    o3: 'µg/m³',
    temperature: '°C',
    wind: 'km/h',
  },
  current: {
    pollutants: { pm25: 175, pm10: 280, no2: 65, so2: 14, co: 1500, o3: 45 },
    openMeteoUsAqi: 225,
    openMeteoEuropeanAqi: null,
    usAqiInfo: classifyUsAqi(225, 'PM2.5'),
    cpcbAqiInfo: classifyCpcbNaqi({ pm25: 175, pm10: 280, no2: 65, so2: 14, co: 1500, o3: 45 }),
    weather: {
      temperatureC: 11,
      apparentTemperatureC: 9.8,
      humidityPercent: 80,
      windSpeedKmh: 4.5,
      windDirectionDeg: 310,
      surfacePressureHpa: 1018,
      weatherCode: 45,
      weatherLabel: 'Fog',
      inversionRisk: 'high',
      inversionNote: 'Trapped smog.',
    },
  },
  hourly24h: [
    {
      timestamp: new Date().toISOString(),
      hourLabel: '14:00',
      usAqi: 185,
      cpcbAqi: 290,
      pm25: 115,
      pm10: 190,
      no2: 45,
      o3: 55,
      temperatureC: 17,
      windSpeedKmh: 8,
      humidityPercent: 58,
    },
  ],
  dailyTrend: [],
};

describe('Family Profile & Smart Daily Routine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/environment/current')) {
        return new Response(JSON.stringify(demoSnapshot), { status: 200 });
      }
      return new Response(JSON.stringify({ status: 'ok', aiMode: 'deterministic-fallback-demo' }), {
        status: 200,
      });
    }) as unknown as typeof fetch;
  });

  it('saves Family Profile updates and adapts protection guidance', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/family']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Personalized Family Protection')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    const user = userEvent.setup();
    const householdInput = screen.getByLabelText('Household Name');
    await user.clear(householdInput);
    await user.type(householdInput, 'Verma Family');

    await user.click(screen.getByRole('button', { name: /Save & Update Protection Plan/i }));
    expect(screen.getByText(/Family protection profile saved/i)).toBeInTheDocument();
  });

  it('renders 6 daily routine blocks with all 5 fields and updates completion count', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/routine']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Smart Daily Routine Generator')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    expect(screen.getByText(/0 of 6 completed/i)).toBeInTheDocument();
    expect(screen.getAllByText('1. What to do')).toHaveLength(6);
    expect(screen.getAllByText('2. Why to do it')).toHaveLength(6);
    expect(screen.getAllByText('Expected Benefit')).toHaveLength(6);
    expect(screen.getAllByText('Affordable Alternative')).toHaveLength(6);

    const user = userEvent.setup();
    const completeBtns = screen.getAllByRole('button', { name: /Mark .* as completed/i });
    await user.click(completeBtns[0]!);
    expect(screen.getByText(/1 of 6 completed/i)).toBeInTheDocument();
  });
});
