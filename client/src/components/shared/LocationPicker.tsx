import { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { PRESET_LOCATIONS } from '@shared/constants';
import type { GeoLocation } from '@shared/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppContext } from '@/context/AppContext';
import { useDebounce } from '@/hooks/useDebounce';
import { apiClient } from '@/lib/api';

export function LocationPicker({ compact = false }: { compact?: boolean }) {
  const { location, selectLocation, requestBrowserGeolocation, geoStatus } = useAppContext();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 350);
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setSearchError(null);

    apiClient
      .searchLocations(trimmed)
      .then((res) => {
        if (!cancelled) {
          setResults(res.results);
          setOpen(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSearchError(err instanceof Error ? err.message : 'Search failed');
        }
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const handleChoose = (loc: GeoLocation) => {
    selectLocation(loc);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim().length >= 2) setOpen(true);
            }}
            onFocus={() => {
              if (results.length > 0) setOpen(true);
            }}
            placeholder={`Search city (active: ${location.name}, ${location.country})`}
            aria-label="Search city for air quality data"
            className="pl-9 pr-8"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setOpen(false);
              }}
              aria-label="Clear city search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {open && (searching || results.length > 0 || searchError) && (
            <div
              role="listbox"
              aria-label="City search suggestions"
              className="absolute z-40 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-border bg-card p-1.5 shadow-lg"
            >
              {searching && (
                <p className="px-3 py-2 text-xs text-muted-foreground">Searching cities...</p>
              )}
              {searchError && (
                <p className="px-3 py-2 text-xs text-red-600 dark:text-red-400">{searchError}</p>
              )}
              {!searching && results.length === 0 && !searchError && (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No matching cities found. Try another spelling.
                </p>
              )}
              {results.map((item, idx) => (
                <button
                  key={`${item.name}-${item.latitude}-${item.longitude}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={item.name === location.name}
                  onClick={() => handleChoose(item)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-muted focus:bg-muted cursor-pointer"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>
                      {item.name}
                      {item.admin1 ? `, ${item.admin1}` : ''}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">{item.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size={compact ? 'sm' : 'default'}
          onClick={requestBrowserGeolocation}
          className="shrink-0"
        >
          <LocateFixed className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Use My Location</span>
        </Button>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground mr-1">Quick cities:</span>
          {PRESET_LOCATIONS.map((preset) => {
            const isActive =
              preset.name === location.name &&
              Math.abs(preset.latitude - location.latitude) < 0.05;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleChoose(preset)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-emerald-950'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      )}

      {geoStatus && (
        <p className="text-xs text-muted-foreground" role="status">
          {geoStatus}
        </p>
      )}
    </div>
  );
}
