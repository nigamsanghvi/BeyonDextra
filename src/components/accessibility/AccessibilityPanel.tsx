import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  Eye,
  Palette,
  Type,
  Maximize2,
  Space,
  Zap,
  Volume2,
  Mic,
  Focus,
  RotateCcw,
  Sun,
  Moon,
  Headphones,
  Play,
  Pause,
  Square,
  AlertCircle,
} from 'lucide-react';

interface AccessibilityPanelProps {
  onClose?: () => void;
}

export function AccessibilityPanel({ onClose }: AccessibilityPanelProps) {
  const { t } = useLanguage();
  const {
    settings,
    updateSetting,
    resetSettings,
    speak,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    speakSelectedText,
    isSpeaking,
    isPaused,
    speechSupported,
    availableVoices,
  } = useAccessibility();

  const accessibilityOptions = [
    {
      id: 'highContrast' as const,
      label: 'High Contrast Mode',
      description: 'Increase contrast for better visibility',
      icon: Eye,
      category: 'Visual',
    },
    {
      id: 'colorBlindMode' as const,
      label: 'Color Blind Friendly',
      description: 'Use patterns and colors suitable for color blindness',
      icon: Palette,
      category: 'Visual',
    },
    {
      id: 'dyslexiaFont' as const,
      label: 'Dyslexia-Friendly Font',
      description: 'Use OpenDyslexic font for easier reading',
      icon: Type,
      category: 'Reading',
    },
    {
      id: 'reduceMotion' as const,
      label: 'Reduce Motion',
      description: 'Minimize distracting animations and transitions',
      icon: Zap,
      category: 'Cognitive',
    },
    {
      id: 'screenReaderOptimized' as const,
      label: 'Screen Reader Friendly Interface',
      description: 'Enhance ARIA status announcements and landmark structure',
      icon: Headphones,
      category: 'Navigation',
    },
    {
      id: 'focusHighlight' as const,
      label: 'Keyboard Navigation Assistance',
      description: 'Show clear high-visibility focus indicators across all controls',
      icon: Focus,
      category: 'Navigation',
    },
    {
      id: 'textToSpeech' as const,
      label: 'Text-to-Speech (TTS)',
      description: 'Enable read-aloud audio playback for lessons and UI',
      icon: Volume2,
      category: 'Audio & Speech',
    },
    {
      id: 'speechToText' as const,
      label: 'Speech-to-Text (STT)',
      description: 'Enable Hindi and English voice dictation for inputs',
      icon: Mic,
      category: 'Audio & Speech',
    },
  ];

  const categories = [...new Set(accessibilityOptions.map((o) => o.category))];

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">
        Customize your learning experience. All settings save automatically to your account.
      </p>

      {/* Theme Mode (Light / Dark) */}
      <div className="space-y-2">
        <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wider">Theme Mode</h3>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Theme mode">
          <Button
            type="button"
            variant={settings.themeMode === 'light' ? 'default' : 'outline'}
            onClick={() => updateSetting('themeMode', 'light')}
            className="gap-2"
            aria-pressed={settings.themeMode === 'light'}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            Light Mode
          </Button>
          <Button
            type="button"
            variant={settings.themeMode === 'dark' ? 'default' : 'outline'}
            onClick={() => updateSetting('themeMode', 'dark')}
            className="gap-2"
            aria-pressed={settings.themeMode === 'dark'}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            Dark Mode
          </Button>
        </div>
      </div>

      {/* Font Size Scale */}
      <div className="space-y-2">
        <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          Font Size
        </h3>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Font size scale">
          {(
            [
              { value: 'small', label: 'Small' },
              { value: 'normal', label: 'Normal' },
              { value: 'large', label: 'Large' },
              { value: 'xlarge', label: 'X-Large' },
            ] as const
          ).map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={settings.fontSize === item.value ? 'default' : 'outline'}
              onClick={() => updateSetting('fontSize', item.value)}
              aria-pressed={settings.fontSize === item.value}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Line Spacing Scale */}
      <div className="space-y-2">
        <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Space className="w-3.5 h-3.5" aria-hidden="true" />
          Line Spacing
        </h3>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Line spacing">
          {(
            [
              { value: 'normal', label: 'Normal' },
              { value: 'relaxed', label: 'Relaxed' },
              { value: 'loose', label: 'Loose' },
            ] as const
          ).map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={settings.lineSpacing === item.value ? 'default' : 'outline'}
              onClick={() => updateSetting('lineSpacing', item.value)}
              aria-pressed={settings.lineSpacing === item.value}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {categories.map((category) => (
        <div key={category} className="space-y-2.5">
          <h3 className="font-medium text-xs text-muted-foreground uppercase tracking-wider">
            {category}
          </h3>
          <div className="space-y-2">
            {accessibilityOptions
              .filter((option) => option.category === category)
              .map((option) => (
                <div
                  key={option.id}
                  className="flex items-start gap-4 p-3.5 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
                >
                  <div className="p-2 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                    <option.icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <label htmlFor={option.id} className="font-medium text-sm cursor-pointer">
                      {t('access.' + option.id, option.label)}
                    </label>
                    <p id={`${option.id}-description`} className="text-xs text-muted-foreground mt-0.5">
                      {option.description}
                    </p>
                  </div>
                  <Switch
                    id={option.id}
                    checked={Boolean(settings[option.id])}
                    onCheckedChange={(checked) => updateSetting(option.id, checked)}
                    aria-describedby={`${option.id}-description`}
                  />
                </div>
              ))}
          </div>
        </div>
      ))}

      {/* TTS & STT Controls */}
      <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-3">
        <h3 className="font-medium text-sm">Speech &amp; Narration Controls</h3>

        {!speechSupported && (
          <div className="flex items-center gap-2 text-xs text-warning bg-warning/10 p-2 rounded-lg" role="alert">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Text-to-Speech is unavailable in this browser.</span>
          </div>
        )}

        <div>
          <div className="flex justify-between text-xs mb-1">
            <label htmlFor="speech-rate-range">Speech Speed</label>
            <span className="font-mono">{(settings.speechRate || 1).toFixed(1)}x</span>
          </div>
          <input
            id="speech-rate-range"
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            value={settings.speechRate || 1}
            onChange={(e) => updateSetting('speechRate', parseFloat(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label htmlFor="speech-lang-select" className="block text-xs mb-1">
              Voice / Dictation Language
            </label>
            <select
              id="speech-lang-select"
              value={settings.speechLang || 'en-US'}
              onChange={(e) => updateSetting('speechLang', e.target.value as 'en-US' | 'hi-IN')}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
            >
              <option value="en-US">English (US)</option>
              <option value="hi-IN">Hindi (हिन्दी)</option>
            </select>
          </div>
          <div>
            <label htmlFor="tts-voice-select" className="block text-xs mb-1">
              Narrator Voice
            </label>
            <select
              id="tts-voice-select"
              value={settings.speechVoice || ''}
              onChange={(e) => updateSetting('speechVoice', e.target.value)}
              className="w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
              disabled={!speechSupported || availableVoices.length === 0}
            >
              <option value="">Auto Select Best Voice</option>
              {availableVoices.slice(0, 25).map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => speak('BeyonDextra Text-to-Speech is active and ready to read your lessons aloud.', true)}
            disabled={!speechSupported}
            className="gap-1.5"
          >
            <Play className="w-3.5 h-3.5" /> Test TTS
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => speakSelectedText()}
            disabled={!speechSupported}
          >
            Read Selected Text
          </Button>
          {isSpeaking && (
            <>
              <Button type="button" size="sm" variant="outline" onClick={isPaused ? resumeSpeaking : pauseSpeaking} className="gap-1">
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {isPaused ? 'Resume' : 'Pause'}
              </Button>
              <Button type="button" size="sm" variant="destructive" onClick={stopSpeaking} className="gap-1">
                <Square className="w-3.5 h-3.5" /> Stop
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Reset Button */}
      <div className="pt-4 border-t border-border">
        <Button variant="outline" onClick={resetSettings} className="w-full">
          <RotateCcw className="w-4 h-4 mr-2" aria-hidden="true" />
          Reset to Defaults
        </Button>
      </div>

      {/* Keyboard Shortcuts Info */}
      <div className="p-4 rounded-xl bg-info/10 text-info">
        <h4 className="font-medium mb-2">Keyboard Navigation</h4>
        <ul className="text-sm space-y-1">
          <li><kbd className="px-1.5 py-0.5 bg-info/20 rounded text-xs">Tab</kbd> - Navigate between elements</li>
          <li><kbd className="px-1.5 py-0.5 bg-info/20 rounded text-xs">Enter</kbd> / <kbd className="px-1.5 py-0.5 bg-info/20 rounded text-xs">Space</kbd> - Activate buttons</li>
          <li><kbd className="px-1.5 py-0.5 bg-info/20 rounded text-xs">Esc</kbd> - Close dialogs</li>
          <li><kbd className="px-1.5 py-0.5 bg-info/20 rounded text-xs">Arrow keys</kbd> - Navigate menus</li>
        </ul>
      </div>
    </div>
  );
}
