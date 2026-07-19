import React, { useState, useEffect } from 'react';
import { studentsAPI } from '../../services/api';

const StudentBankDetails = () => {
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [chequeFile, setChequeFile] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [form, setForm] = useState({
    account_holder_name: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    branch_name: '',
    pan_number: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await studentsAPI.getMyBankDetails();
      setExisting(res.data);
      setForm({
        account_holder_name: res.data.account_holder_name,
        bank_name: res.data.bank_name,
        account_number: res.data.account_number,
        ifsc_code: res.data.ifsc_code,
        branch_name: res.data.branch_name,
        pan_number: res.data.pan_number,
      });
    } catch (err) {
      if (err.response?.status === 403) {
        setIsLocked(true);
      } else if (err.response?.status !== 404) {
        setMsg({ text: 'Failed to load bank details.', type: 'error' });
      }
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!chequeFile && !existing) {
      setMsg({ text: 'Cancelled cheque image or PDF is required.', type: 'error' });
      return;
    }
    setMsg({ text: '', type: '' });
    setSaving(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (chequeFile) fd.append('cancelled_cheque', chequeFile);
    try {
      await studentsAPI.uploadBankDetails(fd);
      setMsg({ text: 'Bank details saved successfully!', type: 'success' });
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Save failed.', type: 'error' });
    }
    setSaving(false);
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  if (isLocked) {
    return (
      <div className="max-w-2xl p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-4 shadow-sm">
        <div className="text-4xl">🔒</div>
        <h3 className="font-bold text-slate-800 text-base">Bank Details Restricted</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Your application is under review. Bank details can only be added after your application has been approved by the SAIL training division.
        </p>
        <div className="pt-2">
          <a href="/dashboard" className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold shadow-md transition-all">
            Back to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {existing && (
        <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-xs font-semibold text-teal-800">
          ✓ Bank details already saved. Update below to change.
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-5">Bank Account Details for Stipend Disbursement</h3>
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1 font-semibold">Account Holder Name (as on bank records)</label>
              <input required value={form.account_holder_name} onChange={e => set('account_holder_name', e.target.value)}
                placeholder="Full legal name" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Bank Name</label>
              <input required value={form.bank_name} onChange={e => set('bank_name', e.target.value)}
                placeholder="e.g. State Bank of India" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Branch Name</label>
              <input required value={form.branch_name} onChange={e => set('branch_name', e.target.value)}
                placeholder="e.g. Bhilai Main Branch" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">Account Number</label>
              <input required value={form.account_number} onChange={e => set('account_number', e.target.value)}
                placeholder="e.g. 1234567890123" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1 font-semibold">IFSC Code</label>
              <input required value={form.ifsc_code} onChange={e => set('ifsc_code', e.target.value.toUpperCase())}
                placeholder="e.g. SBIN0001234" maxLength={11}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none uppercase" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1 font-semibold">PAN Number</label>
              <input required value={form.pan_number} onChange={e => set('pan_number', e.target.value.toUpperCase())}
                placeholder="e.g. ABCDE1234F" maxLength={10}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:outline-none uppercase" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-400 mb-1 font-semibold">
                Cancelled Cheque {existing ? '(upload new to replace)' : '(PDF or image)'}
              </label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png"
                onChange={e => setChequeFile(e.target.files[0])}
                required={!existing}
                className="w-full text-xs" />
              {existing?.cancel_cheque_url && (
                <a href={`http://localhost:8000/${existing.cancel_cheque_url}`}
                  target="_blank" rel="noopener noreferrer"
                  className="mt-1 inline-block text-[10px] text-sail-accent font-semibold underline">
                  View current cheque document
                </a>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving}
              className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
              {saving ? 'Saving...' : existing ? 'Update Bank Details' : 'Save Bank Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentBankDetails;
