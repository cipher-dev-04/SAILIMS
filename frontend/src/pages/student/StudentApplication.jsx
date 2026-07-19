import React, { useState, useEffect } from 'react';
import { applicationsAPI } from '../../services/api';
import api from '../../services/api';

const STATUS_COLOR = {
  Draft: 'bg-slate-100 text-slate-600',
  Submitted: 'bg-blue-50 text-blue-700',
  'Under Review': 'bg-amber-50 text-amber-700',
  'Interview Scheduled': 'bg-indigo-50 text-indigo-700',
  Interviewed: 'bg-purple-50 text-purple-700',
  Selected: 'bg-teal-50 text-teal-700',
  'Offer Sent': 'bg-cyan-50 text-cyan-700',
  'Offer Accepted': 'bg-green-50 text-green-700',
  'Offer Rejected': 'bg-red-50 text-red-700',
  Assigned: 'bg-emerald-50 text-emerald-700',
  Completed: 'bg-slate-200 text-slate-700',
  Rejected: 'bg-red-100 text-red-700',
};

const PIPELINE = ['Draft','Submitted','Under Review','Interview Scheduled',
  'Interviewed','Selected','Offer Sent','Offer Accepted','Assigned','Completed'];

const FORM_STEPS = [
  { id: 1, label: 'Sector & Preferences', icon: '📝' },
  { id: 2, label: 'Upload Documents',    icon: '📎' },
  { id: 3, label: 'Review & Submit',     icon: '✅' },
];

const SOP_QUESTIONS = [
  { key: 'q1', label: 'Why do you think you are suitable for the Project?',
    hint: 'Describe your relevant background, experiences, and personal qualities. (50–100 words)' },
  { key: 'q2', label: 'What is your overall Understanding of the Project?',
    hint: 'Briefly explain what the project involves and its objectives. (50–100 words)' },
  { key: 'q3', label: 'What are the Skills / Competencies that will enable you to complete the Project?',
    hint: 'List technical and soft skills you bring to this project. (50–100 words)' },
  { key: 'q4', label: 'What are the Learning Opportunities you see for yourself?',
    hint: 'What do you hope to gain — skills, exposure, professional growth? (50–100 words)' },
];

