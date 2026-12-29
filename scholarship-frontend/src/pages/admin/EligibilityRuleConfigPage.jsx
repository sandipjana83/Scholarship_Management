import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { schemesApi } from '../../api/schemesApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DemoConfigNotice from '../../components/common/DemoConfigNotice';

export default function EligibilityRuleConfigPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [schemes, setSchemes] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [rules, setRules] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    schemesApi.list().then((list) => {
      setSchemes(list);
      if (list.length > 0) {
        setSelectedId(list[0].id);
        setRules(list[0].rules || []);
      }
    });
  }, []);

  const handleSelect = (id) => {
    setSelectedId(id);
    const found = schemes.find((s) => s.id === id);
    setRules(found?.rules || []);
  };

  const updateRule = (idx, key, value) => {
    setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  };

  const addRule = () => {
    setRules((prev) => [
      ...prev,
      { id: `r-${Date.now()}`, rule_key: 'custom_field', label: 'New Rule (Demo)', operator: 'gte', expected_value: '60', is_mandatory: true },
    ]);
  };

  const removeRule = (idx) => setRules((prev) => prev.filter((_, i) => i !== idx));

  const saveRules = async () => {
    setSaving(true);
    try {
      const updated = await schemesApi.updateRules(selectedId, rules, null, user);
      setSchemes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      addToast(`Saved ${rules.length} configurable rules for ${updated.code}.`, 'success');
    } finally {
      setSaving(false);
    }
  };

  if (schemes.length === 0) return <LoadingSpinner label="Loading scheme rules..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gov-navy">Eligibility Rule Configuration</h1>
          <p className="text-sm text-slate-600">Configure dynamic, scheme-specific eligibility rules evaluated by the Python rule engine.</p>
        </div>
        <select value={selectedId} onChange={(e) => handleSelect(e.target.value)} className="input-field sm:w-72" aria-label="Select scheme">
          {schemes.map((s) => (
            <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
          ))}
        </select>
      </div>

      <DemoConfigNotice />

      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-slate-900">Rule Matrix</h2>
          <button type="button" onClick={addRule} className="btn-secondary text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Rule
          </button>
        </div>

        <div className="space-y-3">
          {rules.map((rule, idx) => (
            <div key={rule.id} className="grid gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 items-center">
              <input
                value={rule.label}
                onChange={(e) => updateRule(idx, 'label', e.target.value)}
                placeholder="Rule Label"
                className="input-field sm:col-span-4"
              />
              <input
                value={rule.rule_key}
                onChange={(e) => updateRule(idx, 'rule_key', e.target.value)}
                placeholder="rule_key"
                className="input-field font-mono text-xs sm:col-span-2"
              />
              <select
                value={rule.operator}
                onChange={(e) => updateRule(idx, 'operator', e.target.value)}
                className="input-field font-mono text-xs sm:col-span-2"
              >
                <option value="eq">eq (==)</option>
                <option value="gte">gte (&gt;=)</option>
                <option value="lte">lte (&lt;=)</option>
                <option value="in">in (list)</option>
              </select>
              <input
                value={rule.expected_value}
                onChange={(e) => updateRule(idx, 'expected_value', e.target.value)}
                placeholder="Expected value"
                className="input-field sm:col-span-2"
              />
              <label className="flex items-center gap-1.5 text-xs text-slate-700 sm:col-span-1">
                <input
                  type="checkbox"
                  checked={rule.is_mandatory}
                  onChange={(e) => updateRule(idx, 'is_mandatory', e.target.checked)}
                />
                Req
              </label>
              <button type="button" onClick={() => removeRule(idx)} aria-label="Remove rule" className="text-red-600 hover:text-red-800 sm:col-span-1 justify-self-end">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-slate-200 pt-4">
          <button type="button" disabled={saving} onClick={saveRules} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Rule Configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
