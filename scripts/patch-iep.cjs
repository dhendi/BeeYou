const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/PrintScheduleModal.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const startMarker = '{/* 7. PRINTABLE DOCTOR / THERAPIST / IEP CLINICAL PROGRESS REPORT */}';
const endMarker = '{/* Subtle Watermark Logo on Lower Right */}';

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
  console.error('Could not locate markers', { startIndex, endIndex });
  process.exit(1);
}

const replacement = `{/* 7. PRINTABLE DOCTOR / THERAPIST / IEP CLINICAL PROGRESS REPORT (Fully Editable) */}
          {/* ============================================================== */}
          {activeMode === 'iep-report' && (() => {
            return (
              <div className="space-y-5 text-stone-900">
                {/* Clinical Header (Fully Editable) */}
                <div className="flex items-start justify-between border-b-4 border-blue-600 pb-3 gap-4">
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <input
                        type="text"
                        value={editableIep.eyebrowBadge}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, eyebrowBadge: e.target.value }))}
                        className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-300 text-[10px] font-black uppercase tracking-wider bg-transparent focus:bg-white focus:outline-none transition-all"
                      />
                      <input
                        type="text"
                        value={editableIep.windowTag}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, windowTag: e.target.value }))}
                        className="text-xs font-bold text-stone-500 bg-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all"
                      />
                    </div>
                    <input
                      type="text"
                      value={editableIep.title}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, title: e.target.value }))}
                      placeholder={t('Report Title')}
                      className="text-2xl sm:text-3xl font-black text-stone-900 block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0 print:m-0 leading-tight"
                    />
                    <input
                      type="text"
                      value={editableIep.subtitle}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, subtitle: e.target.value }))}
                      placeholder={t('Subtitle')}
                      className="text-xs text-stone-600 font-semibold block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0 print:m-0 mt-0.5"
                    />
                  </div>
                  <div className="text-right text-xs shrink-0 space-y-0.5">
                    <input
                      type="text"
                      value={editableIep.childName}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, childName: e.target.value }))}
                      className="font-black text-stone-900 text-sm text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                    />
                    <div className="text-stone-500 font-bold flex items-center justify-end gap-1">
                      <span>{t('Date')}:</span>
                      <input
                        type="text"
                        value={editableIep.reportDate}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, reportDate: e.target.value }))}
                        className="w-24 text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                      />
                    </div>
                    <div className="text-stone-500 font-bold flex items-center justify-end gap-1">
                      <span>{t('Recorded Days')}:</span>
                      <input
                        type="text"
                        value={editableIep.loggedDays}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, loggedDays: e.target.value }))}
                        className="w-16 text-right bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 4 Scorecard KPI Cards (Fully Editable) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {editableIep.scorecards.map((card, cIdx) => {
                    const themeClasses =
                      card.theme === 'emerald' ? 'bg-emerald-50/50 border-emerald-300 text-emerald-800' :
                      card.theme === 'blue' ? 'bg-blue-50/50 border-blue-300 text-blue-800' :
                      card.theme === 'amber' ? 'bg-amber-50/50 border-amber-300 text-amber-800' :
                      card.theme === 'purple' ? 'bg-purple-50/50 border-purple-300 text-purple-800' :
                      'bg-rose-50/50 border-rose-300 text-rose-800';
                    return (
                      <div
                        key={card.id || cIdx}
                        className={\`p-3 rounded-2xl border-2 \${themeClasses} space-y-1 bg-white print-avoid-break\`}
                      >
                        <input
                          type="text"
                          value={card.label}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { label: e.target.value })}
                          className="text-[9.5px] font-black uppercase tracking-wider block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                        />
                        <input
                          type="text"
                          value={card.value}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { value: e.target.value })}
                          className={\`text-2xl font-black block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none \${
                            card.theme === 'emerald' ? 'text-emerald-700' :
                            card.theme === 'blue' ? 'text-blue-700' :
                            card.theme === 'amber' ? 'text-amber-700' :
                            card.theme === 'purple' ? 'text-purple-700' :
                            'text-rose-700'
                          }\`}
                        />
                        <input
                          type="text"
                          value={card.subtext}
                          onChange={(e) => handleUpdateIepScorecard(cIdx, { subtext: e.target.value })}
                          className="text-[10px] text-stone-500 font-bold block w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Section 1: Sensory & Emotional State Distribution (Fully Editable) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2.5 bg-white print-avoid-break">
                  <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center justify-between">
                    <span>1. {t('Sensory & Emotional State Distribution')}</span>
                    <span className="text-[10px] font-normal text-stone-400">{t('Based on daily check-ins')}</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Calm & Regulated')}</div>
                      <input
                        type="text"
                        value={editableIep.calmCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, calmCount: e.target.value }))}
                        className="text-lg font-black text-emerald-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('High Energy / Seeking')}</div>
                      <input
                        type="text"
                        value={editableIep.highCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, highCount: e.target.value }))}
                        className="text-lg font-black text-amber-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Overstimulated / Overload')}</div>
                      <input
                        type="text"
                        value={editableIep.overstimCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, overstimCount: e.target.value }))}
                        className="text-lg font-black text-rose-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                    <div className="p-2.5 rounded-xl border border-stone-200 bg-stone-50">
                      <div className="font-bold text-stone-600">{t('Low Energy / Fatigued')}</div>
                      <input
                        type="text"
                        value={editableIep.lowCount}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, lowCount: e.target.value }))}
                        className="text-lg font-black text-indigo-700 w-full bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-0.5 print:border-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2 & 3: Sensory Triggers & Coping Strategies (Side by Side & Fully Editable) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-avoid-break">
                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white flex flex-col">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-rose-600" />
                      <span>2. {t('Identified Sensory Triggers')}</span>
                    </h3>
                    <textarea
                      rows={3}
                      value={editableIep.sensoryTriggersText}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, sensoryTriggersText: e.target.value }))}
                      placeholder={t('Type identified sensory triggers, noises, environments, or transitions...')}
                      className="text-xs text-stone-700 font-medium leading-relaxed flex-1 w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-rose-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                    />
                  </div>

                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2 bg-white flex flex-col">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 border-b border-stone-100 pb-1.5 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                      <span>3. {t('Effective Calming & Coping Strategies')}</span>
                    </h3>
                    <textarea
                      rows={3}
                      value={editableIep.copingStrategiesText}
                      onChange={(e) => setEditableIep(prev => ({ ...prev, copingStrategiesText: e.target.value }))}
                      placeholder={t('Type calming strategies, breathing patterns, sensory tools, or pacing methods...')}
                      className="text-xs text-stone-700 font-medium leading-relaxed flex-1 w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-emerald-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                    />
                  </div>
                </div>

                {/* Section 4: Recommended School IEP & Clinical Accommodations (Interactive Checkbox List + Add/Delete) */}
                {iepShowAccommodations && (
                  <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-2.5 bg-white print-avoid-break">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                      <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-blue-600" />
                        <span>4. {t('Recommended School IEP & Clinical Accommodations')}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={handleAddIepAccommodation}
                        className="no-print text-xs font-black text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t('Add Accommodation')}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-stone-700">
                      {editableIep.accommodations.map((acc, aIdx) => (
                        <div
                          key={acc.id || aIdx}
                          className="flex items-center gap-2 p-2 rounded-xl bg-stone-50/80 border border-stone-200 group/acc relative"
                        >
                          <button
                            type="button"
                            onClick={() => handleUpdateIepAccommodation(aIdx, { checked: !acc.checked })}
                            className={\`w-4 h-4 rounded border-2 flex items-center justify-center cursor-pointer transition-colors shrink-0 \${
                              acc.checked
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-stone-400 bg-white'
                            }\`}
                          >
                            {acc.checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                          <input
                            type="text"
                            value={acc.text}
                            onChange={(e) => handleUpdateIepAccommodation(aIdx, { text: e.target.value })}
                            className="flex-1 bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:border-blue-400 focus:bg-white focus:outline-none rounded px-1 transition-all print:border-none print:p-0"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveIepAccommodation(aIdx)}
                            className="no-print opacity-0 group-hover/acc:opacity-100 text-rose-500 hover:text-rose-700 p-0.5 rounded cursor-pointer transition-opacity"
                            title={t('Remove')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 5: Communicative Autonomy & Executive Function Notes (Full Report or Brief) */}
                <div className="rounded-2xl border-2 border-stone-200 p-4 space-y-3 bg-white print-avoid-break">
                  <div className="flex items-center justify-between border-b border-stone-100 pb-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                      <span>5. {t('Communicative Autonomy & Routine Mastery Goals')}</span>
                    </h3>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-black uppercase text-stone-500 tracking-wider block mb-1">
                        {t('Speech-Language & AAC Expressive Milestones')}:
                      </span>
                      <textarea
                        rows={2}
                        value={editableIep.speechGoalText}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, speechGoalText: e.target.value }))}
                        className="text-xs text-stone-700 font-medium leading-relaxed w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-teal-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-stone-500 tracking-wider block mb-1">
                        {t('Executive Functioning & Visual Schedule Progress')}:
                      </span>
                      <textarea
                        rows={2}
                        value={editableIep.executiveFunctionNotes}
                        onChange={(e) => setEditableIep(prev => ({ ...prev, executiveFunctionNotes: e.target.value }))}
                        className="text-xs text-stone-700 font-medium leading-relaxed w-full p-2 rounded-xl bg-stone-50/70 border border-transparent hover:border-dashed hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:outline-none transition-all resize-none print:border-none print:p-0 print:bg-transparent"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 6: Multidisciplinary Care Team Sign-Off Lines */}
                {iepShowSignatureLines && (
                  <div className="border-t-2 border-stone-300 pt-3 grid grid-cols-2 gap-6 text-[10px] print-avoid-break">
                    <div className="space-y-2">
                      <div className="text-stone-500 font-semibold">
                        {t('Prepared by Caregiver / Educational Team')}:
                      </div>
                      <div className="border-b border-stone-400 pb-1 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={editableIep.caregiverSigner}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, caregiverSigner: e.target.value }))}
                          placeholder={t('Signer Name')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 font-bold text-stone-800 flex-1 print:border-none"
                        />
                        <input
                          type="text"
                          value={editableIep.caregiverTitle}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, caregiverTitle: e.target.value }))}
                          placeholder={t('Title / Relation')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 text-stone-500 text-right print:border-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-stone-500 font-semibold">
                        {t('Reviewed by SLP / OT / Clinical Evaluator')}:
                      </div>
                      <div className="border-b border-stone-400 pb-1 flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={editableIep.clinicianSigner}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, clinicianSigner: e.target.value }))}
                          placeholder={t('Clinician Name')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 font-bold text-stone-800 flex-1 print:border-none"
                        />
                        <input
                          type="text"
                          value={editableIep.clinicianCredentials}
                          onChange={(e) => setEditableIep(prev => ({ ...prev, clinicianCredentials: e.target.value }))}
                          placeholder={t('Credentials')}
                          className="bg-transparent border border-transparent hover:border-dashed hover:border-stone-300 focus:bg-white focus:outline-none rounded px-1 text-stone-500 text-right print:border-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          `;

const newContent = content.slice(0, startIndex) + replacement + content.slice(endIndex);
fs.writeFileSync(filePath, newContent, 'utf8');
console.log('Successfully replaced IEP report with fully editable canvas!');