// ─── Wizard ──────────────────────────────────────────────────────────────────
const ApplicationWizard = ({ existingDraft, onCreated, onCancel }) => {
  const [step, setStep]         = useState(1);
  const [saving, setSaving]     = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draftApp, setDraftApp] = useState(existingDraft || null);
  const [msg, setMsg]           = useState({ text: '', type: '' });

  const [studentProfile, setStudentProfile] = useState(null);
  const [approvedProjects, setApprovedProjects] = useState([]);

  // Step 1
  const [sector, setSector] = useState(existingDraft?.sector || 'Technical');
  const [pref1, setPref1] = useState(existingDraft?.project_preference_1_id || '');
  const [pref2, setPref2] = useState(existingDraft?.project_preference_2_id || '');
  const [pref3, setPref3] = useState(existingDraft?.project_preference_3_id || '');

  const [answers, setAnswers] = useState({
    q1: '', q2: '', q3: '', q4: '',
  });

  // Step 2
  const [resume, setResume] = useState(null);
  const [collegeId, setCollegeId] = useState(null);
  const [aadharCard, setAadharCard] = useState(null);
  const [photo, setPhoto] = useState(null);

  const showMsg  = (text, type = 'error') => setMsg({ text, type });
  const clearMsg = () => setMsg({ text: '', type: '' });

  // Load student profile & approved projects on mount
  useEffect(() => {
    const fetchProfileAndProjects = async () => {
      try {
        const studentRes = await api.get('/students/me');
        setStudentProfile(studentRes.data);
        
        // No category lock, load approved projects
        const projRes = await api.get('/projects', { params: { status_filter: 'Approved' } });
        setApprovedProjects(projRes.data);
      } catch (err) {
        console.error('Failed to load profile or projects', err);
      }
    };
    fetchProfileAndProjects();
  }, []);

  // Parse SOP and restore inputs on existingDraft updates
  useEffect(() => {
    if (existingDraft) {
      setSector(existingDraft.sector || 'Technical');
      setPref1(existingDraft.project_preference_1_id || '');
      setPref2(existingDraft.project_preference_2_id || '');
      setPref3(existingDraft.project_preference_3_id || '');

      if (existingDraft.statement_of_purpose) {
        const parts = existingDraft.statement_of_purpose.split('\n\n');
        const newAnswers = { q1: '', q2: '', q3: '', q4: '' };
        parts.forEach(part => {
          const lines = part.split('\n');
          if (lines.length >= 2) {
            const qText = lines[0];
            const aText = lines.slice(1).join('\n');
            const qIndex = SOP_QUESTIONS.findIndex(q => q.label === qText);
            if (qIndex !== -1) {
              newAnswers[SOP_QUESTIONS[qIndex].key] = aText;
            }
          }
        });
        setAnswers(newAnswers);
      }
    }
  }, [existingDraft]);

  // Build SOP string from answers
  const buildSOP = () =>
    SOP_QUESTIONS.map(q => `${q.label}\n${answers[q.key]}`).join('\n\n');

  const wordCount = (text) => text.trim().split(/\s+/).filter(Boolean).length;

  const handleSaveStep1 = async (e) => {
    e.preventDefault();
    clearMsg();

    // Validate each answer is 10+ words
    for (const q of SOP_QUESTIONS) {
      const wc = wordCount(answers[q.key]);
      if (wc < 10) {
        showMsg(`"${q.label.substring(0, 40)}..." needs at least 10 words (currently {wc}).`);
        return;
      }
    }

    // Validate project preferences
    if (!pref1 || !pref2 || !pref3) {
      showMsg('Please select all three project preferences.');
      return;
    }
    if (pref1 === pref2 || pref1 === pref3 || pref2 === pref3) {
      showMsg('Please select three unique projects.');
      return;
    }

    setSaving(true);
    try {
      const sop = buildSOP();
      if (draftApp) {
        // Delete old draft and create fresh — allows re-editing
        await applicationsAPI.delete(draftApp.id).catch(() => {});
      }
      const res = await applicationsAPI.create({
        sector,
        statement_of_purpose: sop,
        project_preference_1_id: parseInt(pref1),
        project_preference_2_id: parseInt(pref2),
        project_preference_3_id: parseInt(pref3)
      });
      setDraftApp(res.data);
      showMsg('Preferences and SOP saved! Proceed to upload your documents.', 'success');
      setStep(2);
    } catch (err) {
      showMsg(err.response?.data?.detail || 'Could not save. Try again.');
    }
    setSaving(false);
  };

  const handleSaveStep2 = (e) => {
    e.preventDefault();
    clearMsg();
    if (!resume)     { showMsg('Resume (PDF) is required.'); return; }
    if (!collegeId)  { showMsg('College Identity Card is required.'); return; }
    if (!aadharCard) { showMsg('Aadhar Card is required.'); return; }
    if (!photo)      { showMsg('Passport-size photograph is required.'); return; }
    showMsg('Documents ready! Review carefully before submitting.', 'success');
    setStep(3);
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    clearMsg();
    setSubmitting(true);
    const fd = new FormData();
    fd.append('resume', resume);
    fd.append('college_id', collegeId);
    fd.append('aadhar_card', aadharCard);
    fd.append('photo', photo);
    try {
      await applicationsAPI.submit(draftApp.id, fd);
      showMsg('Application submitted successfully!', 'success');
      setTimeout(() => onCreated(), 1200);
    } catch (err) {
      showMsg(err.response?.data?.detail || 'Submission failed. Try again.');
    }
    setSubmitting(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
      {/* Step bar */}
      <div className="px-6 pt-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-0">
          {FORM_STEPS.map((s, idx) => (
            <React.Fragment key={s.id}>
              <div className="flex flex-col items-center">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all
                  ${step > s.id ? 'bg-teal-500 text-white' :
                    step === s.id ? 'bg-sail-navy text-white ring-4 ring-slate-200' :
                    'bg-slate-100 text-slate-400'}`}>
                  {step > s.id ? '✓' : s.icon}
                </div>
                <p className={`text-[10px] mt-1 font-semibold whitespace-nowrap ${step === s.id ? 'text-sail-navy' : 'text-slate-400'}`}>
                  {s.label}
                </p>
              </div>
              {idx < FORM_STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mb-5 mx-1 ${step > s.id ? 'bg-teal-400' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-5">
        {msg.text && (
          <div className={`p-3 rounded-xl text-xs font-semibold border ${msg.type === 'success'
            ? 'bg-teal-50 text-teal-800 border-teal-200'
            : 'bg-red-50 text-red-700 border-red-200'}`}>
            {msg.text}
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <form onSubmit={handleSaveStep1} className="space-y-6">
            <div>
              <h3 className="font-bold text-slate-800 mb-1">Step 1 — Sector, Preferences & Statement of Purpose</h3>
              <p className="text-xs text-slate-400">Select sector track, project preferences, and write statement of purpose.</p>
            </div>

            {/* Sector track selection */}
            <div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'Technical', title: 'Technical', sub: 'SDTD Division', allowed: true },
                  { value: 'Management', title: 'Management', sub: 'MTI Division', allowed: true },
                ].map(opt => {
                  const isDisabled = false;
                  return (
                    <button key={opt.value} type="button" disabled={isDisabled} onClick={() => setSector(opt.value)}
                      className={`p-4 rounded-xl border-2 text-left cursor-pointer transition-all
                        ${isDisabled ? 'opacity-40 cursor-not-allowed bg-slate-50 border-slate-200' : 
                          sector === opt.value ? 'border-sail-navy bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}>
                      <p className={`font-bold text-sm ${sector === opt.value ? 'text-sail-navy' : 'text-slate-700'}`}>{opt.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project Preferences Dropdowns */}
            <div className="space-y-3 pt-2">
              <label className="block text-xs font-semibold text-slate-700">Project Preferences (Select 3 Approved Projects)</label>
              {approvedProjects.length === 0 ? (
                <p className="text-xs text-red-500 font-semibold bg-red-50 p-3 rounded-xl border border-red-100">
                  ⚠️ No approved projects are currently available for your track.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: '1st Preference', val: pref1, setVal: setPref1 },
                    { label: '2nd Preference', val: pref2, setVal: setPref2 },
                    { label: '3rd Preference', val: pref3, setVal: setPref3 }
                  ].map((pOpt, index) => (
                    <div key={index} className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{pOpt.label}</span>
                      <select required value={pOpt.val} onChange={e => pOpt.setVal(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-sail-navy">
                        <option value="">-- Select Project --</option>
                        {approvedProjects.map(proj => (
                          <option key={proj.id} value={proj.id}>
                            {proj.title} ({proj.plant?.name}) {proj.project_type ? `[${proj.project_type}]` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Project description display */}
            {(pref1 || pref2 || pref3) && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Selected Projects Details</p>
                {[
                  { label: 'Preference 1', id: pref1 },
                  { label: 'Preference 2', id: pref2 },
                  { label: 'Preference 3', id: pref3 }
                ].map(item => {
                  const proj = approvedProjects.find(p => p.id === parseInt(item.id));
                  if (!proj) return null;
                  return (
                    <div key={item.label} className="text-xs">
                      <p className="font-bold text-slate-700">{item.label}: {proj.title}</p>
                      <p className="text-slate-500 text-[10px] mt-0.5 leading-relaxed">{proj.description}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 4 SOP questions */}
            {SOP_QUESTIONS.map((q, i) => {
              const wc = wordCount(answers[q.key]);
              const ok = wc >= 50;
              const over = wc > 100;
              return (
                <div key={q.key} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Q{i + 1}. {q.label}
                  </label>
                  <p className="text-[10px] text-slate-400 italic">{q.hint}</p>
                  <textarea
                    value={answers[q.key]}
                    onChange={e => setAnswers(a => ({ ...a, [q.key]: e.target.value }))}
                    rows={4}
                    placeholder="Write your answer here..."
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none text-sm text-slate-700 resize-y transition-colors
                      ${over ? 'border-red-400 bg-red-50' : ok ? 'border-teal-400 bg-teal-50/30' : 'border-slate-200 focus:border-sail-navy'}`}
                  />
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-semibold ${over ? 'text-red-500' : ok ? 'text-teal-600' : 'text-slate-400'}`}>
                      {wc} words {ok && !over ? '✓' : over ? '(too long — trim to 100)' : '(min 50 words)'}
                    </span>
                  </div>
                </div>
              );
            })}

            <div className="flex justify-between items-center pt-2">
              <button type="button" onClick={onCancel}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving}
                className="px-6 py-2.5 bg-sail-navy hover:bg-sail-navy-600 text-white rounded-xl text-sm font-bold cursor-pointer shadow-md disabled:opacity-50 flex items-center gap-2">
                {saving ? 'Saving...' : 'Save & Next →'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <form onSubmit={handleSaveStep2} className="space-y-5">
            <div>
              <h3 className="font-bold text-slate-800 mb-1">Step 2 — Upload Required Documents</h3>
              <p className="text-xs text-slate-400">All four documents are mandatory for submission.</p>
            </div>
            {[
              { label: 'Resume / CV', sub: 'PDF format only · Max 5MB', accept: '.pdf', state: resume, setter: setResume, icon: '📄' },
              { label: 'College Identity Card', sub: 'PDF, JPG or PNG · Max 5MB', accept: '.pdf,.jpg,.jpeg,.png', state: collegeId, setter: setCollegeId, icon: '🪪' },
              { label: 'Aadhar Card', sub: 'PDF, JPG or PNG · Max 5MB', accept: '.pdf,.jpg,.jpeg,.png', state: aadharCard, setter: setAadharCard, icon: '💳' },
              { label: 'Passport-size Photograph', sub: 'Recent photo · JPG format only · Max 5MB', accept: '.jpg,.jpeg', state: photo, setter: setPhoto, icon: '🖼️' },
            ].map(doc => (
              <div key={doc.label}
                className={`border-2 rounded-xl p-4 transition-all ${doc.state ? 'border-teal-400 bg-teal-50/30' : 'border-slate-200'}`}>
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{doc.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{doc.label}</p>
                        <p className="text-[10px] text-slate-400">{doc.sub}</p>
                      </div>
                      {doc.state && <span className="px-2.5 py-1 bg-teal-100 text-teal-700 rounded-full text-[10px] font-bold">✓ {doc.state.name}</span>}
                    </div>
                    <input type="file" accept={doc.accept} onChange={e => doc.setter(e.target.files[0])}
                      className="w-full text-xs text-slate-500 cursor-pointer" />
                  </div>
                </div>
              </div>
            ))}
            <div className="flex justify-between items-center pt-2">
              <button type="button" onClick={() => { clearMsg(); setStep(1); }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">
                ← Back
              </button>
              <button type="submit"
                className="px-6 py-2.5 bg-sail-navy hover:bg-sail-navy-600 text-white rounded-xl text-sm font-bold cursor-pointer shadow-md">
                Save & Next →
              </button>
            </div>
          </form>
        )}

        {/* STEP 3 — Review & Submit */}
        {step === 3 && (
          <form onSubmit={handleFinalSubmit} className="space-y-5">
            <div>
              <h3 className="font-bold text-slate-800 mb-1">Step 3 — Review & Submit</h3>
              <p className="text-xs text-slate-400">Read through everything carefully. After submitting, no changes are allowed.</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Sector</span>
                <span className="font-bold text-slate-800">{sector === 'IT' ? 'IT / Technical (SDTD)' : 'Management (MTI)'}</span>
              </div>

              {/* Preferences list */}
              <div className="border-t border-slate-200 pt-3 space-y-1.5">
                <p className="font-semibold text-slate-500 mb-1">Project Preferences</p>
                {[
                  { label: 'Preference 1', title: approvedProjects.find(p => p.id === parseInt(pref1))?.title },
                  { label: 'Preference 2', title: approvedProjects.find(p => p.id === parseInt(pref2))?.title },
                  { label: 'Preference 3', title: approvedProjects.find(p => p.id === parseInt(pref3))?.title },
                ].map(p => (
                  <div key={p.label} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0"></span>
                    <span className="text-slate-500">{p.label}:</span>
                    <span className="font-semibold text-slate-700 truncate">{p.title || 'Not selected'}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-3">
                {SOP_QUESTIONS.map((q, i) => (
                  <div key={q.key}>
                    <p className="font-semibold text-slate-600 mb-0.5">Q{i+1}. {q.label}</p>
                    <p className="text-slate-700 leading-relaxed bg-white p-2 rounded-lg border border-slate-100">{answers[q.key]}</p>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-1.5">
                <p className="font-semibold text-slate-500 mb-1">Documents</p>
                {[
                  { l: 'Resume', f: resume },
                  { l: 'College ID', f: collegeId },
                  { l: 'Aadhar Card', f: aadharCard },
                  { l: 'Photo', f: photo }
                ].map(d => (
                  <div key={d.l} className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0"></span>
                    <span className="text-slate-500">{d.l}:</span>
                    <span className="font-semibold text-slate-700 truncate">{d.f?.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Warning box */}
            <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl">
              <p className="text-sm font-bold text-amber-800 mb-1">⚠️ Review your application again</p>
              <p className="text-xs text-amber-700">After submitting, no changes are allowed. Your application will be sent to SAIL Admin for review. Make sure all answers are accurate and complete.</p>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button type="button" onClick={() => { clearMsg(); setStep(2); }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold cursor-pointer">
                ← Back
              </button>
              <button type="submit" disabled={submitting}
                className="px-8 py-3 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-sm font-bold cursor-pointer shadow-md disabled:opacity-50 flex items-center gap-2">
                {submitting
                  ? <><div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div> Submitting...</>
                  : '🚀 Submit Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// ─── Main page ───────────────────────────────────────────────────────────────
const StudentApplication = () => {
  const [apps, setApps]           = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [msg, setMsg]             = useState({ text: '', type: '' });
  const [approvedProjects, setApprovedProjects] = useState([]);

  const load = async () => {
    setLoading(true);
    try { 
      const r = await applicationsAPI.list(); 
      setApps(r.data); 
      // Load approved projects
      const pRes = await api.get('/projects', { params: { status_filter: 'Approved' } });
      setApprovedProjects(pRes.data);
    }
    catch { /* ignored */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleOfferAction = async (appId, action) => {
    setMsg({ text: '', type: '' });
    try {
      await applicationsAPI.offerAction(appId, action);
      setMsg({ text: `Offer ${action === 'Accept' ? 'accepted' : 'declined'} successfully.`, type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Action failed.', type: 'error' });
    }
  };

  const handleDownloadPDF = async (appId) => {
    setMsg({ text: '', type: '' });
    try {
      const response = await api.get(`/applications/${appId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `SAIL_Application_${appId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setMsg({ text: 'Application form downloaded successfully!', type: 'success' });
    } catch (err) {
      setMsg({ text: 'Failed to download application PDF. Please try again.', type: 'error' });
    }
  };

  // Draft app — if exists, let user re-edit by passing it into wizard
  const draftApp = apps.find(a => a.status === 'Draft');

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* No application at all */}
      {apps.length === 0 && !showWizard && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 shadow-card text-center">
          <p className="text-4xl mb-3">📋</p>
          <h3 className="font-bold text-slate-800 text-lg mb-2">No Application Yet</h3>
          <p className="text-sm text-slate-400 mb-6 max-w-sm mx-auto">
            Start your SAIL internship application. Takes about 5 minutes to complete.
          </p>
          <button onClick={() => setShowWizard(true)}
            className="px-8 py-3 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-sm font-bold cursor-pointer shadow-md">
            Start New Application
          </button>
        </div>
      )}

      {/* Draft exists — let them re-edit */}
      {draftApp && !showWizard && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex items-center justify-between gap-4 shadow-card">
          <div>
            <p className="font-bold text-amber-800 text-sm">📝 Draft Application Saved</p>
            <p className="text-xs text-amber-700 mt-0.5">You have an unsubmitted draft. Continue filling it or start over.</p>
          </div>
          <button onClick={() => setShowWizard(true)}
            className="px-5 py-2.5 bg-sail-navy hover:bg-sail-navy-600 text-white rounded-xl text-xs font-bold cursor-pointer shrink-0">
            Continue Editing
          </button>
        </div>
      )}

      {/* Wizard shown */}
      {showWizard && (
        <ApplicationWizard
          existingDraft={draftApp}
          onCreated={() => { setShowWizard(false); load(); }}
          onCancel={() => setShowWizard(false)}
        />
      )}

      {/* Submitted / active applications */}
      {apps.filter(a => a.status !== 'Draft').map(app => (
        <div key={app.id} className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50/50">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Application #{app.id} · {app.sector} Track</p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${STATUS_COLOR[app.status] || 'bg-slate-100 text-slate-600'}`}>
                  {app.status}
                </span>
                <button
                  onClick={() => handleDownloadPDF(app.id)}
                  className="px-3.5 py-1.5 bg-sail-navy hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm transition-colors border border-sail-navy"
                >
                  📥 Download Form PDF
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400">Created: {new Date(app.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
          </div>

          {/* Pipeline */}
          <div className="px-6 py-4 border-b border-slate-100 overflow-x-auto">
            <div className="flex items-center gap-0 min-w-max">
              {PIPELINE.map((s, idx) => {
                const cur = PIPELINE.indexOf(app.status);
                const done = idx < cur; const active = idx === cur;
                return (
                  <React.Fragment key={s}>
                    {idx > 0 && <div className={`w-5 h-0.5 ${done ? 'bg-teal-400' : 'bg-slate-200'}`} />}
                    <div className="flex flex-col items-center gap-0.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold
                        ${active ? 'bg-teal-500 text-white ring-2 ring-teal-200' : done ? 'bg-teal-200 text-teal-700' : 'bg-slate-100 text-slate-400'}`}>
                        {done ? '✓' : idx + 1}
                      </div>
                      <p className={`text-[8px] font-semibold whitespace-nowrap ${active ? 'text-teal-600' : 'text-slate-400'}`}>{s}</p>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Project Preferences Showcase inside submitted application */}
          {app.project_preference_1 && (
            <div className="px-6 py-4 border-b border-slate-100 space-y-3 bg-slate-50/20">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Selected Project Preferences</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'Preference 1', proj: app.project_preference_1 },
                  { label: 'Preference 2', proj: app.project_preference_2 },
                  { label: 'Preference 3', proj: app.project_preference_3 }
                ].map(item => (
                  <div key={item.label} className="bg-white rounded-xl p-3 border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">{item.label}</p>
                    <p className="text-xs font-bold text-slate-800">{item.proj?.title || 'N/A'}</p>
                    <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{item.proj?.description || 'N/A'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SOP Answers */}
          <div className="px-6 py-4 space-y-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Statement of Purpose</p>
            {app.statement_of_purpose?.split('\n\n').map((block, i) => {
              const lines = block.split('\n');
              return (
                <div key={i} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-500 mb-1">{lines[0]}</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{lines.slice(1).join(' ')}</p>
                </div>
              );
            })}
          </div>

          {/* Offer actions */}
          {app.status === 'Offer Sent' && (
            <div className="px-6 pb-5">
              <div className="p-4 bg-cyan-50 border border-cyan-200 rounded-xl flex flex-wrap items-center gap-3">
                <div className="flex-1">
                  <p className="font-bold text-cyan-800 text-sm">🎉 Offer Letter Received!</p>
                  <p className="text-xs text-cyan-600 mt-0.5">Review your offer and respond below.</p>
                </div>
                {app.offer_letter_url && (
                  <a href={`http://localhost:8000/${app.offer_letter_url}`} target="_blank" rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700">View Offer PDF</a>
                )}
                <button onClick={() => handleOfferAction(app.id, 'Accept')}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer">✓ Accept</button>
                <button onClick={() => handleOfferAction(app.id, 'Reject')}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer">✗ Decline</button>
              </div>
            </div>
          )}

          {app.status === 'Offer Accepted' && (
            <div className="px-6 pb-5">
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700 font-semibold">
                ✓ Offer accepted. Admin will assign you to a project shortly.
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Approved Projects Showcase (All student approved projects seen here) */}
      {approvedProjects.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">📋 Approved Projects for Your Eligibility</h3>
            <p className="text-xs text-slate-400">These projects have been officially approved by the Director Personnel and are available for your track.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {approvedProjects.map(proj => (
              <div key={proj.id} className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-xs text-slate-800">{proj.title}</h4>
                  <div className="flex gap-1.5 shrink-0">
                    {proj.project_type && (
                      <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold border ${proj.project_type === 'Honorary' ? 'bg-slate-50 text-slate-600 border-slate-205' : 'bg-teal-50 text-teal-700 border-teal-200'}`}>
                        {proj.project_type}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[8px] font-bold bg-slate-50 text-slate-500 border border-slate-200">
                      Approved
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-2 line-clamp-3 leading-relaxed">{proj.description}</p>
                {proj.tech_stack && (
                  <p className="text-[10px] text-indigo-650 mt-1.5"><b>Tech Stack:</b> {proj.tech_stack}</p>
                )}
                <div className="flex items-center gap-4 mt-3 pt-2 border-t border-slate-200/60 text-[9px] text-slate-400 font-semibold">
                  <span>Plant: {proj.plant?.name}</span>
                  <span>Guide: {proj.guide?.user?.first_name} {proj.guide?.user?.last_name}</span>
                  <span>Max Interns: {proj.max_interns}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentApplication;
