import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { playChime } from '../utils/audio';

export type GuideFeatureId = 
  | 'all'
  | 'routines'
  | 'aac'
  | 'alerts'
  | 'pairing'
  | 'pie_timer'
  | 'fidgets'
  | 'five_point'
  | 'spoon_budget'
  | 'medications'
  | 'passport'
  | 'fluid_sandbox';

interface CaregiverFeatureWalkthroughProps {
  onNavigateTab?: (tab: string) => void;
  onCloseParent?: () => void;
}

export const CaregiverFeatureWalkthrough: React.FC<CaregiverFeatureWalkthroughProps> = ({
  onNavigateTab,
  onCloseParent,
}) => {
  const {
    setShowFivePointModal,
    setShowPieTimerModal,
    setShowFidgetModal,
    setShowSpoonModal,
    setShowPassportModal,
    setShowFluidSandboxModal,
    setChildView,
    setShowCaregiverModal,
    setShowCaregiverAlertModal,
    setShowScheduleSetupModal,
    setShowMedicationModal,
    setShowAccessibilityModal,
  } = useApp();

  const [activeCategory, setActiveCategory] = useState<GuideFeatureId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const featuresList = [
    {
      id: 'routines',
      title: 'Visual Schedules & Step-by-Step Routines',
      badge: 'Core Routine',
      summary: 'Break daily tasks into visual step-by-step cards with countdowns and sticker rewards.',
      steps: [
        { step: 1, title: 'Open Schedule & Routines', desc: 'Tap "Schedule" in bottom navigation or access routines from Caregiver Hub.', clickTarget: 'Tap "Schedule"' },
        { step: 2, title: 'Pick a Routine', desc: 'Select Morning, Bedtime, or tap "+ New Routine".', clickTarget: 'Select Routine' },
        { step: 3, title: 'Add Steps & Timers', desc: 'Add activities like "Brush teeth" with a 2-minute countdown timer.', clickTarget: 'Add Step' },
        { step: 4, title: 'Complete & Celebrate', desc: 'Tap checkmarks to finish steps and unlock celebration stickers.', clickTarget: 'Tap Checkmark' },
      ],
      mockupType: 'routine',
      actionLabel: 'Open Routines Builder',
    },
    {
      id: 'aac',
      title: 'Mulberry AAC & Offline Speech Talker',
      badge: 'Communication',
      summary: 'High-clarity picture tiles with consistent motor layout and 100% offline speech.',
      steps: [
        { step: 1, title: 'Open AAC Speech Board', desc: 'Tap "AAC" in bottom navigation to open the speech board.', clickTarget: 'Tap "AAC"' },
        { step: 2, title: 'Pick Category', desc: 'Select Food, Activities, Feelings, or search for any word.', clickTarget: 'Select Category' },
        { step: 3, title: 'Build Sentence', desc: 'Tap symbol tiles to queue words in the top sentence strip.', clickTarget: 'Tap Tile' },
        { step: 4, title: 'Speak Aloud', desc: 'Tap "Speak" to read the full sentence with natural audio.', clickTarget: 'Tap "Speak"' },
        { step: 5, title: 'Add Custom Words & Photos', desc: 'In AAC mode, tap Edit to add custom vocabulary, photos, and categories.', clickTarget: 'Tap "+ Add Word"' },
      ],
      mockupType: 'aac',
      actionLabel: 'Open AAC Speech Board',
    },
    {
      id: 'alerts',
      title: '1-Tap Help Alerts & Reassurance',
      badge: 'Safety & Support',
      summary: '1-tap lifeline for dependents to request help and receive spoken caregiver reassurance.',
      steps: [
        { step: 1, title: 'User Taps Alert', desc: 'Dependent taps floating SOS or chooses Overwhelmed / Need Break.', clickTarget: 'Tap "Need Help"' },
        { step: 2, title: 'Caregiver Notified', desc: 'Caregiver sees an alert banner on their paired device: "Child needs help".', clickTarget: 'Alert Banner' },
        { step: 3, title: 'Send 1-Tap Reply', desc: 'Tap quick reassurance: "I\'m here", "Coming", or "Okay".', clickTarget: 'Tap "I\'m here"' },
        { step: 4, title: 'Spoken Reassurance', desc: 'Dependent device chimes softly and speaks caregiver reply aloud.', clickTarget: 'Speaks Message' },
      ],
      mockupType: 'alert',
      actionLabel: 'Open Help Alerts',
    },
    {
      id: 'pairing',
      title: 'Two-Way Device Pairing & Verification',
      badge: 'Secure Pairing',
      summary: 'Connect companion devices securely with 6-character code requests or permanent family account sync.',
      steps: [
        { step: 1, title: 'Choose Connection Method', desc: 'Sign in with a Family Account (email/password, Google, or Apple) for permanent cloud sync, or tap "Connect Caregiver" to generate a 15-minute temporary 6-character code or QR.', clickTarget: 'Tap "Connect"' },
        { step: 2, title: 'Submit Pairing Request', desc: 'On caregiver device, enter the 6-character code (e.g. K7P4-92) or scan the QR code. Submitting places the connection into "Pending Approval".', clickTarget: 'Submit Request' },
        { step: 3, title: 'Approve on Companion Device', desc: 'Review the pairing prompt on the target device and tap "Approve". Pairing is not immediate; explicit approval is required to complete connection.', clickTarget: 'Tap "Approve"' },
        { step: 4, title: 'Connection States & Offline Support', desc: 'Active connections show "Connected". If declined ("Rejected") or 15 minutes pass ("Expired"), request a new code. If network drops ("Offline"), local AAC and timers keep working.', clickTarget: 'Verify State' },
      ],
      mockupType: 'pairing',
      actionLabel: 'Open Device Pairing Hub',
    },
    {
      id: 'pie_timer',
      title: 'Visual Pie Clock & Focus Disks',
      badge: 'Executive Function',
      summary: 'Visual disk countdown that eliminates time blindness without loud alarms.',
      steps: [
        { step: 1, title: 'Open Pie Timer', desc: 'Launch from Tools or tap timer on any routine activity card.', clickTarget: 'Tap "Pie Timer"' },
        { step: 2, title: 'Set Duration', desc: 'Choose a quick preset (2m, 5m, 15m) or drag the visual disk.', clickTarget: 'Set Duration' },
        { step: 3, title: 'Watch Disk Shrink', desc: 'Coloured slice vanishes clockwise as time elapses.', clickTarget: 'Tap "Start"' },
        { step: 4, title: 'Gentle Sensory Chime', desc: 'Plays soft star chime or flashes visually when time is up.', clickTarget: 'Gentle Completion' },
      ],
      mockupType: 'pie_timer',
      actionLabel: 'Try Visual Pie Timer Live',
    },
    {
      id: 'fidgets',
      title: 'Digital Fidget Corner & Sensory Reset',
      badge: 'Sensory Tools',
      summary: 'Calming interactive toys (Bubble Pop, Sand, Marble Roll, Box Breathing) with haptics.',
      steps: [
        { step: 1, title: 'Open Fidgets Hub', desc: 'Go to Tools → "Digital Fidget Corner".', clickTarget: 'Tap "Fidgets"' },
        { step: 2, title: 'Pick a Toy', desc: 'Switch between Bubble Pop, Kinetic Sand, Marble Roll, and Breathing Pacer.', clickTarget: 'Pick a Toy' },
        { step: 3, title: 'Relax & Reset', desc: 'Interact with soothing tactile vibration feedback and calm rhythms.', clickTarget: 'Pop & Breathe' },
      ],
      mockupType: 'fidgets',
      actionLabel: 'Open Fidget Toys Live',
    },
    {
      id: 'five_point',
      title: '5-Point Emotion Thermometer',
      badge: 'Emotional Regulation',
      summary: 'Visual 1–5 scale to identify body state and access immediate coping strategies.',
      steps: [
        { step: 1, title: 'Open 5-Point Scale', desc: 'Tap the thermometer icon on Home or in Tools.', clickTarget: 'Tap "5-Point Scale"' },
        { step: 2, title: 'Identify Body Level', desc: 'Select 1 (Calm), 2 (Wiggly), 3 (Uneasy), 4 (Upset), or 5 (Overwhelmed).', clickTarget: 'Select Level (1–5)' },
        { step: 3, title: 'Use Coping Action', desc: 'Tap suggested action: deep breaths, fidget toy, or quiet break.', clickTarget: 'Tap Action' },
      ],
      mockupType: 'five_point',
      actionLabel: 'Try 5-Point Scale Live',
    },
    {
      id: 'spoon_budget',
      title: 'Spoon Theory Energy Budget',
      badge: 'Wellness & Stamina',
      summary: 'Daily stamina pacing tool to track energy spoons and prevent sensory burnout.',
      steps: [
        { step: 1, title: 'Set Base Spoons', desc: 'Start the day with base spoons (e.g. 12 spoons) based on rest.', clickTarget: 'Set Base Spoons' },
        { step: 2, title: 'Log Task Costs', desc: 'Log tasks (Store: -3, Homework: -2) to see remaining stamina.', clickTarget: 'Log Task Cost' },
        { step: 3, title: 'Rest & Recharge', desc: 'Add restorative activities (+2 spoons for quiet time) to stay balanced.', clickTarget: 'Log Rest' },
      ],
      mockupType: 'spoon',
      actionLabel: 'Try Spoon Budget Live',
    },
    {
      id: 'medications',
      title: 'Medication Reminders & Supply Hub',
      badge: 'Health & Routine',
      summary: 'Scheduled dose reminders, supply count tracking, and low-refill alerts.',
      steps: [
        { step: 1, title: 'Open Medication Reminders', desc: 'Open Medication Reminders from Tools or Caregiver Hub, then tap "+ Add Medication".', clickTarget: 'Tap "+ Add Med"' },
        { step: 2, title: 'Set Dose & Schedule', desc: 'Enter dosage, times (e.g. 8:00 AM), and total pill count (30 pills).', clickTarget: 'Set Schedule' },
        { step: 3, title: 'Mark Taken', desc: 'Tap "Taken" when taken to decrement bottle supply automatically.', clickTarget: 'Tap "Mark Taken"' },
      ],
      mockupType: 'medication',
      actionLabel: 'Open Medication Reminders',
    },
    {
      id: 'passport',
      title: '1-Page Communication Support Passport',
      badge: 'Advocacy & Support',
      summary: 'Printable 1-page summary of communication, sensory triggers, and calming tips.',
      steps: [
        { step: 1, title: 'Open Passport Editor', desc: 'Select "Communication Passport" in Tools.', clickTarget: 'Open Passport' },
        { step: 2, title: 'Fill Needs & Triggers', desc: 'List communication style, sensory triggers, and emergency contacts.', clickTarget: 'Fill Details' },
        { step: 3, title: 'Print or Save PDF', desc: 'Tap "Print / Save PDF" to generate a 1-page sheet for teachers & doctors.', clickTarget: 'Save PDF' },
      ],
      mockupType: 'passport',
      actionLabel: 'Try Passport Live',
    },
    {
      id: 'fluid_sandbox',
      title: 'Kinetic Sand & Soothing Fluid Stim Sandbox',
      badge: 'Visual Sensory Stim',
      summary: 'Physics-driven visual stimming canvas with fluid waves, kinetic sand dunes, lava blobs, and cosmic starlight dust.',
      steps: [
        { step: 1, title: 'Open Tools Tab', desc: 'Tap "Tools" in bottom navigation and select "Kinetic Sand & Fluid Stim Sandbox".', clickTarget: 'Tap "Fluid Sandbox"' },
        { step: 2, title: 'Choose Stim Mode', desc: 'Switch between Fluid Waves, Kinetic Sand, Lava Blobs, and Cosmic Dust.', clickTarget: 'Choose Mode' },
        { step: 3, title: 'Touch & Stim', desc: 'Drag fingers across the screen to create calming fluid motion and hear harmonic pentatonic bell chimes.', clickTarget: 'Swipe Canvas' },
        { step: 4, title: 'Full-Screen Zen Mode', desc: 'Tap "Zen Mode" to hide all buttons for an immersive, distraction-free regulation experience.', clickTarget: 'Tap Zen Mode' },
      ],
      mockupType: 'tools',
      actionLabel: 'Try Fluid Stim Sandbox Live',
    },
  ];

  const filteredFeatures = featuresList.filter((f) => {
    const matchesCategory = activeCategory === 'all' || f.id === activeCategory;
    const matchesSearch = searchQuery.trim() === '' || 
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      f.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleLaunchFeature = (featureId: GuideFeatureId | string) => {
    playChime('tap');
    if (featureId === 'routines') {
      setChildView('my-routine');
      setShowScheduleSetupModal(true);
    } else if (featureId === 'aac') {
      setChildView('aac');
    } else if (featureId === 'alerts') {
      setShowCaregiverAlertModal(true);
    } else if (featureId === 'pairing') {
      setShowCaregiverModal(true);
    } else if (featureId === 'medications') {
      setShowMedicationModal(true);
    } else if (featureId === 'five_point') {
      setShowFivePointModal(true);
    } else if (featureId === 'pie_timer') {
      setShowPieTimerModal(true);
    } else if (featureId === 'fidgets') {
      setShowFidgetModal(true);
    } else if (featureId === 'spoon' || featureId === 'spoon_budget') {
      setShowSpoonModal(true);
    } else if (featureId === 'passport') {
      setShowPassportModal(true);
    } else if (featureId === 'fluid_sandbox') {
      setShowFluidSandboxModal(true);
    } else if (featureId === 'tools') {
      setChildView('tools');
    } else if (featureId === 'accessibility') {
      setShowAccessibilityModal(true);
    }

    if (onNavigateTab) {
      onNavigateTab(featureId);
    }
    if (onCloseParent) {
      onCloseParent();
    }
  };

  return (
    <div className="space-y-6">
      {/* GUIDE HEADER & SEARCH */}
      <div className="bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-indigo-500/10 p-5 sm:p-6 rounded-3xl border-2 border-amber-300 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              Visual Step-by-Step Feature Walkthrough
            </h3>
            <p className="text-xs text-slate-600 font-medium">
              Easy-to-understand visual guides with screenshots and verified click instructions for all BeeYou tools.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black self-start sm:self-auto">
            11 Interactive Guides
          </span>
        </div>

        {/* SEARCH & QUICK FILTERS */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search instructions (e.g. routine, AAC, timer, pairing, alerts)..."
              className="w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setSearchQuery('');
              playChime('tap');
            }}
            className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-all shrink-0"
          >
            Reset Filters
          </button>
        </div>

        {/* CATEGORY CHIPS */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
          {[
            { id: 'all', label: 'All Features' },
            { id: 'routines', label: 'Routines' },
            { id: 'aac', label: 'AAC & Speech' },
            { id: 'alerts', label: 'Help Alerts' },
            { id: 'pairing', label: 'Device Pairing' },
            { id: 'pie_timer', label: 'Pie Timers' },
            { id: 'fidgets', label: 'Fidget Corner' },
            { id: 'five_point', label: '5-Point Scale' },
            { id: 'spoon_budget', label: 'Spoon Budget' },
            { id: 'medications', label: 'Medications' },
            { id: 'passport', label: 'Passport' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id as GuideFeatureId);
                playChime('tap');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition-all ${
                activeCategory === cat.id
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-white/80 hover:bg-white text-slate-700 border border-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* FEATURE CARDS LIST WITH SCREENSHOTS & INSTRUCTIONS */}
      <div className="space-y-6">
        {filteredFeatures.map((item) => (
          <div
            key={item.id}
            className="p-5 sm:p-6 rounded-3xl bg-white border-2 border-slate-200 shadow-xs space-y-5 hover:border-amber-300 transition-all"
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-black text-base sm:text-lg text-slate-900">{item.title}</h4>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                    {item.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium mt-0.5">{item.summary}</p>
              </div>

              {/* Action Button */}
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 pt-2 sm:pt-0">
                <button
                  type="button"
                  onClick={() => handleLaunchFeature(item.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95 transition-all"
                  aria-label={item.actionLabel}
                >
                  <span>{item.actionLabel}</span>
                </button>
              </div>
            </div>

            {/* TWO-COLUMN LAYOUT: INSTRUCTIONS (LEFT) & SIMULATED SCREENSHOT (RIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT COLUMN: STEP BY STEP INSTRUCTIONS */}
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-400">
                  <span>How to do it (Step by Step)</span>
                </div>

                <div className="space-y-2.5">
                  {item.steps.map((s, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3 hover:bg-amber-50/50 hover:border-amber-200 transition-all"
                    >
                      <span className="w-6 h-6 rounded-full bg-amber-400 text-amber-950 font-black text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        {s.step}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="font-black text-xs text-slate-900">{s.title}</h5>
                          <span className="text-[10px] font-bold text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-md shrink-0">
                            {s.clickTarget}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium mt-0.5 leading-relaxed">{s.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT COLUMN: VISUAL SCREENSHOT / SIMULATION MOCKUP */}
              <div className="lg:col-span-5 bg-slate-950 rounded-3xl p-3 sm:p-4 border-2 border-slate-800 text-white shadow-md space-y-3">
                {/* Device Header Bar */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[10px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="font-mono text-slate-300 ml-1">BeeYou Visual Preview</span>
                  </div>
                  <span className="font-bold text-amber-400">Live Simulation</span>
                </div>

                {/* VISUAL MOCKUP FOR ROUTINES */}
                {item.mockupType === 'routine' && (
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-2xl bg-slate-900 border border-amber-400/40 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black text-amber-300">Morning Routine</span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-[10px]">Step 2 of 4</span>
                      </div>
                      
                      <div className="p-2.5 rounded-xl bg-white text-slate-900 flex items-center justify-between shadow-xs">
                        <div>
                          <span className="font-black text-xs block">Brush teeth</span>
                          <span className="text-[10px] text-slate-500">2 min countdown</span>
                        </div>
                        <div className="relative">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-black text-[10px] flex items-center gap-1">
                            Done
                          </span>
                        </div>
                      </div>

                      <div className="p-2 rounded-xl bg-slate-800/80 text-slate-300 flex items-center justify-between opacity-75">
                        <div>
                          <span className="font-bold text-xs">Get dressed</span>
                        </div>
                        <span className="text-[10px] text-slate-400">Next step</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR AAC */}
                {item.mockupType === 'aac' && (
                  <div className="space-y-2 text-xs">
                    {/* Sentence Bar */}
                    <div className="p-2 rounded-xl bg-slate-900 border border-sky-400/50 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        <span className="px-2 py-1 rounded-lg bg-white text-slate-900 font-black text-[10px]">
                          Apple
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-white text-slate-900 font-black text-[10px]">
                          Please
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-black text-[10px] shrink-0">
                        Speak
                      </span>
                    </div>

                    {/* AAC Grid Tiles */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        'I want',
                        'Apple',
                        'Water',
                        'Play',
                        'Stop',
                        'Help',
                      ].map((tileLabel, i) => (
                        <div key={i} className="p-2 rounded-xl bg-white text-slate-900 flex flex-col items-center justify-center text-center shadow-xs">
                          <span className="text-[11px] font-black leading-tight">{tileLabel}</span>
                        </div>
                      ))}
                    </div>
                    <div className="text-center text-[10px] font-bold text-sky-300">
                      Tap "AAC" in navigation to speak with symbols
                    </div>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR ALERTS */}
                {item.mockupType === 'alert' && (
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-2xl bg-rose-950/60 border border-rose-500/60 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-rose-200 text-xs">Active Alert: "Child needs help"</span>
                      </div>
                      <p className="text-[11px] text-rose-300">Tap a reassuring response to send back:</p>

                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <span className="p-1.5 rounded-lg bg-emerald-500 text-white font-bold text-[10px] text-center cursor-pointer shadow-xs">
                          I'm here
                        </span>
                        <span className="p-1.5 rounded-lg bg-sky-500 text-white font-bold text-[10px] text-center cursor-pointer shadow-xs">
                          On my way
                        </span>
                      </div>
                    </div>
                    <div className="text-center text-[10px] font-bold text-amber-300">
                      1 tap sends spoken reassurance to the child's screen
                    </div>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR PAIRING */}
                {item.mockupType === 'pairing' && (
                  <div className="p-3.5 rounded-2xl bg-slate-900 border border-indigo-400/40 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] pb-1 border-b border-slate-800">
                      <span className="font-mono text-indigo-300 font-bold">15-Min Pairing Session</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black">
                        Pending Approval
                      </span>
                    </div>

                    <div className="p-2 rounded-xl bg-white text-slate-900 text-center">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Pairing Code</span>
                      <div className="font-mono font-black text-lg tracking-widest text-indigo-950">
                        K7P4-92
                      </div>
                    </div>

                    <div className="space-y-1 text-[10px] text-slate-300 leading-snug">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                        <span>1. Request Submitted</span>
                        <span>→</span>
                        <span>2. Approval Required</span>
                      </div>
                      <p className="text-slate-400">
                        Entering code sends a pairing request. The companion device must tap <strong>Approve</strong> before live connection starts.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1 pt-1 text-[9px] text-center font-bold">
                      <span className="p-1 rounded-md bg-emerald-950/60 text-emerald-300 border border-emerald-500/30">
                        Approved = Connected
                      </span>
                      <span className="p-1 rounded-md bg-rose-950/60 text-rose-300 border border-rose-500/30">
                        Declined = Rejected
                      </span>
                      <span className="p-1 rounded-md bg-slate-800 text-slate-400 border border-slate-700">
                        15 Min = Expired
                      </span>
                      <span className="p-1 rounded-md bg-indigo-950/60 text-indigo-300 border border-indigo-500/30">
                        No Net = Offline Safe
                      </span>
                    </div>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR PIE TIMER */}
                {item.mockupType === 'pie_timer' && (
                  <div className="p-3 rounded-2xl bg-slate-900 border border-amber-400/40 text-center space-y-2">
                    <div className="w-16 h-16 rounded-full border-4 border-amber-400 bg-amber-400/20 mx-auto flex items-center justify-center font-black text-base text-amber-300">
                      04:30
                    </div>
                    <span className="text-[10px] font-bold text-slate-300 block">
                      Visual pie slice shrinks clockwise smoothly
                    </span>
                    <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-[10px] font-black inline-block">
                      Non-pressuring visual timer
                    </span>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR SENSORY FIDGETS */}
                {item.mockupType === 'fidgets' && (
                  <div className="p-3 rounded-2xl bg-slate-900 border border-emerald-400/40 space-y-2">
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      {['Pop', 'Sand', 'Marble', 'Pacer'].map((f, i) => (
                        <div key={i} className="p-2 rounded-xl bg-slate-800 text-white font-bold text-[10px]">
                          {f}
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-300 text-center">
                      Gentle vibration haptics & calming sensory reset.
                    </p>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR 5-POINT SCALE */}
                {item.mockupType === 'five_point' && (
                  <div className="p-3 rounded-2xl bg-slate-900 border border-yellow-400/40 space-y-1.5">
                    <div className="flex gap-1 justify-between">
                      {['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'].map((lvl, i) => (
                        <span key={i} className="p-1 rounded-lg bg-slate-800 text-white font-bold text-[10px] flex-1 text-center">
                          {lvl}
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-300 text-center">
                      Instant body feelings + 1-tap coping action strategies.
                    </p>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR SPOON BUDGET */}
                {item.mockupType === 'spoon' && (
                  <div className="p-3 rounded-2xl bg-slate-900 border border-purple-400/40 text-center space-y-1.5">
                    <span className="text-xs font-black text-purple-300 block">10 Spoons Remaining</span>
                    <p className="text-[10px] text-slate-400">Budget stamina to prevent sensory burnout.</p>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR MEDICATION */}
                {item.mockupType === 'medication' && (
                  <div className="p-2.5 rounded-2xl bg-slate-900 border border-blue-400/40 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-blue-300">Daily Vitamins (10mg)</span>
                      <span className="text-[10px] text-slate-400">8:00 AM</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-300">
                      <span>Bottle Supply: 24 pills left</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500 text-white font-bold">Mark Taken</span>
                    </div>
                  </div>
                )}

                {/* VISUAL MOCKUP FOR PASSPORT */}
                {item.mockupType === 'passport' && (
                  <div className="p-2.5 rounded-2xl bg-slate-900 border border-amber-400/40 space-y-1 text-xs">
                    <span className="font-black text-amber-300 text-[11px] block">Communication Passport (1-Page)</span>
                    <p className="text-[10px] text-slate-300">• "I use AAC to communicate. Please give me time."</p>
                    <p className="text-[10px] text-slate-300">• Triggers: Loud sirens, bright sudden lights.</p>
                  </div>
                )}

              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
