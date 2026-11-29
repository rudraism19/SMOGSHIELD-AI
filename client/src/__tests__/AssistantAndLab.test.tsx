import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESET_LOCATIONS, SAFETY_DISCLAIMER } from '@shared/constants';
import { classifyCpcbNaqi, classifyUsAqi } from '@shared/aqiScales';
import { AppRoutes } from '@/App';
import { AppProvider } from '@/context/AppContext';

const demoSnapshot = {
  location: PRESET_LOCATIONS[0]!,
  fetchedAt: new Date().toISOString(),
  readingTime: new Date().toISOString(),
  isDemoData: false,
  isStale: false,
  dataSources: ['Open-Meteo Air Quality API'],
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
    pollutants: { pm25: 98, pm10: 165, no2: 45, so2: 10, co: 950, o3: 48 },
    openMeteoUsAqi: 175,
    openMeteoEuropeanAqi: 82,
    usAqiInfo: classifyUsAqi(175, 'PM2.5'),
    cpcbAqiInfo: classifyCpcbNaqi({ pm25: 98, pm10: 165, no2: 45, so2: 10, co: 950, o3: 48 }),
    weather: {
      temperatureC: 12,
      apparentTemperatureC: 11,
      humidityPercent: 72,
      windSpeedKmh: 6.2,
      windDirectionDeg: 280,
      surfacePressureHpa: 1015,
      weatherCode: 3,
      weatherLabel: 'Partly cloudy',
      inversionRisk: 'high',
      inversionNote: 'Slow dispersion.',
    },
  },
  hourly24h: [],
  dailyTrend: [],
};

describe('AI Assistant & Indoor Air Lab', () => {
  beforeEach(() => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/ai/chat')) {
        return new Response(
          JSON.stringify({
            reply:
              '### Verified Air Context\nPM2.5 is **98 µg/m³**.\n\nMove outdoor play indoors and use wet mopping.\n<script>alert(1)</script>',
            provider: 'google-gemini',
            model: 'gemini-2.5-flash',
            isDemoMode: false,
            usedFallback: false,
            safetyOverrideApplied: false,
            verifiedContext: {
              locationName: 'New Delhi, India',
              readingTime: demoSnapshot.readingTime,
              isDemoData: false,
              usAqi: 175,
              cpcbAqi: 227,
              pm25: 98,
              pm10: 165,
              temperatureC: 12,
              windSpeedKmh: 6.2,
              overallTier: 4,
            },
            disclaimer: SAFETY_DISCLAIMER,
          }),
          { status: 200 }
        );
      }
      if (url.includes('/api/environment/current')) {
        return new Response(JSON.stringify(demoSnapshot), { status: 200 });
      }
      return new Response(
        JSON.stringify({ status: 'ok', aiMode: 'gemini-live', aiModel: 'gemini-2.5-flash' }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;
  });

  it('sends suggested questions to AI Assistant and renders safe Markdown without executing HTML', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/assistant']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('SmogShield AI Assistant')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Is it safe for my children to play outside today?' })
    );

    await waitFor(() => {
      expect(screen.getByText(/Move outdoor play indoors and use wet mopping/i)).toBeInTheDocument();
    });
    expect(document.querySelector('script')).toBeNull();
  });

  it('verifies Indoor Air Lab plant myth-busting, CADR math, and before/after checklist', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/indoor-lab']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Indoor Air Quality Lab')).toBeInTheDocument();
      },
      { timeout: 10000 }
    );

    expect(screen.getByText(/Houseplants Do Not Filter Smog/i)).toBeInTheDocument();
    expect(screen.getByText(/m³\/h CADR/i)).toBeInTheDocument();

    const user = userEvent.setup();
    const firstHazardBtn = screen.getByRole('button', {
      name: /Eliminated indoor tobacco/i,
    });
    await user.click(firstHazardBtn);
    expect(screen.getByText(/1\/8 Verified/i)).toBeInTheDocument();
  });
});
