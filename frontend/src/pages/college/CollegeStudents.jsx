import React, { useState } from 'react';
import api from '../../services/api';

const CollegeStudents = () => {
  const [emails, setEmails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailList = emails.split(/[\n,]+/).map(e => e.trim()).filter(Boolean);
    if (emailList.length === 0) {
      setMsg({ text: 'Enter at least one valid student email.', type: 'error' });
      return;
    }
    // Basic email validation
    const invalid = emailList.filter(e => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    if (invalid.length > 0) {
      setMsg({ text: `Invalid email(s): ${invalid.join(', ')}`, type: 'error' });
      return;
    }
    setMsg({ text: '', type: '' });
    setSubmitting(true);
    try {
      await api.post('/colleges/students/submit', emailList);
      setMsg({ text: `✓ ${emailList.length} student email(s) submitted. These students can now register under your college.`, type: 'success' });
      setEmails('');
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Submission failed.', type: 'error' });
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-2">Submit Eligible Student Emails</h3>
        <p className="text-xs text-slate-400 mb-5">
          Paste the emails of students from your institution who are authorized to apply for the SAIL internship program.
          Separate by comma or new line. Students must use these exact emails when self-registering.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Student Emails</label>
            <textarea
              value={emails}
              onChange={e => setEmails(e.target.value)}
              rows={10}
              placeholder={`student1@iit.ac.in\nstudent2@iim.ac.in\nstudent3@college.edu`}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none text-sm font-mono resize-y"
            />
            <p className="text-slate-400 mt-1">
              {emails.split(/[\n,]+/).filter(e => e.trim()).length} email(s) entered
            </p>
          </div>
          <button type="submit" disabled={submitting}
            className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
            {submitting ? 'Submitting...' : 'Authorize Student List'}
          </button>
        </form>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-xs text-slate-500 space-y-2">
        <p className="font-semibold text-slate-700">📋 How this works</p>
        <p>1. You submit a list of eligible student emails from your institution.</p>
        <p>2. This list is recorded in the SAIL system audit log.</p>
        <p>3. Students register themselves at <span className="font-mono bg-white px-1 rounded">/register-student</span> using those emails.</p>
        <p>4. Their applications are routed to your institution's verified college record automatically.</p>
      </div>
    </div>
  );
};

export default CollegeStudents;
