'use client'

import { useEffect, useState } from 'react'
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps'
import { Minus, Plus, X } from 'lucide-react'
import { countries, type CountryVisit } from '@/data/travel'

const GEO_URL = '/maps/countries-50m.json'

const byName = new Map(countries.map((c) => [c.name, c]))

// The site's own greys, so the hidden page follows light and dark mode
// until it gets its own design.
const FILL = 'rgb(var(--muted))'
const FILL_HOVER = 'rgb(var(--ink))'
const FILL_NONE = 'rgb(var(--well))'

const WORLD = { coordinates: [10, 40] as [number, number], zoom: 1 }
const EUROPE = { coordinates: [12, 51] as [number, number], zoom: 4.5 }

function flagEmoji(alpha2: string) {
  return String.fromCodePoint(
    ...alpha2
      .toUpperCase()
      .split('')
      .map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  )
}

function CountryPopup({
  country,
  onClose,
}: {
  country: CountryVisit
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/90 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={country.name}
    >
      <div
        className="w-full max-w-md rounded-[3px] border border-under bg-bg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="font-medium">
              {flagEmoji(country.alpha2)} {country.name}
            </p>
            {country.years && (
              <p className="mt-1 text-caption text-muted">
                {country.years}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {country.note && (
          <p className="mt-3 text-caption">{country.note}</p>
        )}

        {country.photos && country.photos.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {country.photos.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt={country.name}
                loading="lazy"
                decoding="async"
                className="w-full aspect-[4/3] object-cover rounded-[2px]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function TravelMap() {
  const [selected, setSelected] = useState<CountryVisit | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [position, setPosition] = useState(WORLD)

  const zoomBy = (factor: number) =>
    setPosition((p) => ({
      ...p,
      zoom: Math.min(12, Math.max(1, p.zoom * factor)),
    }))

  const isEurope = position.zoom > 1

  return (
    <div>
      <div className="relative overflow-hidden rounded-[2px] border border-under bg-bg">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 140 }}
          width={980}
          height={580}
          className="w-full h-auto"
          aria-label="Map of countries I have been to"
        >
          <ZoomableGroup
            center={position.coordinates}
            zoom={position.zoom}
            minZoom={1}
            maxZoom={12}
            onMoveEnd={({ coordinates, zoom }) => {
              if (coordinates && zoom !== undefined)
                setPosition({ coordinates, zoom })
            }}
            filterZoomEvent={(evt) => {
              // A plain scroll or a one-finger swipe over the map should
              // keep scrolling the page; pinch and two-finger pan zoom it.
              if (evt.type === 'wheel') return (evt as WheelEvent).ctrlKey
              if (evt.type.startsWith('touch'))
                return (evt as TouchEvent).touches.length >= 2
              return true
            }}
          >
            <Geographies geography={GEO_URL}>
              {({ geographies }) =>
                geographies
                  .filter((geo) => geo.properties?.name !== 'Antarctica')
                  .map((geo) => {
                    const name: string = geo.properties?.name
                    const visit = byName.get(name)
                    // Geography takes a plain style, with no hover or focus
                    // states, so the highlight follows `hovered`. Focus sets
                    // it too, so a country reached with Tab lights up.
                    const lit = visit !== undefined && hovered === name
                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        onClick={visit ? () => setSelected(visit) : undefined}
                        onMouseEnter={() => visit && setHovered(name)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => visit && setHovered(name)}
                        onBlur={() => setHovered(null)}
                        style={{
                          fill: visit ? (lit ? FILL_HOVER : FILL) : FILL_NONE,
                          stroke: 'rgb(var(--bg))',
                          strokeWidth: 0.4 / position.zoom,
                          outline: 'none',
                          cursor: visit ? 'pointer' : 'default',
                        }}
                      />
                    )
                  })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {hovered && (
          <p className="pointer-events-none absolute bottom-3 left-4 text-caption">
            {hovered}
          </p>
        )}

        <div className="absolute top-3 right-3 flex items-center gap-3 text-caption">
          <button
            onClick={() => setPosition(isEurope ? WORLD : EUROPE)}
            className="text-muted hover:text-ink"
          >
            {isEurope ? 'World' : 'Europe'}
          </button>
          <button
            onClick={() => zoomBy(1.5)}
            aria-label="Zoom in"
            className="p-1 text-muted hover:text-ink"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => zoomBy(1 / 1.5)}
            aria-label="Zoom out"
            className="p-1 text-muted hover:text-ink"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-3 text-caption text-muted">
        <span className="text-ink">{countries.length}</span>{' '}
        countries
      </p>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-caption">
        {countries.map((c) => (
          <button
            key={c.name}
            onClick={() => setSelected(c)}
            className="text-muted hover:text-ink"
          >
            {flagEmoji(c.alpha2)} {c.name}
          </button>
        ))}
      </div>

      {selected && (
        <CountryPopup country={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
