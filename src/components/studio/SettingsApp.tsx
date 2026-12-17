'use client'

import { Check, Moon, Sun } from 'lucide-react'
import { WALLPAPERS, type DesktopPreferences } from './desktop-preferences'
import './desktop-extras.css'

export interface SettingsAppProps {
  preferences: DesktopPreferences
  updatePreferences: (change: Partial<DesktopPreferences>) => void
  storageAvailable: boolean
}

export default function SettingsApp({
  preferences,
  updatePreferences,
  storageAvailable,
}: SettingsAppProps) {
  return (
    <div className="settings-app">
      <header className="settings-introduction">
        <h3>Make yourself at home.</h3>
        <p>A few small choices, a space that feels like yours.</p>
      </header>
      <section className="settings-section" aria-labelledby="settings-wallpaper-title">
        <h4 id="settings-wallpaper-title">Wallpaper</h4>
        <div className="settings-wallpapers" role="group" aria-label="Choose a wallpaper">
          {WALLPAPERS.map((wallpaper) => (
            <button
              key={wallpaper.id}
              className="settings-wallpaper-choice"
              aria-label={`${wallpaper.label} wallpaper`}
              aria-pressed={preferences.wallpaper === wallpaper.id}
              onClick={() => updatePreferences({ wallpaper: wallpaper.id })}
            >
              <span
                className={`settings-wallpaper-preview settings-wallpaper-${wallpaper.id}`}
                aria-hidden="true"
              >
                {preferences.wallpaper === wallpaper.id && (
                  <span className="settings-selected">
                    <Check size={12} />
                  </span>
                )}
              </span>
              <strong>{wallpaper.label}</strong>
              <small>{wallpaper.description}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="settings-section" aria-labelledby="settings-appearance-title">
        <h4 id="settings-appearance-title">Appearance</h4>
        <div className="settings-appearance" role="group" aria-label="Window appearance">
          {(['light', 'dark'] as const).map((appearance) => (
            <button
              key={appearance}
              aria-pressed={preferences.appearance === appearance}
              onClick={() => updatePreferences({ appearance })}
            >
              {appearance === 'light' ? <Sun size={17} /> : <Moon size={17} />}
              <span>{appearance === 'light' ? 'Light' : 'Dark'}</span>
              {preferences.appearance === appearance && <Check size={14} />}
            </button>
          ))}
        </div>
      </section>
      <section
        className="settings-section settings-controls"
        aria-labelledby="settings-desktop-title"
      >
        <h4 id="settings-desktop-title">Desktop &amp; Dock</h4>
        <div className="settings-control-row">
          <label htmlFor="settings-dock-size">
            <strong>Dock size</strong>
            <span>Keep your favourite apps close.</span>
          </label>
          <div className="settings-slider">
            <input
              id="settings-dock-size"
              type="range"
              min="36"
              max="56"
              step="4"
              value={preferences.dockSize}
              onChange={(event) =>
                updatePreferences({ dockSize: Number(event.target.value) })
              }
            />
            <output htmlFor="settings-dock-size">{preferences.dockSize} px</output>
          </div>
        </div>
        <label
          className="settings-control-row settings-toggle"
          htmlFor="settings-reduced-transparency"
          aria-label="Reduce transparency"
        >
          <span>
            <strong>Reduce transparency</strong>
            <span>Use solid surfaces for clearer contrast.</span>
          </span>
          <input
            id="settings-reduced-transparency"
            type="checkbox"
            role="switch"
            checked={preferences.reducedTransparency}
            onChange={(event) =>
              updatePreferences({ reducedTransparency: event.target.checked })
            }
          />
          <span className="settings-switch" aria-hidden="true" />
        </label>
      </section>
      <p className="settings-storage-note" role="status">
        {storageAvailable
          ? 'Your preferences stay in this browser.'
          : 'Browser storage is unavailable. Your changes still work for this visit.'}
      </p>
    </div>
  )
}
