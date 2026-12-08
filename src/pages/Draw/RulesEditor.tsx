/** Draw rule editor: theme (preset) picker, rule controls, and saving/deleting the user's presets. */
import { useState } from 'react';

import { Button, SelectField, TextInput } from '../../components/ui';
import { SKILL_LABELS } from '../../lib/labels';
import type { DrawPreset, DrawRule } from '../../lib/userState';
import { sameRules } from './draw';
import {
  BUILT_IN_PRESETS,
  RULE_HINTS,
  RULE_LABELS,
  TOGGLE_RULE_KINDS,
  WEAPON_RULE_CHOICES,
} from './rules';
import { RuleSelect } from './RuleSelect';

interface RulesEditorProps {
  rules: DrawRule[];
  userPresets: DrawPreset[];
  onRulesChange: (rules: DrawRule[]) => void;
  /** Saves the current rules under `name`, replacing a preset of the same name. */
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
}

/** Theme dropdown plus a collapsible list of every rule. */
export function RulesEditor({
  rules,
  userPresets,
  onRulesChange,
  onSavePreset,
  onDeletePreset,
}: RulesEditorProps) {
  const [presetName, setPresetName] = useState('');
  const presets = [...BUILT_IN_PRESETS, ...userPresets];
  const activePreset = presets.find((preset) => sameRules(preset.rules, rules));

  const hasRule = (kind: string) => rules.some((rule) => rule.kind === kind);
  const setToggleRule = (kind: string, enabled: boolean) =>
    onRulesChange(
      enabled
        ? [...rules.filter((rule) => rule.kind !== kind), { kind }]
        : rules.filter((rule) => rule.kind !== kind),
    );
  const ruleValue = (kind: string) => rules.find((rule) => rule.kind === kind)?.value ?? '';
  const setValueRule = (kind: string, value: string) =>
    onRulesChange([
      ...rules.filter((rule) => rule.kind !== kind),
      ...(value ? [{ kind, value }] : []),
    ]);

  const savePreset = () => {
    const name = presetName.trim();
    if (!name || !rules.length) return;
    onSavePreset(name);
    setPresetName('');
  };

  return (
    <div className="space-y-2 border-t border-thread pt-4">
      <SelectField
        label="Theme"
        value={activePreset?.id ?? ''}
        onChange={(id) => {
          const preset = presets.find((candidate) => candidate.id === id);
          if (preset) onRulesChange(preset.rules);
        }}
      >
        {!activePreset && <option value="">Custom rules</option>}
        <optgroup label="Built in">
          {BUILT_IN_PRESETS.map((preset) => (
            <option value={preset.id} key={preset.id}>
              {preset.name}
            </option>
          ))}
        </optgroup>
        {userPresets.length > 0 && (
          <optgroup label="Yours">
            {userPresets.map((preset) => (
              <option value={preset.id} key={preset.id}>
                {preset.name}
              </option>
            ))}
          </optgroup>
        )}
      </SelectField>
      <details className="rounded-md border border-thread bg-cloth px-3 py-2">
        <summary className="cursor-pointer font-display text-ink">Rules ({rules.length})</summary>
        <div className="mt-2 space-y-1.5">
          <RuleSelect
            label="Gender"
            value={ruleValue('gender')}
            onChange={(value) => setValueRule('gender', value)}
            options={[
              ['male', 'Male only'],
              ['female', 'Female only'],
            ]}
          />
          <RuleSelect
            label="One weapon type"
            value={ruleValue('weapon')}
            onChange={(value) => setValueRule('weapon', value)}
            options={WEAPON_RULE_CHOICES.map((skill) => [skill, SKILL_LABELS[skill] ?? skill])}
          />
          <RuleSelect
            label="Tier cap"
            value={ruleValue('tierCap')}
            onChange={(value) => setValueRule('tierCap', value)}
            options={[
              ['beginner', 'Beginner'],
              ['specialty', 'Specialty'],
              ['advanced', 'Advanced'],
            ]}
          />
          {TOGGLE_RULE_KINDS.map((kind) => (
            <label className="flex items-start gap-2" title={RULE_HINTS[kind]} key={kind}>
              <input
                type="checkbox"
                checked={hasRule(kind)}
                onChange={(event) => setToggleRule(kind, event.target.checked)}
                className="mt-1 accent-madder"
              />
              <span>
                {RULE_LABELS[kind]}
                {RULE_HINTS[kind] && (
                  <span className="block text-ink-faint">{RULE_HINTS[kind]}</span>
                )}
              </span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <TextInput
            aria-label="Preset name"
            placeholder="Save these rules as…"
            value={presetName}
            onChange={(event) => setPresetName(event.target.value)}
            className="min-w-0 flex-1"
          />
          <Button onClick={savePreset} disabled={!presetName.trim() || !rules.length}>
            Save
          </Button>
        </div>
        {userPresets.length > 0 && (
          <ul className="mt-2 space-y-1">
            {userPresets.map((preset) => (
              <li className="flex items-center justify-between gap-2" key={preset.id}>
                <span>{preset.name}</span>
                <button
                  type="button"
                  onClick={() => onDeletePreset(preset.id)}
                  className="text-ink-faint underline hover:text-madder"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>
    </div>
  );
}
