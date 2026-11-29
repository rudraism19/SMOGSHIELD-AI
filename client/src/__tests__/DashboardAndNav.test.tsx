import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PRESET_LOCATIONS } from '@shared/constants';
import { classifyCpcbNaqi, classifyUsAqi } from '@shared/aqiScales';
import type { EnvironmentalSnapshot } from '@shared/types';
import { AppRoutes } from '@/App';
import { AppProvider } from '@/context/AppContext';

const mockSnapshot: EnvironmentalSnapshot = {
  location: PRESET_LOCATIONS[0]!,
  fetchedAt: new Date().toISOString(),
  readingTime: new Date().toISOString(),
  isDemoData: false,
  isStale: false,
  dataSources: ['Open-Meteo Air Quality API (CAMS)', 'Open-Meteo Weather API'],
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
    pollutants: {
      pm25: 145,
      pm10: 230,
      no2: 52,
      so2: null, // Intentionally missing so test verifies we never invent missing readings
      co: 1100,
      o3: 44,
    },
    openMeteoUsAqi: 198,
    openMeteoEuropeanAqi: 92,
    usAqiInfo: classifyUsAqi(198, 'PM2.5', 'Open-Meteo US EPA AQI'),
    cpcbAqiInfo: classifyCpcbNaqi({
      pm25: 145,
      pm10: 230,
      no2: 52,
      so2: null,
      co: 1100,
      o3: 44,
    }),
    weather: {
      temperatureC: 11.4,
      apparentTemperatureC: 10.1,
      humidityPercent: 79,
      windSpeedKmh: 5.2,
      windDirectionDeg: 300,
      surfacePressureHpa: 1016,
      weatherCode: 45,
      weatherLabel: 'Fog / Winter haze',
      inversionRisk: 'high',
      inversionNote: 'Light wind favors surface smog trapping.',
    },
  },
  hourly24h: [
    {
      timestamp: new Date().toISOString(),
      hourLabel: '14:00',
      usAqi: 165,
      cpcbAqi: 245,
      pm25: 105,
      pm10: 170,
      no2: 40,
      o3: 55,
      temperatureC: 16,
      windSpeedKmh: 9,
      humidityPercent: 55,
    },
  ],
  dailyTrend: [
    {
      date: '2026-11-29',
      dayLabel: 'Today',
      pm25Min: 95,
      pm25Mean: 135,
      pm25Max: 185,
      pm10Mean: 210,
      usAqiMax: 235,
      cpcbAqiMax: 348,
      windSpeedMeanKmh: 6.5,
      tempMinC: 9,
      tempMaxC: 19,
    },
  ],
};

function setupFetchMock() {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url.includes('/api/health')) {
      return new Response(
        JSON.stringify({
          status: 'ok',
          aiMode: 'deterministic-fallback-demo',
          aiModel: 'SmogShield-Deterministic-v1',
          supabaseConfigured: false,
        }),
        { status: 200 }
      );
    }
    if (url.includes('/api/environment/current')) {
      return new Response(JSON.stringify(mockSnapshot), { status: 200 });
    }
    if (url.includes('/api/environment/geocode')) {
      return new Response(JSON.stringify({ results: PRESET_LOCATIONS, isDemoData: false }), {
        status: 200,
      });
    }
    return new Response(JSON.stringify({ challenges: [], recentLogs: [], persistenceMode: 'demo_local' }), {
      status: 200,
    });
  }) as unknown as typeof fetch;
}

describe('Dashboard, Navigation & WCAG Accessibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setupFetchMock();
  });

  it('displays live AQI, scale distinction, units, and explicit Unavailable for missing pollutants', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Environmental Command Dashboard')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    // Verify units & missing SO2 is displayed as Unavailable (never invented)
    expect(screen.getByText('145 µg/m³')).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.getAllByText(/Indian CPCB NAQI/i).length).toBeGreaterThan(0);

    // Switch scale from CPCB NAQI to US EPA AQI
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'US EPA AQI' }));
    expect(screen.getByText('198')).toBeInTheDocument();
  });

  it('supports mobile navigation drawer open/close and passes axe accessibility check', async () => {
    const { container } = render(
      <AppProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Environmental Command Dashboard')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    const user = userEvent.setup();
    const menuBtn = screen.getByRole('button', { name: /open navigation menu/i });
    await user.click(menuBtn);
    expect(screen.getByRole('button', { name: /close navigation menu/i })).toBeInTheDocument();

    const axeResults = await axe.run(container, {
      rules: {
        // Recharts responsive containers have zero dimensions in jsdom
        'color-contrast': { enabled: false },
      },
    });
    expect(axeResults.violations).toEqual([]);
  });

  it('recovers safely without crashing when API returns malformed environmental payload during city switch', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Environmental Command Dashboard')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    // Next fetch returns malformed empty JSON {}
    globalThis.fetch = vi.fn(async () => new Response('{}', { status: 200 })) as unknown as typeof fetch;

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'London' }));

    // Should remain rendered without throwing Uncaught TypeError
    expect(screen.getByText('Environmental Command Dashboard')).toBeInTheDocument();
  });
});
